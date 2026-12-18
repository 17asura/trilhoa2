import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import WebSocket from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('all 20 levels and all 200 problems/bosses are present without duplicates', async () => {
  const result = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'data', 'levels.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
  });
  const code = result.outputFiles[0].text;
  const modUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  const { LEVELS } = await import(modUrl);

  assert.equal(LEVELS.length, 20, 'Must contain exactly 20 thematic levels');

  const seenIds = new Set();
  for (let i = 0; i < 20; i++) {
    const lvl = LEVELS[i];
    assert.equal(lvl.id, i + 1, `Level index ${i} should have id ${i + 1}`);
    assert.ok(lvl.title.length > 3);
    assert.ok(lvl.biomeName.length > 3);
    assert.ok(lvl.mainBossName.length > 3);
    assert.equal(lvl.pathEncounters.length, 5, `Level ${lvl.id} must have 5 path encounters`);
    assert.equal(lvl.bossFlashRounds.length, 5, `Level ${lvl.id} must have 5 boss flash rounds`);

    for (const enc of lvl.pathEncounters) {
      assert.ok(!seenIds.has(enc.id), `Duplicate problem id ${enc.id}`);
      seenIds.add(enc.id);
      assert.equal(enc.options.length, 3);
      assert.ok(enc.bossName.length > 2);
      assert.ok(enc.environment.length > 2);
    }

    for (const flash of lvl.bossFlashRounds) {
      assert.ok(!seenIds.has(flash.id), `Duplicate problem id ${flash.id}`);
      seenIds.add(flash.id);
      assert.equal(flash.options.length, 3);
      const healthyCount = flash.options.filter((o) => o.isHealthy).length;
      const trapCount = flash.options.filter((o) => !o.isHealthy).length;
      assert.ok(healthyCount >= 1, `Flash round ${flash.id} needs >= 1 healthy option`);
      assert.ok(trapCount >= 1, `Flash round ${flash.id} needs >= 1 trap option`);
    }
  }

  assert.equal(seenIds.size, 200, 'All 200 problems must be uniquely covered');
  for (let id = 1; id <= 200; id++) {
    assert.ok(seenIds.has(id), `Missing problem id ${id}`);
  }
});

test('auth store register, login, guest, and progress persistence work cleanly', async () => {
  const store = await import('../server/store.js');
  const uname = `testpair_${Date.now()}`;
  const reg = store.registerUser({
    username: uname,
    displayName: 'Par Teste',
    password: 'segredo123',
  });
  assert.ok(reg.token);
  assert.equal(reg.user.username, uname);
  assert.equal(reg.user.progress.unlockedLevel, 1);

  const badLogin = store.loginUser({ username: uname, password: 'wrong' });
  assert.ok(badLogin.error);

  const goodLogin = store.loginUser({ username: uname, password: 'segredo123' });
  assert.ok(goodLogin.token);
  assert.equal(goodLogin.user.displayName, 'Par Teste');

  const saved = store.saveUserProgress(goodLogin.token, {
    protagonistP1: 'girl',
    boyName: 'João',
    girlName: 'Maria',
    tourCompleted: true,
    unlockedLevel: 3,
    completedLevels: [1, 2],
    bestScores: { '1': 920 },
    totalSyncPoints: 920,
  });
  assert.equal(saved.user.progress.protagonistP1, 'girl');
  assert.equal(saved.user.progress.boyName, 'João');
  assert.equal(saved.user.progress.girlName, 'Maria');
  assert.equal(saved.user.progress.tourCompleted, true);
  assert.equal(saved.user.progress.unlockedLevel, 3);
  assert.deepEqual(saved.user.progress.completedLevels, [1, 2]);
  assert.equal(saved.user.progress.bestScores['1'], 920);

  const dbPath = path.join(ROOT, 'data', 'db.json');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  delete db.users[uname];
  for (const [tok, u] of Object.entries(db.sessions)) {
    if (u === uname) delete db.sessions[tok];
  }
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
});

test('server API health, auth, and WebSocket room relay work end-to-end', async () => {
  process.env.NODE_ENV = 'production';
  const { createAppServer } = await import('../server/index.js');
  const { server, wss } = await createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);

    const netRes = await fetch(`${baseUrl}/api/network-info`);
    assert.equal(netRes.status, 200);
    const netJson = await netRes.json();
    assert.ok(Array.isArray(netJson.lanIps));

    const htmlRes = await fetch(baseUrl);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('<title>Trilho a 2</title>'));

    const guestRes = await fetch(`${baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Teste HTTP' }),
    });
    assert.equal(guestRes.status, 200);
    const guestJson = await guestRes.json();
    assert.ok(guestJson.token);
    assert.equal(guestJson.user.isGuest, true);

    // WebSocket room creation & peer relay test
    const ws1 = new WebSocket(wsUrl);
    const ws2 = new WebSocket(wsUrl);
    await Promise.all([
      new Promise((r) => ws1.once('open', r)),
      new Promise((r) => ws2.once('open', r)),
    ]);

    const roomCode = await new Promise((resolve) => {
      ws1.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'room_joined') resolve(msg.code);
      });
      ws1.send(JSON.stringify({ type: 'create_room', setup: { boyName: 'A', girlName: 'B' } }));
    });
    assert.equal(roomCode.length, 4);

    const peerJoined = new Promise((resolve) => {
      ws2.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'room_joined') resolve(msg);
      });
    });
    ws2.send(JSON.stringify({ type: 'join_room', code: roomCode }));
    const joinedPayload = await peerJoined;
    assert.equal(joinedPayload.slot, 'p2');

    const relayed = new Promise((resolve) => {
      ws2.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'game_event') resolve(msg);
      });
    });
    ws1.send(JSON.stringify({ type: 'game_event', event: 'path_approve' }));
    const ev = await relayed;
    assert.equal(ev.event, 'path_approve');

    ws1.close();
    ws2.close();

    // Clean up guest from db.json
    const dbPath = path.join(ROOT, 'data', 'db.json');
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    delete db.users[guestJson.user.username];
    delete db.sessions[guestJson.token];
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  } finally {
    wss.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

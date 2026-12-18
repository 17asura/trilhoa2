import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import WebSocket from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('all 20 levels and all 300 coherent 4-option questions exist and randomize across runs', async () => {
  const result = await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'data', 'levels.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
  });
  const code = result.outputFiles[0].text;
  const modUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  const { LEVELS, drawLevelQuestions, generateLevelObstacles } = await import(modUrl);

  assert.equal(LEVELS.length, 20, 'Must contain exactly 20 thematic levels');

  const seenIds = new Set();
  for (let i = 0; i < 20; i++) {
    const lvl = LEVELS[i];
    assert.equal(lvl.id, i + 1, `Level index ${i} should have id ${i + 1}`);
    assert.ok(lvl.title.length > 3);
    assert.ok(lvl.biomeName.length > 3);
    assert.ok(lvl.mainBossName.length > 3);
    assert.equal(lvl.questionPool.length, 15, `Level ${lvl.id} must have 15 questions in pool`);

    for (const q of lvl.questionPool) {
      assert.ok(!seenIds.has(q.id), `Duplicate question id ${q.id}`);
      seenIds.add(q.id);
      assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
      for (const opt of q.options) {
        assert.ok(opt.trim().length > 2, `Question ${q.id} has empty option`);
      }
      assert.ok(q.prompt.length > 8);
      assert.ok(q.bossName.length > 2);
      assert.ok(q.environment.length > 2);
      assert.ok(q.discussionTip.length > 5);
    }

    // Verify randomization prioritizes unseen questions on subsequent runs
    const run1 = drawLevelQuestions(lvl, []);
    assert.equal(run1.pathQuestions.length, 5);
    assert.equal(run1.bossQuestions.length, 8);
    assert.equal(run1.usedIds.length, 10);

    const run2 = drawLevelQuestions(lvl, run1.usedIds);
    const unseenIds = lvl.questionPool.filter((q) => !run1.usedIds.includes(q.id)).map((q) => q.id);
    const run2PathIds = run2.pathQuestions.map((q) => q.id);
    assert.deepEqual(
      new Set(run2PathIds),
      new Set(unseenIds),
      `Second run of level ${lvl.id} should prioritize the 5 unseen questions first`
    );

    const obstacles = generateLevelObstacles(lvl);
    assert.equal(obstacles.length, 3);
    for (const obs of obstacles) {
      assert.ok(['points', 'heart', 'shield', 'power'].includes(obs.bonusType));
      assert.equal(obs.maxHp, 3);
    }
  }

  assert.equal(seenIds.size, 300, 'All 300 themed questions must be uniquely covered');
  for (let id = 1; id <= 300; id++) {
    assert.ok(seenIds.has(id), `Missing question id ${id}`);
  }
});

test('auth store register, login, guest, and cosmetic/shop progress persistence work cleanly', async () => {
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
  assert.equal(reg.user.progress.coins, 200);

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
    coins: 700,
    unlockedCosmetics: ['none', 'classic', 'mushroom_hat'],
    equippedCosmetics: {
      boyHat: 'mushroom_hat',
      girlHat: 'mushroom_hat',
      boyOutfit: 'classic',
      girlOutfit: 'classic',
      companion: 'none',
      trail: 'classic',
    },
  });
  assert.equal(saved.user.progress.protagonistP1, 'girl');
  assert.equal(saved.user.progress.boyName, 'João');
  assert.equal(saved.user.progress.girlName, 'Maria');
  assert.equal(saved.user.progress.tourCompleted, true);
  assert.equal(saved.user.progress.unlockedLevel, 3);
  assert.deepEqual(saved.user.progress.completedLevels, [1, 2]);
  assert.equal(saved.user.progress.bestScores['1'], 920);
  assert.equal(saved.user.progress.coins, 700);
  assert.ok(saved.user.progress.unlockedCosmetics.includes('mushroom_hat'));
  assert.equal(saved.user.progress.equippedCosmetics.boyHat, 'mushroom_hat');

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
    ws1.send(JSON.stringify({ type: 'game_event', event: 'path_choose', optionIndex: 2 }));
    const ev = await relayed;
    assert.equal(ev.event, 'path_choose');
    assert.equal(ev.optionIndex, 2);

    ws1.close();
    ws2.close();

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

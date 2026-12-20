import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PassThrough } from 'node:stream';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import esbuild from 'esbuild';
import WebSocket from 'ws';

const require = createRequire(import.meta.url);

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

test('server port resolution, ecosystem config, and interactive PM2 port selector work cleanly', async () => {
  const { resolvePort, parseValidPort, createAppServer } = await import('../server/index.js');
  const { parseCliArgs, promptForPort, buildPm2Invocation } = await import('../scripts/pm2-start.mjs');

  assert.equal(resolvePort(['node', 'server/index.js'], {}), 3000);
  assert.equal(resolvePort(['node', 'server/index.js'], { PORT: '4050' }), 4050);
  assert.equal(resolvePort(['node', 'server/index.js', '--port', '4100'], { PORT: '4050' }), 4100);
  assert.equal(resolvePort(['node', 'server/index.js', '--port=4200'], {}), 4200);
  assert.equal(resolvePort(['node', 'server/index.js', '-p', '8080'], {}), 8080);

  assert.throws(() => parseValidPort('abc'));
  assert.throws(() => parseValidPort('0'));
  assert.throws(() => parseValidPort('65536'));
  assert.throws(() => resolvePort(['node', 'server/index.js', '--port'], {}));

  // Verify createAppServer reports custom port via /api/health and /api/network-info
  const { server, wss } = await createAppServer({ port: 4321 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const addr = server.address();
    const health = await (await fetch(`http://127.0.0.1:${addr.port}/api/health`)).json();
    assert.equal(health.port, 4321);
    const netInfo = await (await fetch(`http://127.0.0.1:${addr.port}/api/network-info`)).json();
    assert.equal(netInfo.port, 4321);
  } finally {
    wss.close();
    await new Promise((resolve) => server.close(resolve));
  }

  // Verify ecosystem.config.cjs reads PORT from environment dynamically
  const ecoPath = require.resolve('../ecosystem.config.cjs');
  const prevPortEnv = process.env.PORT;
  try {
    delete process.env.PORT;
    delete require.cache[ecoPath];
    assert.equal(require(ecoPath).apps[0].env.PORT, 3000);

    process.env.PORT = '4567';
    delete require.cache[ecoPath];
    assert.equal(require(ecoPath).apps[0].env.PORT, 4567);
  } finally {
    if (prevPortEnv === undefined) delete process.env.PORT;
    else process.env.PORT = prevPortEnv;
    delete require.cache[ecoPath];
  }

  // Verify scripts/pm2-start.mjs CLI parsing & prompt helper
  assert.deepEqual(parseCliArgs(['--port', '4400', '--dry-run']), {
    port: 4400,
    noBuild: false,
    dryRun: true,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['-p', '5001', '--no-build']), {
    port: 5001,
    noBuild: true,
    dryRun: false,
    help: false,
  });
  assert.throws(() => parseCliArgs(['--port', '99999']));
  assert.deepEqual(buildPm2Invocation(4400), {
    command: 'pm2',
    args: ['start', 'ecosystem.config.cjs', '--update-env'],
    port: 4400,
  });

  // Simulated interactive prompt: custom port
  {
    const input = new PassThrough();
    const output = new PassThrough();
    const promptPromise = promptForPort({ input, output, defaultPort: 3000 });
    input.end('4444\n');
    const chosen = await promptPromise;
    assert.equal(chosen, 4444);
  }

  // Simulated interactive prompt: empty Enter keeps default
  {
    const input = new PassThrough();
    const output = new PassThrough();
    const promptPromise = promptForPort({ input, output, defaultPort: 3123 });
    input.end('\n');
    const chosen = await promptPromise;
    assert.equal(chosen, 3123);
  }

  // Verify real subprocess execution of pm2:start with --dry-run (interactive stdin & CLI flag)
  const dryPrompt = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'pm2-start.mjs'), '--dry-run'], {
    input: '4777\n',
    encoding: 'utf8',
  });
  assert.equal(dryPrompt.status, 0);
  assert.match(dryPrompt.stdout, /PORT=4777 pm2 start ecosystem\.config\.cjs --update-env/);

  const dryFlag = spawnSync(
    process.execPath,
    [path.join(ROOT, 'scripts', 'pm2-start.mjs'), '--port', '4888', '--dry-run'],
    { encoding: 'utf8' }
  );
  assert.equal(dryFlag.status, 0);
  assert.match(dryFlag.stdout, /PORT=4888 pm2 start ecosystem\.config\.cjs --update-env/);
});

import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  getUserByToken,
  loginGuest,
  loginUser,
  logoutToken,
  registerUser,
  saveUserProgress,
} from './store.js';
import { attachRoomServer } from './rooms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_PORT = 3000;
const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

export function parseValidPort(rawPort) {
  const trimmed = String(rawPort ?? '').trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error(`Porta inválida "${rawPort}". Usa um número inteiro entre 1 e 65535.`);
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (parsed < 1 || parsed > 65535) {
    throw new Error(`Porta fora do intervalo permitido "${rawPort}". Usa um valor entre 1 e 65535.`);
  }
  return parsed;
}

export function resolvePort(argv = process.argv, env = process.env, defaultPort = DEFAULT_PORT) {
  let rawPort;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' || arg === '-p') {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('-')) {
        throw new Error('Falta o número da porta após --port / -p.');
      }
      rawPort = next;
      break;
    }
    if (arg.startsWith('--port=')) {
      rawPort = arg.slice('--port='.length);
      break;
    }
  }

  if (rawPort === undefined && env.PORT !== undefined && String(env.PORT).trim() !== '') {
    rawPort = String(env.PORT);
  }

  if (rawPort === undefined || String(rawPort).trim() === '') {
    return defaultPort;
  }

  return parseValidPort(rawPort);
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

export async function createAppServer(options = {}) {
  const serverPort = options.port ?? resolvePort();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, port: serverPort });
  });

  app.get('/api/network-info', (req, res) => {
    const hostHeader = String(req.headers.hostname || req.headers.host || '');
    const isLocalRequest =
      !isProd || hostHeader.startsWith('localhost') || hostHeader.startsWith('127.0.0.1');
    if (!isLocalRequest) {
      res.json({ port: serverPort, lanIps: [] });
      return;
    }
    const nets = os.networkInterfaces();
    const lanIps = [];
    for (const iface of Object.values(nets)) {
      for (const net of iface || []) {
        if (net.family === 'IPv4' && !net.internal) {
          lanIps.push(net.address);
        }
      }
    }
    res.json({ port: serverPort, lanIps });
  });

  app.post('/api/auth/register', (req, res) => {
    const result = registerUser(req.body || {});
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/auth/login', (req, res) => {
    const result = loginUser(req.body || {});
    if (result.error) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/auth/guest', (req, res) => {
    const result = loginGuest(req.body?.displayName);
    res.json(result);
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractToken(req);
    const user = getUserByToken(token);
    if (!user) {
      res.status(401).json({ error: 'Não autenticado.' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/auth/logout', (req, res) => {
    logoutToken(extractToken(req));
    res.json({ ok: true });
  });

  app.post('/api/progress', (req, res) => {
    const token = extractToken(req);
    const result = saveUserProgress(token, req.body || {});
    if (result.error) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  const server = http.createServer(app);
  const wss = attachRoomServer(server);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  return { app, server, wss };
}

const isDirectRun =
  (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) ||
  process.env.pm_id !== undefined;

if (isDirectRun) {
  let listenPort;
  try {
    listenPort = resolvePort();
  } catch (err) {
    console.error(`[Trilho a 2] ${err.message}`);
    process.exit(1);
  }
  const { server, wss } = await createAppServer({ port: listenPort });
  server.listen(listenPort, () => {
    console.log(`Trilho a 2 running at http://localhost:${listenPort}`);
  });

  const shutdown = () => {
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

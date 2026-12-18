import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ users: {}, sessions: {} }, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || {},
      sessions: parsed.sessions || {},
    };
  } catch {
    return { users: {}, sessions: {} };
  }
}

function pruneStaleGuests(db) {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  for (const [uname, user] of Object.entries(db.users)) {
    if (user.isGuest && user.createdAt && new Date(user.createdAt).getTime() < cutoff) {
      delete db.users[uname];
    }
  }
  for (const [tok, uname] of Object.entries(db.sessions)) {
    if (!db.users[uname]) {
      delete db.sessions[tok];
    }
  }
}

function writeDb(db) {
  ensureDb();
  pruneStaleGuests(db);
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createDefaultProgress() {
  return {
    protagonistP1: 'boy',
    boyName: 'Lucas',
    girlName: 'Clara',
    tourCompleted: false,
    unlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    totalSyncPoints: 0,
    coins: 200,
    unlockedCosmetics: ['none', 'classic'],
    equippedCosmetics: {
      boyHat: 'none',
      girlHat: 'none',
      boyOutfit: 'classic',
      girlOutfit: 'classic',
      companion: 'none',
      trail: 'classic',
    },
    recentQuestionIds: {},
    unlockAllMode: false,
  };
}

function sanitizeUser(user) {
  const defaults = createDefaultProgress();
  const rawProgress = user.progress || {};
  const coins =
    typeof rawProgress.coins === 'number'
      ? rawProgress.coins
      : typeof rawProgress.totalSyncPoints === 'number'
      ? rawProgress.totalSyncPoints + 200
      : defaults.coins;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    isGuest: Boolean(user.isGuest),
    progress: {
      ...defaults,
      ...rawProgress,
      coins,
      unlockedCosmetics: Array.isArray(rawProgress.unlockedCosmetics)
        ? Array.from(new Set([...defaults.unlockedCosmetics, ...rawProgress.unlockedCosmetics]))
        : defaults.unlockedCosmetics,
      equippedCosmetics: {
        ...defaults.equippedCosmetics,
        ...(rawProgress.equippedCosmetics || {}),
      },
      recentQuestionIds:
        rawProgress.recentQuestionIds && typeof rawProgress.recentQuestionIds === 'object'
          ? rawProgress.recentQuestionIds
          : {},
    },
    createdAt: user.createdAt,
  };
}

export function registerUser({ username, displayName, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanDisplay = String(displayName || username || '').trim();
  const cleanPass = String(password || '');

  if (cleanUser.length < 3) {
    return { error: 'O nome de utilizador deve ter pelo menos 3 caracteres.' };
  }
  if (!/^[a-z0-9._-]+$/.test(cleanUser)) {
    return { error: 'Usa apenas letras, números, ponto, hífen ou underscore no utilizador.' };
  }
  if (cleanPass.length < 4) {
    return { error: 'A palavra-passe deve ter pelo menos 4 caracteres.' };
  }

  const db = readDb();
  if (db.users[cleanUser]) {
    return { error: 'Este nome de utilizador já está registado.' };
  }

  const user = {
    id: crypto.randomUUID(),
    username: cleanUser,
    displayName: cleanDisplay || cleanUser,
    passwordHash: hashPassword(cleanPass),
    isGuest: false,
    progress: createDefaultProgress(),
    createdAt: new Date().toISOString(),
  };

  const token = crypto.randomBytes(24).toString('hex');
  db.users[cleanUser] = user;
  db.sessions[token] = cleanUser;
  writeDb(db);

  return { token, user: sanitizeUser(user) };
}

export function loginUser({ username, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  const db = readDb();
  const user = db.users[cleanUser];
  if (!user || !verifyPassword(cleanPass, user.passwordHash)) {
    return { error: 'Utilizador ou palavra-passe inválidos.' };
  }

  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = cleanUser;
  writeDb(db);

  return { token, user: sanitizeUser(user) };
}

export function loginGuest(displayName) {
  const db = readDb();
  const suffix = crypto.randomBytes(3).toString('hex');
  const guestUsername = `convidado_${suffix}`;
  const cleanDisplay = String(displayName || '').trim() || 'Casal Explorador';

  const user = {
    id: crypto.randomUUID(),
    username: guestUsername,
    displayName: cleanDisplay,
    passwordHash: '',
    isGuest: true,
    progress: createDefaultProgress(),
    createdAt: new Date().toISOString(),
  };

  const token = crypto.randomBytes(24).toString('hex');
  db.users[guestUsername] = user;
  db.sessions[token] = guestUsername;
  writeDb(db);

  return { token, user: sanitizeUser(user) };
}

export function getUserByToken(token) {
  if (!token) return null;
  const db = readDb();
  const username = db.sessions[token];
  if (!username || !db.users[username]) return null;
  return sanitizeUser(db.users[username]);
}

export function logoutToken(token) {
  if (!token) return;
  const db = readDb();
  delete db.sessions[token];
  writeDb(db);
}

export function saveUserProgress(token, patch) {
  if (!token) return { error: 'Sessão inválida.' };
  const db = readDb();
  const username = db.sessions[token];
  if (!username || !db.users[username]) {
    return { error: 'Sessão expirada.' };
  }

  const current = { ...createDefaultProgress(), ...(db.users[username].progress || {}) };
  const next = {
    ...current,
    ...(patch.protagonistP1 === 'boy' || patch.protagonistP1 === 'girl'
      ? { protagonistP1: patch.protagonistP1 }
      : {}),
    ...(typeof patch.boyName === 'string' && patch.boyName.trim()
      ? { boyName: patch.boyName.trim().slice(0, 20) }
      : {}),
    ...(typeof patch.girlName === 'string' && patch.girlName.trim()
      ? { girlName: patch.girlName.trim().slice(0, 20) }
      : {}),
    ...(typeof patch.tourCompleted === 'boolean' ? { tourCompleted: patch.tourCompleted } : {}),
    ...(typeof patch.unlockAllMode === 'boolean' ? { unlockAllMode: patch.unlockAllMode } : {}),
    ...(typeof patch.unlockedLevel === 'number'
      ? { unlockedLevel: Math.max(current.unlockedLevel, Math.min(20, patch.unlockedLevel)) }
      : {}),
    ...(Array.isArray(patch.completedLevels)
      ? {
          completedLevels: Array.from(
            new Set([...current.completedLevels, ...patch.completedLevels])
          ).sort((a, b) => a - b),
        }
      : {}),
    ...(patch.bestScores && typeof patch.bestScores === 'object'
      ? {
          bestScores: Object.entries(patch.bestScores).reduce(
            (acc, [lvl, score]) => {
              const numScore = Number(score) || 0;
              acc[lvl] = Math.max(Number(current.bestScores?.[lvl] || 0), numScore);
              return acc;
            },
            { ...(current.bestScores || {}) }
          ),
        }
      : {}),
    ...(typeof patch.totalSyncPoints === 'number'
      ? { totalSyncPoints: Math.max(0, Math.round(patch.totalSyncPoints)) }
      : {}),
    ...(typeof patch.coins === 'number'
      ? { coins: Math.max(0, Math.round(patch.coins)) }
      : {}),
    ...(Array.isArray(patch.unlockedCosmetics)
      ? {
          unlockedCosmetics: Array.from(
            new Set([...(current.unlockedCosmetics || ['none', 'classic']), ...patch.unlockedCosmetics])
          ),
        }
      : {}),
    ...(patch.equippedCosmetics && typeof patch.equippedCosmetics === 'object'
      ? {
          equippedCosmetics: {
            ...createDefaultProgress().equippedCosmetics,
            ...(current.equippedCosmetics || {}),
            ...patch.equippedCosmetics,
          },
        }
      : {}),
    ...(patch.recentQuestionIds && typeof patch.recentQuestionIds === 'object'
      ? {
          recentQuestionIds: {
            ...(current.recentQuestionIds || {}),
            ...patch.recentQuestionIds,
          },
        }
      : {}),
  };

  db.users[username].progress = next;
  writeDb(db);
  return { user: sanitizeUser(db.users[username]) };
}

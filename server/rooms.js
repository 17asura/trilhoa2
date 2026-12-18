import crypto from 'node:crypto';
import { WebSocketServer } from 'ws';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

export function attachRoomServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const rooms = new Map();

  function sendJson(ws, payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastRoomState(room) {
    const payload = {
      type: 'room_state',
      code: room.code,
      hostConnected: Boolean(room.host),
      guestConnected: Boolean(room.guest),
      setup: room.setup,
    };
    sendJson(room.host, payload);
    sendJson(room.guest, payload);
  }

  function removeSocketFromRoom(ws) {
    if (!ws.roomCode) return;
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    if (room.host === ws) {
      room.host = null;
      sendJson(room.guest, { type: 'partner_left', role: 'host' });
    }
    if (room.guest === ws) {
      room.guest = null;
      sendJson(room.host, { type: 'partner_left', role: 'guest' });
    }
    if (!room.host && !room.guest) {
      rooms.delete(ws.roomCode);
    } else {
      broadcastRoomState(room);
    }
    ws.roomCode = null;
    ws.playerSlot = null;
  }

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'create_room') {
        removeSocketFromRoom(ws);
        let code = generateRoomCode();
        while (rooms.has(code)) {
          code = generateRoomCode();
        }
        const room = {
          code,
          host: ws,
          guest: null,
          snapshot: null,
          setup: {
            protagonistP1: msg.setup?.protagonistP1 || 'boy',
            boyName: msg.setup?.boyName || 'Lucas',
            girlName: msg.setup?.girlName || 'Clara',
            levelId: msg.setup?.levelId || 1,
            equippedCosmetics: msg.setup?.equippedCosmetics || undefined,
          },
        };
        rooms.set(code, room);
        ws.roomCode = code;
        ws.playerSlot = 'p1';
        sendJson(ws, { type: 'room_joined', code, slot: 'p1', setup: room.setup });
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'join_room') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: 'Sala não encontrada. Verifica o código.' });
          return;
        }
        if (room.guest && room.guest !== ws) {
          sendJson(ws, { type: 'room_error', message: 'Esta sala já tem dois jogadores.' });
          return;
        }
        removeSocketFromRoom(ws);
        room.guest = ws;
        ws.roomCode = code;
        ws.playerSlot = 'p2';
        sendJson(ws, { type: 'room_joined', code, slot: 'p2', setup: room.setup });
        broadcastRoomState(room);
        if (room.snapshot) {
          sendJson(ws, { type: 'sync_snapshot', snapshot: room.snapshot });
        } else if (room.host) {
          sendJson(room.host, { type: 'request_snapshot' });
        }
        return;
      }

      if (msg.type === 'leave_room') {
        removeSocketFromRoom(ws);
        return;
      }

      const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
      if (!room) return;

      if (msg.type === 'update_setup') {
        room.setup = { ...room.setup, ...(msg.setup || {}) };
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'sync_snapshot') {
        room.snapshot = msg.snapshot || null;
        if (ws === room.host && room.guest) {
          sendJson(room.guest, { type: 'sync_snapshot', snapshot: room.snapshot });
        }
        return;
      }

      const peer = ws === room.host ? room.guest : room.host;
      if (msg.type === 'player_move' || msg.type === 'game_event') {
        if (msg.event === 'start_level' && msg.levelId) {
          room.setup.levelId = Number(msg.levelId);
          room.snapshot = null;
        }
        sendJson(peer, msg);
      }
    });

    ws.on('close', () => {
      removeSocketFromRoom(ws);
    });
  });

  // Keep WebSocket connections alive behind Nginx reverse proxy idle timeouts
  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  httpServer.on('close', () => {
    clearInterval(heartbeatInterval);
    wss.close();
  });

  return wss;
}

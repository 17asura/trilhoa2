const rawPort = process.env.PORT;
let port = 3000;
if (rawPort !== undefined && String(rawPort).trim() !== '') {
  const trimmed = String(rawPort).trim();
  const parsed = /^\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : NaN;
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Porta inválida em PORT="${rawPort}". Usa um número entre 1 e 65535.`);
  }
  port = parsed;
}

module.exports = {
  apps: [
    {
      name: 'trilho-a-2',
      script: './server/index.js',
      args: '--prod',
      // Keep 1 fork instance so in-memory WebSocket rooms and data/db.json stay consistent
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: port,
      },
    },
  ],
};

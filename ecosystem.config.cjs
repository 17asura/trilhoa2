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
        PORT: 3005,
      },
    },
  ],
};

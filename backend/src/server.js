const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { createApp } = require('./app');

async function start() {
  const app = await createApp();
  const { port, host, demo } = app.locals.config;
  const server = app.listen(port, host, () => {
    console.log(`TREN listening on http://${host}:${port}${demo ? ' (demo: synthetic data, in-memory database)' : ''}`);
  });
  server.on('error', async (error) => {
    console.error('HTTP server failed:', error.code);
    await app.locals.close();
    process.exitCode = 1;
  });
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(async () => {
      try { await app.locals.close(); }
      catch { process.exitCode = 1; }
      clearTimeout(timeout);
    });
    server.closeIdleConnections();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  return server;
}

if (require.main === module) start().catch((error) => {
  console.error('Startup failed:', error.message);
  process.exitCode = 1;
});
module.exports = { start };

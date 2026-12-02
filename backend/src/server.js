const app = require('./app');
const config = require('./config/environment');
const { testConnection } = require('./database/db');

async function startServer() {
  console.log('================================================================');
  console.log('       KUZU PHONICS STATEWIDE EDUCATIONAL PLATFORM API           ');
  console.log('       Apex Authority: DIET Gangtok, Government of Sikkim       ');
  console.log('================================================================');

  // Test DB connection
  await testConnection();

  let activePort = config.PORT;
  const startListen = (portToTry) => {
    const srv = app.listen(portToTry, () => {
      console.log(`[Server] Running in ${config.NODE_ENV} mode on port ${portToTry} (IPv4 + IPv6 Dual-Stack)`);
      console.log(`[Endpoints] Base URL: http://localhost:${portToTry}`);
      console.log(`[Health] Check status: http://localhost:${portToTry}/health`);
      console.log(`[App URL] http://localhost:${portToTry}/`);
      console.log('================================================================');
    });

    // High-Concurrency Connection Tuning (Supports 10,000+ simultaneous sockets)
    srv.keepAliveTimeout = 65000;
    srv.headersTimeout = 66000;
    srv.maxConnections = 10000;

    srv.on('error', (err) => {
      if ((err.code === 'EADDRINUSE' || err.code === 'EACCES') && portToTry !== 5050) {
        console.warn(`[Server] Port ${portToTry} unavailable (${err.code}). Trying fallback port 5050...`);
        startListen(5050);
      } else {
        console.error('[Fatal Error] Server failed to start:', err);
        process.exit(1);
      }
    });

    // Graceful shutdown
    const shutdown = () => {
      console.log('[Server] Gracefully shutting down...');
      srv.close(() => {
        console.log('[Server] Closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  };

  startListen(activePort);
}

startServer().catch(err => {
  console.error('[Fatal Error] Server failed to start:', err);
  process.exit(1);
});

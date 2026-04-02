import 'dotenv/config';
import http from 'http';
import app from './app';
import { wsManager } from './websocket';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase } from './config/database';
import { redis } from './config/redis';

const PORT = parseInt(process.env.PORT || '4000', 10);

async function start() {
  // Connect to MongoDB
  await connectDatabase();

  const server = http.createServer(app);

  // Initialize WebSocket
  wsManager.initialize(server);

  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        await disconnectDatabase();
      } catch (err) {
        logger.error('Error closing MongoDB', { error: (err as Error).message });
      }

      try {
        await redis.quit();
        logger.info('Redis connection closed');
      } catch (err) {
        logger.error('Error closing Redis', { error: (err as Error).message });
      }

      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled Rejection', { reason: String(reason) });
  });

  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
    process.exit(1);
  });
}

start().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});

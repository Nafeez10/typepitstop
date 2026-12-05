import http from 'node:http';
import { createApp } from './app';
import { createContainer } from './shared/container';
import { logger } from './shared/infrastructure/logger';

const container = createContainer();
const app = createApp(container);
const httpServer = http.createServer(app);
const wsServer = container.racesModule.attachWebSocketServer(httpServer);

httpServer.listen(container.env.PORT, () => {
  logger.info({ port: container.env.PORT, nodeEnv: container.env.NODE_ENV }, 'TypePitStop server listening');
});

let isShuttingDown = false;

const gracefulShutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info({ signal }, 'Initiating graceful shutdown');

  await new Promise<void>((resolve) => {
    httpServer.close(() => resolve());
  });

  await wsServer.closeAll();
  container.racesModule.clearInProcessTimers();
  await container.authModule.drainEmailQueue();

  if (container.redisClient) {
    await container.redisClient.quit();
  }

  await container.pool.end();
  logger.info('Graceful shutdown completed');
  process.exit(0);
};

process.on('SIGTERM', () => {
  void gracefulShutdown('SIGTERM');
});

process.on('SIGINT', () => {
  void gracefulShutdown('SIGINT');
});


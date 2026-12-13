import { createApp } from './app';
import { getEnv } from './config/env';
import { connectDatabase, disconnectDatabase } from './db/prisma';
import { createLogger } from './utils/logger';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const logger = createLogger({ level: env.logLevel });

  await connectDatabase();
  logger.info('PostgreSQL connection established');

  const app = createApp({ corsOrigin: env.corsOrigin, logger });

  const server = app.listen(env.port, () => {
    logger.info('Event Ticket Booking API listening', {
      port: env.port,
      nodeEnv: env.nodeEnv,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info('Shutting down gracefully', { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();

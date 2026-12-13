import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { createCorsOptions } from './config/cors';
import { getEnv } from './config/env';
import { AppContainer, createContainer } from './container';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { AuthRateLimitOptions } from './middleware/rate-limit.middleware';
import { requestLogger } from './middleware/request-logger.middleware';
import { DatabaseHealthCheck } from './modules/health/health.controller';
import { createApiRouter } from './routes';
import { sendSuccess } from './utils/api-response';
import { createLogger, Logger } from './utils/logger';

export interface CreateAppOptions {
  container?: AppContainer;
  prisma?: PrismaClient;
  corsOrigin?: string;
  logger?: Logger;
  healthCheck?: DatabaseHealthCheck;
  authRateLimit?: AuthRateLimitOptions;
}

/**
 * Creates and configures the Express application without binding a network port.
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const env = getEnv();
  const logger = options.logger ?? createLogger({ level: env.logLevel });
  const container =
    options.container ??
    createContainer({
      prisma: options.prisma,
      healthCheck: options.healthCheck,
      authRateLimit: options.authRateLimit,
    });
  const corsOrigin = options.corsOrigin ?? env.corsOrigin;

  if (env.nodeEnv === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(cors(createCorsOptions(corsOrigin)));
  app.use(express.json());
  app.use(requestLogger(logger));

  app.get('/', (_req, res) => {
    sendSuccess(res, {
      status: 'ok',
      service: 'event-ticket-booking-api',
      health: '/api/health',
    });
  });

  app.use('/api', createApiRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}

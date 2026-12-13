import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { getEnv } from './config/env';
import { AppContainer, createContainer } from './container';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { createApiRouter } from './routes';

export interface CreateAppOptions {
  container?: AppContainer;
  corsOrigin?: string;
}

/**
 * Creates and configures the Express application without binding a network port.
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();
  const container = options.container ?? createContainer();
  const corsOrigin = options.corsOrigin ?? getEnv().corsOrigin;

  app.use(helmet());
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json());

  app.use('/api', createApiRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

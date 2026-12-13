import { Router } from 'express';
import { AppContainer } from '../container';
import { createHealthRouter } from './health.routes';

/**
 * Registers all versioned/top-level API routers.
 */
export function createApiRouter(container: AppContainer): Router {
  const router = Router();
  router.use('/health', createHealthRouter(container.healthController));
  return router;
}

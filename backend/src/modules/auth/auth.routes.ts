import { RequestHandler, Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

export interface CreateAuthRouterOptions {
  authenticateMiddleware: RequestHandler;
  rateLimiterMiddleware: RequestHandler;
}

export function createAuthRouter(
  controller: AuthController,
  options: CreateAuthRouterOptions,
): Router {
  const router = Router();

  router.post(
    '/register',
    options.rateLimiterMiddleware,
    validateRequest({ body: registerSchema }),
    controller.register,
  );
  router.post(
    '/login',
    options.rateLimiterMiddleware,
    validateRequest({ body: loginSchema }),
    controller.login,
  );
  router.get('/me', options.authenticateMiddleware, controller.me);

  return router;
}

import { Router } from 'express';
import { AppContainer } from '../container';
import { createAuthRouter } from '../modules/auth/auth.routes';
import { createBookingsRouter } from '../modules/bookings/bookings.routes';
import { createEventsRouter } from '../modules/events/events.routes';
import { createHealthRouter } from '../modules/health/health.routes';
import { createUsersRouter } from '../modules/users/users.routes';

/**
 * Registers all top-level API module routers.
 */
export function createApiRouter(container: AppContainer): Router {
  const router = Router();

  router.use('/health', createHealthRouter(container.healthController));
  router.use(
    '/auth',
    createAuthRouter(container.authController, {
      authenticateMiddleware: container.authenticateMiddleware,
      rateLimiterMiddleware: container.authRateLimiter,
    }),
  );
  router.use('/users', createUsersRouter(container.usersController));
  router.use(
    '/events',
    createEventsRouter(container.eventsController, {
      authenticateMiddleware: container.authenticateMiddleware,
      bookTicketsHandler: container.bookingsController.bookForEvent,
    }),
  );
  router.use(
    '/bookings',
    createBookingsRouter(container.bookingsController, {
      authenticateMiddleware: container.authenticateMiddleware,
    }),
  );

  return router;
}

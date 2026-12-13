import { RequestHandler, Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { BookingsController } from './bookings.controller';
import { bookingIdParamSchema, listBookingsQuerySchema } from './bookings.schemas';

export interface CreateBookingsRouterOptions {
  authenticateMiddleware: RequestHandler;
}

export function createBookingsRouter(
  controller: BookingsController,
  options: CreateBookingsRouterOptions,
): Router {
  const router = Router();

  router.get(
    '/me',
    options.authenticateMiddleware,
    validateRequest({ query: listBookingsQuerySchema }),
    controller.listMyBookings,
  );
  router.get(
    '/:id',
    options.authenticateMiddleware,
    validateRequest({ params: bookingIdParamSchema }),
    controller.getById,
  );
  router.post(
    '/:id/cancel',
    options.authenticateMiddleware,
    validateRequest({ params: bookingIdParamSchema }),
    controller.cancel,
  );

  return router;
}

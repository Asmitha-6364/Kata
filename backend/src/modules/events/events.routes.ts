import { RequestHandler, Router } from 'express';
import { requireAdmin } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validate.middleware';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import { EventsController } from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';

export interface CreateEventsRouterOptions {
  authenticateMiddleware: RequestHandler;
  bookTicketsHandler: RequestHandler;
}

export function createEventsRouter(
  controller: EventsController,
  options: CreateEventsRouterOptions,
): Router {
  const router = Router();

  router.get('/', validateRequest({ query: listEventsQuerySchema }), controller.list);
  router.get('/search', validateRequest({ query: searchEventsQuerySchema }), controller.search);
  router.get('/:id', validateRequest({ params: eventIdParamSchema }), controller.getById);

  router.post(
    '/',
    options.authenticateMiddleware,
    requireAdmin,
    validateRequest({ body: createEventSchema }),
    controller.create,
  );
  router.put(
    '/:id',
    options.authenticateMiddleware,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema, body: updateEventSchema }),
    controller.update,
  );
  router.delete(
    '/:id',
    options.authenticateMiddleware,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema }),
    controller.remove,
  );
  router.post(
    '/:id/add-seats',
    options.authenticateMiddleware,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema, body: addSeatsSchema }),
    controller.addSeats,
  );
  router.post(
    '/:id/book',
    options.authenticateMiddleware,
    validateRequest({ params: eventIdParamSchema, body: bookTicketsSchema }),
    options.bookTicketsHandler,
  );

  return router;
}

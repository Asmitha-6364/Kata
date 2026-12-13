import { Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { BookingsController } from './bookings.controller';
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
} from './bookings.schemas';

export function createBookingsRouter(controller: BookingsController): Router {
  const router = Router();

  router.get('/', validateRequest({ query: listBookingsQuerySchema }), controller.list);
  router.get('/:id', validateRequest({ params: bookingIdParamSchema }), controller.getById);
  router.post('/', validateRequest({ body: createBookingSchema }), controller.create);
  router.patch('/:id/cancel', validateRequest({ params: bookingIdParamSchema }), controller.cancel);

  return router;
}

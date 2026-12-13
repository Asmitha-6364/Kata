import { Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { EventsController } from './events.controller';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';

export function createEventsRouter(controller: EventsController): Router {
  const router = Router();

  router.get('/', validateRequest({ query: listEventsQuerySchema }), controller.list);
  router.get('/:id', validateRequest({ params: eventIdParamSchema }), controller.getById);
  router.post('/', validateRequest({ body: createEventSchema }), controller.create);
  router.patch(
    '/:id',
    validateRequest({ params: eventIdParamSchema, body: updateEventSchema }),
    controller.update,
  );
  router.delete('/:id', validateRequest({ params: eventIdParamSchema }), controller.remove);

  return router;
}

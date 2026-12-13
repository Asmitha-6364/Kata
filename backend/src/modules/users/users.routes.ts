import { Router } from 'express';
import { validateRequest } from '../../middleware/validate.middleware';
import { UsersController } from './users.controller';
import { updateUserProfileSchema, userIdParamSchema } from './users.schemas';

export function createUsersRouter(controller: UsersController): Router {
  const router = Router();

  router.get('/:id', validateRequest({ params: userIdParamSchema }), controller.getById);
  router.patch(
    '/:id',
    validateRequest({ params: userIdParamSchema, body: updateUserProfileSchema }),
    controller.updateProfile,
  );

  return router;
}

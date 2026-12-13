import { z } from 'zod';

export const userIdParamSchema = z.object({
  id: z.string().uuid('User ID must be a valid UUID'),
});

export const updateUserProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;

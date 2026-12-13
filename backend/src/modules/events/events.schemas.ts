import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Event ID must be a valid UUID'),
});

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(80),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid UTC dateTime is required' }),
  ticketPrice: z.coerce.number().nonnegative('Ticket price must be zero or positive'),
  totalSeats: z.coerce.number().int().positive('Total seats must be at least 1'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listEventsQuerySchema = z.object({
  category: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type EventIdParam = z.infer<typeof eventIdParamSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;

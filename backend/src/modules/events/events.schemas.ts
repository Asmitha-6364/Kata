import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Event ID must be a valid UUID'),
});

const eventBaseFields = {
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code is required')
    .max(50)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(80),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid UTC dateTime is required' }),
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a valid number' })
    .finite()
    .nonnegative('Ticket price must be zero or positive'),
  totalSeats: z.coerce
    .number({ invalid_type_error: 'Total seats must be a valid integer' })
    .int('Total seats must be a whole number')
    .positive('Total seats must be at least 1'),
  availableSeats: z.coerce
    .number({ invalid_type_error: 'Available seats must be a valid integer' })
    .int('Available seats must be a whole number')
    .nonnegative('Available seats cannot be negative')
    .optional(),
};

export const createEventSchema = z
  .object(eventBaseFields)
  .refine((data) => data.availableSeats === undefined || data.availableSeats <= data.totalSeats, {
    message: 'Available seats cannot exceed total seats',
    path: ['availableSeats'],
  });

export const updateEventSchema = z
  .object({
    eventCode: eventBaseFields.eventCode.optional(),
    name: eventBaseFields.name.optional(),
    description: eventBaseFields.description.optional(),
    venue: eventBaseFields.venue.optional(),
    category: eventBaseFields.category.optional(),
    dateTime: eventBaseFields.dateTime.optional(),
    ticketPrice: eventBaseFields.ticketPrice.optional(),
    totalSeats: eventBaseFields.totalSeats.optional(),
    availableSeats: eventBaseFields.availableSeats,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  })
  .refine(
    (data) =>
      data.availableSeats === undefined ||
      data.totalSeats === undefined ||
      data.availableSeats <= data.totalSeats,
    {
      message: 'Available seats cannot exceed total seats',
      path: ['availableSeats'],
    },
  );

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: z.coerce.date({ invalid_type_error: 'Invalid startDate' }).optional(),
    endDate: z.coerce.date({ invalid_type_error: 'Invalid endDate' }).optional(),
    minPrice: z.coerce.number().finite().nonnegative().optional(),
    maxPrice: z.coerce.number().finite().nonnegative().optional(),
    sortBy: z.enum(['dateTime', 'ticketPrice', 'name', 'availableSeats']).default('dateTime'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .refine((query) => !query.startDate || !query.endDate || query.startDate <= query.endDate, {
    message: 'startDate must be before or equal to endDate',
    path: ['startDate'],
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    {
      message: 'minPrice must be less than or equal to maxPrice',
      path: ['minPrice'],
    },
  );

export type EventIdParam = z.infer<typeof eventIdParamSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seat count must be a valid integer' })
    .int('Seat count must be a whole number')
    .positive('Seat count must be at least 1'),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

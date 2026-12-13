import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Booking ID must be a valid UUID'),
});

export const createBookingSchema = z.object({
  eventId: z.string().uuid('Event ID must be a valid UUID'),
  tickets: z.coerce
    .number()
    .int('Tickets must be an integer')
    .positive('At least 1 ticket is required')
    .max(20, 'Cannot book more than 20 tickets per booking'),
});

export const listBookingsQuerySchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;

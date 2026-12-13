import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Booking ID must be a valid UUID'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket count must be a valid integer' })
    .int('Tickets must be a whole number')
    .positive('At least 1 ticket is required')
    .max(100, 'Cannot book more than 100 tickets in a single booking'),
});

export const listBookingsQuerySchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;
export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;

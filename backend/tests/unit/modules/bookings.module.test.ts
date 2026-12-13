import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../src/app';
import {
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
} from '../../../src/modules/bookings/bookings.schemas';

describe('Bookings Module Foundation', () => {
  const app = createApp({
    healthCheck: vi.fn().mockResolvedValue({ status: 'up' }),
  });

  describe('Validation Schemas', () => {
    it('validates createBookingSchema with UUID eventId and positive integer tickets', () => {
      const result = createBookingSchema.safeParse({
        eventId: '550e8400-e29b-41d4-a716-446655440000',
        tickets: 3,
      });

      expect(result.success).toBe(true);
    });

    it('rejects non-integer or non-positive ticket counts', () => {
      expect(
        createBookingSchema.safeParse({
          eventId: '550e8400-e29b-41d4-a716-446655440000',
          tickets: 0,
        }).success,
      ).toBe(false);

      expect(
        createBookingSchema.safeParse({
          eventId: '550e8400-e29b-41d4-a716-446655440000',
          tickets: 1.5,
        }).success,
      ).toBe(false);
    });

    it('validates bookingIdParamSchema and listBookingsQuerySchema', () => {
      expect(
        bookingIdParamSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' }).success,
      ).toBe(true);
      expect(listBookingsQuerySchema.parse({ status: 'CANCELLED' })).toMatchObject({
        status: 'CANCELLED',
        page: 1,
        limit: 20,
      });
    });
  });

  describe('Routes & Controller Wiring', () => {
    it('POST /api/bookings returns 400 on invalid payload', async () => {
      const res = await request(app).post('/api/bookings').send({ tickets: -1 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('POST /api/bookings returns 501 for valid payload (booking not implemented yet)', async () => {
      const res = await request(app).post('/api/bookings').send({
        eventId: '550e8400-e29b-41d4-a716-446655440000',
        tickets: 2,
      });

      expect(res.status).toBe(501);
      expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
    });
  });
});

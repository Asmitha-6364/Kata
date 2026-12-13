import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../src/app';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../../../src/modules/events/events.schemas';

describe('Events Module Foundation', () => {
  const app = createApp({
    healthCheck: vi.fn().mockResolvedValue({ status: 'up' }),
  });

  describe('Validation Schemas', () => {
    it('validates createEventSchema with UTC ISO dateTime and positive price/seats', () => {
      const parsed = createEventSchema.parse({
        eventCode: 'EVT-101',
        name: 'Clean Code Live',
        description: 'Engineering workshop',
        venue: 'Main Auditorium',
        category: 'Workshop',
        dateTime: '2027-05-01T14:00:00.000Z',
        ticketPrice: 49.99,
        totalSeats: 150,
      });

      expect(parsed.totalSeats).toBe(150);
      expect(parsed.dateTime).toBeInstanceOf(Date);
    });

    it('rejects negative ticketPrice or zero seats', () => {
      const result = createEventSchema.safeParse({
        eventCode: 'EVT-102',
        name: 'Bad Event',
        description: 'Invalid numbers',
        venue: 'Hall A',
        category: 'Tech',
        dateTime: '2027-05-01T14:00:00.000Z',
        ticketPrice: -10,
        totalSeats: 0,
      });

      expect(result.success).toBe(false);
    });

    it('parses pagination query defaults for listEventsQuerySchema', () => {
      const parsed = listEventsQuerySchema.parse({});
      expect(parsed).toEqual({ page: 1, limit: 20 });
    });

    it('requires at least one field in updateEventSchema', () => {
      expect(updateEventSchema.safeParse({}).success).toBe(false);
      expect(updateEventSchema.safeParse({ venue: 'New Venue' }).success).toBe(true);
    });
  });

  describe('Routes & Controller Wiring', () => {
    it('POST /api/events returns 400 on invalid payload', async () => {
      const res = await request(app).post('/api/events').send({ name: '' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('GET /api/events returns 501 (foundation stub)', async () => {
      const res = await request(app).get('/api/events');

      expect(res.status).toBe(501);
      expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
    });
  });
});

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

describe('API Health & Error Handling', () => {
  it('GET /api/health returns 200 with consistent success envelope and DB status', async () => {
    const app = createApp({
      healthCheck: async () => ({ status: 'up' }),
    });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        service: 'event-ticket-booking-api',
        database: 'up',
      },
    });
    expect(typeof response.body.data.timestamp).toBe('string');
  });

  it('GET /api/health returns 503 when database is down', async () => {
    const app = createApp({
      healthCheck: async () => ({ status: 'down', error: 'connection lost' }),
    });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'degraded',
        database: 'down',
      },
    });
  });

  it('returns 404 consistent error envelope for unknown routes', async () => {
    const app = createApp({
      healthCheck: async () => ({ status: 'up' }),
    });

    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /api/unknown-route',
      },
    });
  });
});

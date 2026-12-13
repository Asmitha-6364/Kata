import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

describe('API Health & Error Handling', () => {
  const app = createApp();

  it('GET /api/health returns 200 with service status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
    expect(typeof response.body.timestamp).toBe('string');
  });

  it('returns 404 JSON payload for unknown routes', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Route not found: GET /api/unknown-route',
    });
  });
});

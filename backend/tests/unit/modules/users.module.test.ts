import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../src/app';
import {
  updateUserProfileSchema,
  userIdParamSchema,
} from '../../../src/modules/users/users.schemas';

describe('Users Module Foundation', () => {
  const app = createApp({
    healthCheck: vi.fn().mockResolvedValue({ status: 'up' }),
  });

  describe('Validation Schemas', () => {
    it('accepts valid UUID param', () => {
      const result = userIdParamSchema.safeParse({
        id: '550e8400-e29b-41d4-a716-446655440000',
      });
      expect(result.success).toBe(true);
    });

    it('rejects non-UUID param', () => {
      const result = userIdParamSchema.safeParse({ id: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });

    it('requires at least one updatable field in updateUserProfileSchema', () => {
      expect(updateUserProfileSchema.safeParse({}).success).toBe(false);
      expect(updateUserProfileSchema.safeParse({ name: 'Updated Name' }).success).toBe(true);
    });
  });

  describe('Routes & Controller Wiring', () => {
    it('GET /api/users/:id returns 400 for invalid UUID', async () => {
      const res = await request(app).get('/api/users/invalid-id');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('GET /api/users/:id returns 501 for valid UUID (foundation stub)', async () => {
      const res = await request(app).get('/api/users/550e8400-e29b-41d4-a716-446655440000');

      expect(res.status).toBe(501);
      expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
    });
  });
});

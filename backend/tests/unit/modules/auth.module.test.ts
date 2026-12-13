import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../src/app';
import { registerSchema, loginSchema } from '../../../src/modules/auth/auth.schemas';

describe('Auth Module Foundation', () => {
  const app = createApp({
    healthCheck: vi.fn().mockResolvedValue({ status: 'up' }),
  });

  describe('Validation Schemas', () => {
    it('validates registration payload', () => {
      const parsed = registerSchema.parse({
        name: 'Alice Craft',
        email: 'ALICE@Example.com',
        password: 'StrongPassword123!',
      });

      expect(parsed.email).toBe('alice@example.com');
      expect(parsed.name).toBe('Alice Craft');
    });

    it('rejects weak password or invalid email on registration', () => {
      const result = registerSchema.safeParse({
        name: 'A',
        email: 'invalid-email',
        password: '123',
      });

      expect(result.success).toBe(false);
    });

    it('validates login payload', () => {
      const result = loginSchema.safeParse({
        email: 'alice@example.com',
        password: 'secret',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('Routes & Controller Wiring', () => {
    it('POST /api/auth/register returns 400 on invalid input', async () => {
      const res = await request(app).post('/api/auth/register').send({ email: 'bad' });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR' },
      });
    });

    it('POST /api/auth/register returns 501 when payload is valid (auth not implemented yet)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Craft',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(501);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'NOT_IMPLEMENTED' },
      });
    });

    it('POST /api/auth/login returns 501 when payload is valid (auth not implemented yet)', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(501);
      expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
    });
  });
});

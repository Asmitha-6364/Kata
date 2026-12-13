import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { parseCorsOrigins } from '../../src/config/cors';
import { createApp } from '../../src/app';
import { bootstrapAdmin } from '../../src/modules/auth/admin-bootstrap';

describe('Production Deployment Compatibility', () => {
  describe('parseCorsOrigins', () => {
    it('normalizes trailing slashes for a single origin', () => {
      expect(parseCorsOrigins('https://stagepass.vercel.app/')).toEqual([
        'https://stagepass.vercel.app',
      ]);
    });

    it('parses comma-separated origins and trims whitespace', () => {
      expect(parseCorsOrigins(' https://stagepass.vercel.app/ , http://localhost:5173/ ')).toEqual([
        'https://stagepass.vercel.app',
        'http://localhost:5173',
      ]);
    });
  });

  describe('Express root and multi-origin CORS handling', () => {
    it('serves API status JSON at GET / and enforces configured CORS origins', async () => {
      const app = createApp({
        corsOrigin: 'https://stagepass.vercel.app/,http://localhost:5173',
        healthCheck: vi.fn().mockResolvedValue({ status: 'up' }),
        prisma: {} as never,
      });

      const rootRes = await request(app).get('/');
      expect(rootRes.status).toBe(200);
      expect(rootRes.body).toEqual({
        success: true,
        data: {
          status: 'ok',
          service: 'event-ticket-booking-api',
          health: '/api/health',
        },
      });

      const allowedCors = await request(app)
        .get('/api/health')
        .set('Origin', 'https://stagepass.vercel.app');
      expect(allowedCors.status).toBe(200);
      expect(allowedCors.headers['access-control-allow-origin']).toBe(
        'https://stagepass.vercel.app',
      );

      const blockedCors = await request(app)
        .get('/api/health')
        .set('Origin', 'https://untrusted.example.com');
      expect(blockedCors.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('bootstrapAdmin', () => {
    it('rejects weak passwords or missing email before touching the database', async () => {
      const fakePrisma = {
        user: {
          upsert: vi.fn(),
        },
      };

      await expect(
        bootstrapAdmin(fakePrisma as never, {
          name: 'Admin User',
          email: 'invalid-email',
          password: 'weak',
        }),
      ).rejects.toThrow();

      expect(fakePrisma.user.upsert).not.toHaveBeenCalled();
    });

    it('hashes the admin password and upserts an ADMIN user without returning passwordHash', async () => {
      const upsert = vi.fn().mockResolvedValue({
        id: 'admin-uuid',
        name: 'StagePass Admin',
        email: 'admin@stagepass.dev',
        passwordHash: 'hashed-secret',
        role: 'ADMIN',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const fakePrisma = { user: { upsert } };
      const admin = await bootstrapAdmin(
        fakePrisma as never,
        {
          name: 'StagePass Admin',
          email: 'ADMIN@StagePass.dev',
          password: 'StrongProdPassword#2026',
        },
        4,
      );

      expect(upsert).toHaveBeenCalledTimes(1);
      const callArgs = upsert.mock.calls[0]?.[0];
      expect(callArgs.where).toEqual({ email: 'admin@stagepass.dev' });
      expect(callArgs.create.role).toBe('ADMIN');
      expect(callArgs.create.passwordHash).not.toBe('StrongProdPassword#2026');
      expect(callArgs.update.role).toBe('ADMIN');
      expect(admin).toEqual({
        id: 'admin-uuid',
        name: 'StagePass Admin',
        email: 'admin@stagepass.dev',
        role: 'ADMIN',
      });
    });
  });
});

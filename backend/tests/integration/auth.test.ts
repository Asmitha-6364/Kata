import { PrismaClient } from '@prisma/client';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { getEnv } from '../../src/config/env';
import { errorHandler } from '../../src/middleware/error.middleware';
import { authenticate, requireAdmin } from '../../src/middleware/auth.middleware';
import { BcryptPasswordHasher } from '../../src/modules/auth/password';
import { JwtTokenService } from '../../src/modules/auth/token';
import { PrismaUsersRepository } from '../../src/modules/users/users.repository';
import { sendSuccess } from '../../src/utils/api-response';
import { createLogger } from '../../src/utils/logger';

describe('Authentication & Authorization Integration (PostgreSQL)', () => {
  const prisma = new PrismaClient();
  const env = getEnv();
  const tokenService = new JwtTokenService(env.jwtSecret, env.jwtExpiresIn);
  const usersRepository = new PrismaUsersRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher(4);

  const app = createApp({
    prisma,
    authRateLimit: { windowMs: 60_000, limit: 100 },
  });

  // Dedicated Express test harness mounting real auth + role middleware to verify ADMIN authorization
  const adminTestApp = express();
  adminTestApp.use(express.json());
  adminTestApp.get(
    '/api/admin/protected',
    authenticate(tokenService, usersRepository),
    requireAdmin,
    (req, res) => {
      sendSuccess(res, { user: req.user });
    },
  );
  adminTestApp.use(errorHandler(createLogger({ level: 'silent' })));

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with bcrypt-hashed password and default USER role', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Craft',
        email: 'Alice@Example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toMatchObject({
        name: 'Alice Craft',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(response.body.data.user).not.toHaveProperty('passwordHash');
      expect(response.body.data.user).not.toHaveProperty('password');
      expect(typeof response.body.data.accessToken).toBe('string');

      const stored = await prisma.user.findUniqueOrThrow({
        where: { email: 'alice@example.com' },
      });
      expect(stored.passwordHash).not.toBe('StrongPassword123!');
      expect(stored.passwordHash.startsWith('$2')).toBe(true);
      expect(stored.role).toBe('USER');
    });

    it('never allows public registration with ADMIN role even if role is supplied', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Privilege Attempt',
        email: 'attacker@example.com',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.user.role).toBe('USER');

      const stored = await prisma.user.findUniqueOrThrow({
        where: { email: 'attacker@example.com' },
      });
      expect(stored.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409 CONFLICT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'StrongPassword123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({
        success: false,
        error: { code: 'CONFLICT' },
      });
    });

    it('rejects invalid email with 400 VALIDATION_ERROR', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'invalid-email',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects weak password with 400 VALIDATION_ERROR', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'weak@example.com',
        password: 'password',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects missing required fields with 400 VALIDATION_ERROR', async () => {
      const response = await request(app).post('/api/auth/register').send({
        email: 'missing@example.com',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials and returns JWT and safe user info', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'StrongPassword123!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toMatchObject({
        name: 'Bob Builder',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(response.body.data.user).not.toHaveProperty('passwordHash');
      expect(typeof response.body.data.accessToken).toBe('string');
    });

    it('returns identical generic 401 error for incorrect password and nonexistent account', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'StrongPassword123!',
      });

      const wrongPasswordRes = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword123!',
      });

      const missingAccountRes = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPassword123!',
      });

      expect(wrongPasswordRes.status).toBe(401);
      expect(missingAccountRes.status).toBe(401);
      expect(wrongPasswordRes.body).toEqual(missingAccountRes.body);
      expect(wrongPasswordRes.body).toEqual({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        },
      });
    });
  });

  describe('Authentication & Role Authorization Middleware', () => {
    it('extracts current user on GET /api/auth/me with valid token', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Current User',
        email: 'me@example.com',
        password: 'StrongPassword123!',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${regRes.body.data.accessToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body).toMatchObject({
        success: true,
        data: {
          user: {
            email: 'me@example.com',
            name: 'Current User',
            role: 'USER',
          },
        },
      });
      expect(meRes.body.data.user).not.toHaveProperty('passwordHash');
    });

    it('rejects missing authentication token with 401', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects invalid token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects expired token with 401', async () => {
      const user = await prisma.user.create({
        data: {
          name: 'Expired User',
          email: 'expired@example.com',
          passwordHash: await passwordHasher.hash('StrongPassword123!'),
          role: 'USER',
        },
      });

      const expiredToken = jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        env.jwtSecret,
        { expiresIn: -60 },
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects USER attempting ADMIN-only route with 403 FORBIDDEN', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'StrongPassword123!',
      });

      const res = await request(adminTestApp)
        .get('/api/admin/protected')
        .set('Authorization', `Bearer ${regRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions to access this resource',
        },
      });
    });

    it('allows ADMIN user to access ADMIN-only route', async () => {
      await prisma.user.create({
        data: {
          name: 'Admin User',
          email: 'admin@example.com',
          passwordHash: await passwordHasher.hash('AdminPassword123!'),
          role: 'ADMIN',
        },
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'AdminPassword123!',
      });

      const res = await request(adminTestApp)
        .get('/api/admin/protected')
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user).toMatchObject({
        email: 'admin@example.com',
        role: 'ADMIN',
      });
    });
  });

  describe('Auth Rate Limiting', () => {
    it('returns 429 RATE_LIMIT_EXCEEDED after exceeding auth endpoint limit', async () => {
      const rateLimitedApp = createApp({
        prisma,
        authRateLimit: { windowMs: 60_000, limit: 2 },
      });

      await request(rateLimitedApp).post('/api/auth/login').send({
        email: 'one@example.com',
        password: 'StrongPassword123!',
      });
      await request(rateLimitedApp).post('/api/auth/login').send({
        email: 'two@example.com',
        password: 'StrongPassword123!',
      });

      const thirdResponse = await request(rateLimitedApp).post('/api/auth/login').send({
        email: 'three@example.com',
        password: 'StrongPassword123!',
      });

      expect(thirdResponse.status).toBe(429);
      expect(thirdResponse.body).toMatchObject({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
        },
      });
    });
  });
});

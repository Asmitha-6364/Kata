import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/app-error';
import { authenticate, authorizeRoles, requireAdmin } from '../../src/middleware/auth.middleware';
import { BcryptPasswordHasher } from '../../src/modules/auth/password';
import { JwtTokenService } from '../../src/modules/auth/token';

describe('Auth Security Utilities & Middleware', () => {
  describe('BcryptPasswordHasher', () => {
    const hasher = new BcryptPasswordHasher(4);

    it('hashes passwords securely and verifies matching plain text', async () => {
      const plain = 'StrongPassword123!';
      const hash = await hasher.hash(plain);

      expect(hash).not.toBe(plain);
      expect(hash.startsWith('$2')).toBe(true);
      await expect(hasher.verify(plain, hash)).resolves.toBe(true);
      await expect(hasher.verify('WrongPassword123!', hash)).resolves.toBe(false);
    });
  });

  describe('JwtTokenService', () => {
    const secret = 'test-jwt-secret-key-with-at-least-32-characters';
    const tokenService = new JwtTokenService(secret, '1h');

    it('signs and verifies valid JWT payloads', () => {
      const token = tokenService.signAccessToken({
        sub: 'user-123',
        email: 'alice@example.com',
        role: 'USER',
      });

      const decoded = tokenService.verifyAccessToken(token);
      expect(decoded).toMatchObject({
        sub: 'user-123',
        email: 'alice@example.com',
        role: 'USER',
      });
    });

    it('throws UnauthorizedError for expired tokens', () => {
      const expiredToken = jwt.sign(
        { sub: 'user-123', email: 'alice@example.com', role: 'USER' },
        secret,
        { expiresIn: -10 },
      );

      expect(() => tokenService.verifyAccessToken(expiredToken)).toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError for invalid or wrong-secret tokens', () => {
      const foreignToken = jwt.sign(
        { sub: 'user-123', email: 'alice@example.com', role: 'USER' },
        'different-secret-key-at-least-32-characters-long',
      );

      expect(() => tokenService.verifyAccessToken(foreignToken)).toThrow(UnauthorizedError);
      expect(() => tokenService.verifyAccessToken('not.a.jwt')).toThrow(UnauthorizedError);
    });
  });

  describe('authenticate & authorizeRoles middleware', () => {
    const tokenService = new JwtTokenService(
      'test-jwt-secret-key-with-at-least-32-characters',
      '1h',
    );

    it('rejects requests without Bearer token', async () => {
      const usersRepo = { findById: vi.fn(), findByEmail: vi.fn(), create: vi.fn() };
      const middleware = authenticate(tokenService, usersRepo);
      const req = { header: vi.fn().mockReturnValue(undefined) } as unknown as Request;
      const next = vi.fn() as unknown as NextFunction;

      await middleware(req, {} as Response, next);

      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('attaches safe current user without passwordHash when token is valid', async () => {
      const token = tokenService.signAccessToken({
        sub: 'user-1',
        email: 'alice@example.com',
        role: 'USER',
      });
      const usersRepo = {
        findById: vi.fn().mockResolvedValue({
          id: 'user-1',
          name: 'Alice',
          email: 'alice@example.com',
          passwordHash: 'secret-bcrypt-hash',
          role: 'USER',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        findByEmail: vi.fn(),
        create: vi.fn(),
      };
      const middleware = authenticate(tokenService, usersRepo);
      const req = { header: vi.fn().mockReturnValue(`Bearer ${token}`) } as unknown as Request;
      const next = vi.fn() as unknown as NextFunction;

      await middleware(req, {} as Response, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toMatchObject({
        id: 'user-1',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(req.user).not.toHaveProperty('passwordHash');
    });

    it('forbids USER from ADMIN-only routes and allows ADMIN', () => {
      const res = {} as Response;
      const nextUser = vi.fn();
      const userReq = { user: { id: '1', role: 'USER' } } as unknown as Request;

      requireAdmin(userReq, res, nextUser as unknown as NextFunction);
      expect(nextUser).toHaveBeenCalledWith(expect.any(ForbiddenError));

      const nextAdmin = vi.fn();
      const adminReq = { user: { id: '2', role: 'ADMIN' } } as unknown as Request;

      authorizeRoles('ADMIN')(adminReq, res, nextAdmin as unknown as NextFunction);
      expect(nextAdmin).toHaveBeenCalledWith();
    });
  });
});

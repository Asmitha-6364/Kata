import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z, ZodError } from 'zod';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  NotImplementedError,
} from '../../src/errors/app-error';
import { errorHandler } from '../../src/middleware/error.middleware';
import { validateRequest } from '../../src/middleware/validate.middleware';
import { sendError, sendSuccess } from '../../src/utils/api-response';
import { createLogger } from '../../src/utils/logger';

function createMockResponse() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

describe('Backend Foundation Utilities & Middleware', () => {
  describe('Structured Logger', () => {
    it('outputs structured JSON log entries with timestamp, level, and message', () => {
      const sink = vi.fn();
      const logger = createLogger({ level: 'info', sink });

      logger.info('Server started', { port: 4000 });

      expect(sink).toHaveBeenCalledTimes(1);
      const parsed = JSON.parse(sink.mock.calls[0]?.[0] as string);
      expect(parsed).toMatchObject({
        level: 'info',
        message: 'Server started',
        port: 4000,
      });
      expect(typeof parsed.timestamp).toBe('string');
    });

    it('suppresses logs below configured level', () => {
      const sink = vi.fn();
      const logger = createLogger({ level: 'error', sink });

      logger.info('Ignored info message');
      logger.warn('Ignored warn message');
      logger.error('Important error');

      expect(sink).toHaveBeenCalledTimes(1);
    });
  });

  describe('API Response Helpers', () => {
    it('formats consistent success response payloads', () => {
      const res = createMockResponse();

      sendSuccess(res, { id: '123' }, { statusCode: 201, meta: { total: 1 } });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: { id: '123' },
        meta: { total: 1 },
      });
    });

    it('formats consistent error response payloads', () => {
      const res = createMockResponse();

      sendError(res, {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Invalid payload',
        details: [{ path: 'email', message: 'Invalid email' }],
      });

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid payload',
          details: [{ path: 'email', message: 'Invalid email' }],
        },
      });
    });
  });

  describe('Zod Validation Middleware', () => {
    it('passes parsed data forward when request matches schema', () => {
      const middleware = validateRequest({
        body: z.object({ name: z.string().trim().min(2) }),
      });
      const req = { body: { name: '  Alice  ' }, params: {}, query: {} } as Request;
      const res = createMockResponse();
      const next = vi.fn() as unknown as NextFunction;

      middleware(req, res, next);

      expect(req.body).toEqual({ name: 'Alice' });
      expect(next).toHaveBeenCalledWith();
    });

    it('forwards BadRequestError with validation details when request fails schema', () => {
      const middleware = validateRequest({
        body: z.object({ email: z.string().email() }),
      });
      const req = { body: { email: 'not-an-email' }, params: {}, query: {} } as Request;
      const res = createMockResponse();
      const next = vi.fn();

      middleware(req, res, next as unknown as NextFunction);

      const err = next.mock.calls[0]?.[0];
      expect(err).toBeInstanceOf(BadRequestError);
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.details).toEqual([expect.objectContaining({ path: 'body.email' })]);
    });
  });

  describe('Centralized Error Handler', () => {
    const req = { method: 'POST', originalUrl: '/api/events' } as Request;
    const next = vi.fn() as unknown as NextFunction;
    const logger = createLogger({ level: 'silent', sink: vi.fn() });
    const handler = errorHandler(logger);

    it('handles custom AppError subclasses with their status and code', () => {
      const res = createMockResponse();

      handler(new ConflictError('Email already exists'), req, res, next);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'Email already exists',
        },
      });
    });

    it('maps NotFoundError and NotImplementedError accurately', () => {
      const res404 = createMockResponse();
      handler(new NotFoundError('Event not found'), req, res404, next);
      expect(res404.status).toHaveBeenCalledWith(404);

      const res501 = createMockResponse();
      handler(new NotImplementedError('Booking endpoint pending'), req, res501, next);
      expect(res501.status).toHaveBeenCalledWith(501);
    });

    it('maps raw ZodError to 400 VALIDATION_ERROR', () => {
      const res = createMockResponse();
      const result = z.object({ count: z.number() }).safeParse({ count: 'bad' });
      const zodErr = result.success ? new ZodError([]) : result.error;

      handler(zodErr, req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: expect.objectContaining({
          code: 'VALIDATION_ERROR',
        }),
      });
    });

    it('maps Prisma P2002 unique constraint error to 409 CONFLICT', () => {
      const res = createMockResponse();
      const prismaErr = Object.assign(new Error('Unique constraint failed'), {
        name: 'PrismaClientKnownRequestError',
        code: 'P2002',
        meta: { target: ['email'] },
      });

      handler(prismaErr, req, res, next);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'Resource already exists',
          details: { target: ['email'] },
        },
      });
    });
  });
});

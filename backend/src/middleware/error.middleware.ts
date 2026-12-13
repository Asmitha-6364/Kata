import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, NotFoundError } from '../errors/app-error';
import { sendError } from '../utils/api-response';
import { Logger } from '../utils/logger';

interface PrismaErrorLike extends Error {
  code?: string;
  meta?: Record<string, unknown>;
}

function isPrismaKnownError(err: Error): err is PrismaErrorLike {
  return (
    err.name === 'PrismaClientKnownRequestError' &&
    typeof (err as PrismaErrorLike).code === 'string'
  );
}

function mapPrismaError(err: PrismaErrorLike): {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
} {
  switch (err.code) {
    case 'P2002':
      return {
        statusCode: 409,
        code: 'CONFLICT',
        message: 'Resource already exists',
        details: err.meta,
      };
    case 'P2025':
      return {
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Requested record was not found',
      };
    case 'P2003':
      return {
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'Invalid relational reference',
      };
    default:
      return {
        statusCode: 500,
        code: 'DATABASE_ERROR',
        message: 'Database operation failed',
      };
  }
}

/**
 * Handles unmatched routes by forwarding a 404 NotFoundError to the error middleware.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error-handling middleware translating errors into consistent API envelopes.
 */
export function errorHandler(logger: Logger) {
  return (err: Error, req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        logger.error(err.message, { code: err.code, path: req.originalUrl, method: req.method });
      }
      sendError(res, {
        statusCode: err.statusCode,
        code: err.code,
        message: err.message,
        details: err.details,
      });
      return;
    }

    if (err instanceof ZodError) {
      const details = err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      sendError(res, {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details,
      });
      return;
    }

    if (isPrismaKnownError(err)) {
      const mapped = mapPrismaError(err);
      if (mapped.statusCode >= 500) {
        logger.error(err.message, { prismaCode: err.code, path: req.originalUrl });
      }
      sendError(res, mapped);
      return;
    }

    logger.error('Unhandled error', {
      message: err.message,
      stack: err.stack,
      path: req.originalUrl,
      method: req.method,
    });

    const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
    sendError(res, {
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message,
    });
  };
}

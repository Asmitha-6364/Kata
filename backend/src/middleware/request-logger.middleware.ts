import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { Logger } from '../utils/logger';

/**
 * Attaches a request ID and logs structured HTTP request completion metrics.
 */
export function requestLogger(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startedAt = Date.now();
    const requestId = req.header('x-request-id') ?? randomUUID();
    res.setHeader('x-request-id', requestId);

    res.on('finish', () => {
      logger.info('HTTP request completed', {
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });

    next();
  };
}

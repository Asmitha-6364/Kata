import { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { sendError } from '../utils/api-response';

export interface AuthRateLimitOptions {
  windowMs?: number;
  limit?: number;
}

/**
 * Configures rate limiting for authentication endpoints to mitigate brute-force attacks.
 */
export function createAuthRateLimiter(options: AuthRateLimitOptions = {}): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    limit: options.limit ?? 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(res, {
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again later.',
      });
    },
  });
}

import { CorsOptions } from 'cors';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

/**
 * Parses comma-separated CORS origins and normalizes trailing slashes.
 */
export function parseCorsOrigins(rawOrigin: string): string[] {
  const origins = rawOrigin
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new Error('At least one valid CORS origin must be configured');
  }

  return Array.from(new Set(origins));
}

/**
 * Builds Express CORS options restricting browser requests to the configured origins.
 */
export function createCorsOptions(rawOrigin: string): CorsOptions {
  const allowedOrigins = new Set(parseCorsOrigins(rawOrigin));

  return {
    origin(requestOrigin, callback) {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      const normalizedRequestOrigin = normalizeOrigin(requestOrigin);
      callback(null, allowedOrigins.has(normalizedRequestOrigin));
    },
    credentials: true,
  };
}

import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env';

describe('parseEnv', () => {
  const validEnv = {
    NODE_ENV: 'development',
    PORT: '4000',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/events_db',
    JWT_SECRET: 'a-very-secure-secret-key-of-at-least-32-chars',
    JWT_EXPIRES_IN: '1d',
    CORS_ORIGIN: 'http://localhost:5173',
  };

  it('parses valid environment variables and coerces PORT to a number', () => {
    const config = parseEnv(validEnv);

    expect(config).toEqual({
      nodeEnv: 'development',
      port: 4000,
      logLevel: 'info',
      databaseUrl: 'postgresql://user:pass@localhost:5432/events_db',
      jwtSecret: 'a-very-secure-secret-key-of-at-least-32-chars',
      jwtExpiresIn: '1d',
      corsOrigin: 'http://localhost:5173',
    });
  });

  it('applies defaults for optional variables', () => {
    const config = parseEnv({
      DATABASE_URL: validEnv.DATABASE_URL,
      JWT_SECRET: validEnv.JWT_SECRET,
    });

    expect(config.nodeEnv).toBe('development');
    expect(config.port).toBe(4000);
    expect(config.jwtExpiresIn).toBe('1d');
    expect(config.corsOrigin).toBe('http://localhost:5173');
  });

  it('throws a descriptive error when required variables are missing', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(/Invalid environment configuration/);
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
  });
});

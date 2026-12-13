import { PrismaClient } from '@prisma/client';
import { RequestHandler } from 'express';
import { getEnv } from './config/env';
import { checkDatabaseHealth, getPrismaClient } from './db/prisma';
import { authenticate } from './middleware/auth.middleware';
import { AuthRateLimitOptions, createAuthRateLimiter } from './middleware/rate-limit.middleware';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { BcryptPasswordHasher } from './modules/auth/password';
import { JwtTokenService } from './modules/auth/token';
import { BookingsController } from './modules/bookings/bookings.controller';
import { PrismaBookingsRepository } from './modules/bookings/bookings.repository';
import { BookingsService } from './modules/bookings/bookings.service';
import { EventsController } from './modules/events/events.controller';
import { PrismaEventsRepository } from './modules/events/events.repository';
import { EventsService } from './modules/events/events.service';
import { DatabaseHealthCheck, HealthController } from './modules/health/health.controller';
import { UsersController } from './modules/users/users.controller';
import { PrismaUsersRepository } from './modules/users/users.repository';
import { UsersService } from './modules/users/users.service';

export interface AppContainer {
  healthController: HealthController;
  authController: AuthController;
  usersController: UsersController;
  eventsController: EventsController;
  bookingsController: BookingsController;
  authenticateMiddleware: RequestHandler;
  authRateLimiter: RequestHandler;
}

export interface CreateContainerOptions {
  prisma?: PrismaClient;
  healthCheck?: DatabaseHealthCheck;
  authRateLimit?: AuthRateLimitOptions;
}

/**
 * Composition root for wiring repositories, services, middleware, and controllers via DI.
 */
export function createContainer(options: CreateContainerOptions = {}): AppContainer {
  const env = getEnv();
  const prisma = options.prisma ?? getPrismaClient();
  const healthCheck = options.healthCheck ?? (() => checkDatabaseHealth(prisma));

  const usersRepository = new PrismaUsersRepository(prisma);
  const eventsRepository = new PrismaEventsRepository(prisma);
  const bookingsRepository = new PrismaBookingsRepository(prisma);

  const passwordHasher = new BcryptPasswordHasher(env.nodeEnv === 'test' ? 4 : 12);
  const tokenService = new JwtTokenService(env.jwtSecret, env.jwtExpiresIn);

  const authService = new AuthService(usersRepository, passwordHasher, tokenService);
  const usersService = new UsersService(usersRepository);
  const eventsService = new EventsService(eventsRepository);
  const bookingsService = new BookingsService(bookingsRepository);

  return {
    healthController: new HealthController(healthCheck),
    authController: new AuthController(authService),
    usersController: new UsersController(usersService),
    eventsController: new EventsController(eventsService),
    bookingsController: new BookingsController(bookingsService),
    authenticateMiddleware: authenticate(tokenService, usersRepository),
    authRateLimiter: createAuthRateLimiter(
      options.authRateLimit ?? { limit: env.nodeEnv === 'test' ? 200 : 20 },
    ),
  };
}

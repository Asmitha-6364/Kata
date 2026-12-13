import { PrismaClient } from '@prisma/client';
import { checkDatabaseHealth, getPrismaClient } from './db/prisma';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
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
}

export interface CreateContainerOptions {
  prisma?: PrismaClient;
  healthCheck?: DatabaseHealthCheck;
}

/**
 * Composition root for wiring repositories, services, and controllers via dependency injection.
 */
export function createContainer(options: CreateContainerOptions = {}): AppContainer {
  const prisma = options.prisma ?? getPrismaClient();
  const healthCheck = options.healthCheck ?? (() => checkDatabaseHealth(prisma));

  const usersRepository = new PrismaUsersRepository(prisma);
  const eventsRepository = new PrismaEventsRepository(prisma);
  const bookingsRepository = new PrismaBookingsRepository(prisma);

  const authService = new AuthService();
  const usersService = new UsersService(usersRepository);
  const eventsService = new EventsService(eventsRepository);
  const bookingsService = new BookingsService(bookingsRepository);

  return {
    healthController: new HealthController(healthCheck),
    authController: new AuthController(authService),
    usersController: new UsersController(usersService),
    eventsController: new EventsController(eventsService),
    bookingsController: new BookingsController(bookingsService),
  };
}

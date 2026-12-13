import { HealthController } from './controllers/health.controller';

export interface AppContainer {
  healthController: HealthController;
}

/**
 * Composition root for wiring repositories, services, and controllers via dependency injection.
 */
export function createContainer(): AppContainer {
  const healthController = new HealthController();

  return {
    healthController,
  };
}

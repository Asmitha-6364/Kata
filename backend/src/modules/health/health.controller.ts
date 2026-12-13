import { Request, Response } from 'express';
import { DatabaseHealthResult } from '../../db/prisma';
import { sendSuccess } from '../../utils/api-response';
import { asyncHandler } from '../../utils/async-handler';

export type DatabaseHealthCheck = () => Promise<DatabaseHealthResult>;

/**
 * Handles health-check HTTP requests for readiness and uptime monitoring.
 */
export class HealthController {
  constructor(private readonly checkDatabase: DatabaseHealthCheck) {}

  getStatus = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const db = await this.checkDatabase();
    const isHealthy = db.status === 'up';

    sendSuccess(
      res,
      {
        status: isHealthy ? 'ok' : 'degraded',
        service: 'event-ticket-booking-api',
        database: db.status,
        timestamp: new Date().toISOString(),
      },
      { statusCode: isHealthy ? 200 : 503 },
    );
  });
}

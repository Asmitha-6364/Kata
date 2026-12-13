import { Request, Response } from 'express';

/**
 * Handles health-check HTTP requests for readiness and uptime monitoring.
 */
export class HealthController {
  getStatus = (_req: Request, res: Response): void => {
    res.status(200).json({
      status: 'ok',
      service: 'event-ticket-booking-api',
      timestamp: new Date().toISOString(),
    });
  };
}

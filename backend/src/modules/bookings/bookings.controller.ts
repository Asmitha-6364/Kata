import { Request, Response } from 'express';
import { UnauthorizedError } from '../../errors/app-error';
import { sendSuccess } from '../../utils/api-response';
import { asyncHandler } from '../../utils/async-handler';
import { ListBookingsQuery } from './bookings.schemas';
import { BookingsService } from './bookings.service';

function requireUserId(req: Request): string {
  if (!req.user?.id) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.id;
}

export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  bookForEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingsService.bookTickets(
      requireUserId(req),
      req.params.id ?? '',
      req.body.tickets,
    );
    sendSuccess(res, booking, { statusCode: 201 });
  });

  listMyBookings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.bookingsService.getUserBookings(
      requireUserId(req),
      req.query as unknown as ListBookingsQuery,
    );
    sendSuccess(res, result.bookings, { meta: result.meta });
  });

  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingsService.getBookingById(
      requireUserId(req),
      req.params.id ?? '',
    );
    sendSuccess(res, booking);
  });

  cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const cancelled = await this.bookingsService.cancelBooking(
      requireUserId(req),
      req.params.id ?? '',
    );
    sendSuccess(res, cancelled);
  });
}

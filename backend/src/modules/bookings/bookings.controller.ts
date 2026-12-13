import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { ListBookingsQuery } from './bookings.schemas';
import { BookingsService } from './bookings.service';

export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  list = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.bookingsService.listBookings(req.query as unknown as ListBookingsQuery);
  });

  getById = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.bookingsService.getBookingById(req.params.id ?? '');
  });

  create = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.bookingsService.createBooking(req.body);
  });

  cancel = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.bookingsService.cancelBooking(req.params.id ?? '');
  });
}

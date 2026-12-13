import { NotImplementedError } from '../../errors/app-error';
import { BookingsRepository } from './bookings.repository';
import { CreateBookingInput, ListBookingsQuery } from './bookings.schemas';

/**
 * Bookings domain service contract.
 */
export class BookingsService {
  constructor(private readonly bookingsRepository: BookingsRepository) {}

  async listBookings(_query: ListBookingsQuery): Promise<never> {
    void this.bookingsRepository;
    throw new NotImplementedError('Booking listing is not implemented yet');
  }

  async getBookingById(_id: string): Promise<never> {
    throw new NotImplementedError('Booking lookup is not implemented yet');
  }

  async createBooking(_input: CreateBookingInput): Promise<never> {
    throw new NotImplementedError('Ticket booking is not implemented yet');
  }

  async cancelBooking(_id: string): Promise<never> {
    throw new NotImplementedError('Booking cancellation is not implemented yet');
  }
}

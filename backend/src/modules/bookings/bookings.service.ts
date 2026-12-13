import { BookingStatus } from '@prisma/client';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../errors/app-error';
import { buildPaginationMeta, PaginationMeta } from '../../utils/api-response';
import { EventDto, toEventDto } from '../events/events.service';
import { BookingsRepository, BookingWithEvent } from './bookings.repository';
import { ListBookingsQuery } from './bookings.schemas';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
  event: EventDto;
}

export interface PaginatedBookingsResponse {
  bookings: BookingDto[];
  meta: PaginationMeta;
}

export function toBookingDto(booking: BookingWithEvent): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice.toFixed(2)),
    bookedAt: booking.bookedAt,
    status: booking.status,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    event: toEventDto(booking.event),
  };
}

/**
 * Orchestrates ticket booking, user booking history, and cancellation workflows.
 */
export class BookingsService {
  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
    if (!Number.isInteger(tickets) || tickets <= 0) {
      throw new BadRequestError('Tickets must be a positive whole number');
    }

    const booking = await this.bookingsRepository.bookTicketsTransaction({
      userId,
      eventId,
      tickets,
      now: this.nowProvider(),
    });

    return toBookingDto(booking);
  }

  async getUserBookings(
    userId: string,
    query: ListBookingsQuery,
  ): Promise<PaginatedBookingsResponse> {
    const { items, total } = await this.bookingsRepository.findByUserIdWithEvent(userId, {
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    return {
      bookings: items.map(toBookingDto),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async getBookingById(userId: string, bookingId: string): Promise<BookingDto> {
    const booking = await this.bookingsRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You are not authorized to view this booking');
    }

    return toBookingDto(booking);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
    const cancelled = await this.bookingsRepository.cancelBookingTransaction({
      userId,
      bookingId,
      now: this.nowProvider(),
    });

    return toBookingDto(cancelled);
  }
}

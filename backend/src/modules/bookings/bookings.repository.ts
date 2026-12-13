import { Booking, BookingStatus, Event, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/app-error';

export type BookingWithEvent = Booking & { event: Event };

export interface BookTicketsTransactionParams {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}

export interface CancelBookingTransactionParams {
  userId: string;
  bookingId: string;
  now: Date;
}

export interface PaginatedBookingsRecord {
  items: BookingWithEvent[];
  total: number;
}

export interface BookingsRepository {
  findById(id: string): Promise<BookingWithEvent | null>;
  findByUserIdWithEvent(
    userId: string,
    options?: { status?: BookingStatus; page?: number; limit?: number },
  ): Promise<PaginatedBookingsRecord>;
  bookTicketsTransaction(params: BookTicketsTransactionParams): Promise<BookingWithEvent>;
  cancelBookingTransaction(params: CancelBookingTransactionParams): Promise<BookingWithEvent>;
}

/**
 * Prisma-backed repository enforcing transactional seat locking and atomic cancellation.
 */
export class PrismaBookingsRepository implements BookingsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(id: string): Promise<BookingWithEvent | null> {
    return this.prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });
  }

  async findByUserIdWithEvent(
    userId: string,
    options: { status?: BookingStatus; page?: number; limit?: number } = {},
  ): Promise<PaginatedBookingsRecord> {
    const page = options.page ?? 1;
    const limit = options.limit ?? 20;
    const where = {
      userId,
      ...(options.status ? { status: options.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { items, total };
  }

  bookTicketsTransaction(params: BookTicketsTransactionParams): Promise<BookingWithEvent> {
    const { userId, eventId, tickets, now } = params;

    return this.prisma.$transaction(async (tx) => {
      // Atomic conditional update acquires row lock and prevents negative availableSeats under concurrency.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          archivedAt: null,
          dateTime: { gt: now },
          availableSeats: { gte: tickets },
        },
        data: {
          availableSeats: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event || event.archivedAt !== null) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime.getTime() <= now.getTime()) {
          throw new BadRequestError('Cannot book tickets for an event that has already started');
        }
        throw new ConflictError('Insufficient seats available for this event');
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const totalPrice = event.ticketPrice.mul(tickets);

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          bookedAt: now,
          status: 'CONFIRMED',
        },
        include: { event: true },
      });
    });
  }

  cancelBookingTransaction(params: CancelBookingTransactionParams): Promise<BookingWithEvent> {
    const { userId, bookingId, now } = params;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!existing) {
        throw new NotFoundError('Booking not found');
      }

      if (existing.userId !== userId) {
        throw new ForbiddenError('You are not authorized to cancel this booking');
      }

      if (existing.event.dateTime.getTime() <= now.getTime()) {
        throw new BadRequestError('Cannot cancel booking after the event has started');
      }

      if (existing.status !== 'CONFIRMED') {
        throw new ConflictError('Booking has already been cancelled');
      }

      // Atomic status transition ensures concurrent cancel requests cannot restore seats twice.
      const cancelled = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: 'CONFIRMED',
        },
        data: {
          status: 'CANCELLED',
        },
      });

      if (cancelled.count === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: existing.eventId },
        data: {
          availableSeats: { increment: existing.tickets },
        },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}

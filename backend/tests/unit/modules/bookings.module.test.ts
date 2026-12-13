import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../../src/errors/app-error';
import {
  bookTicketsSchema,
  bookingIdParamSchema,
  listBookingsQuerySchema,
} from '../../../src/modules/bookings/bookings.schemas';
import { BookingsService } from '../../../src/modules/bookings/bookings.service';

describe('Bookings Module Unit Tests', () => {
  describe('Validation Schemas', () => {
    it('validates positive whole integer ticket counts', () => {
      expect(bookTicketsSchema.parse({ tickets: 1 })).toEqual({ tickets: 1 });
      expect(bookTicketsSchema.parse({ tickets: 5 })).toEqual({ tickets: 5 });
    });

    it('rejects zero, negative, decimal, and non-numeric ticket counts', () => {
      expect(bookTicketsSchema.safeParse({ tickets: 0 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: -3 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: 1.5 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: true }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: '2' }).success).toBe(false);
    });

    it('validates bookingIdParamSchema and listBookingsQuerySchema', () => {
      expect(
        bookingIdParamSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' }).success,
      ).toBe(true);
      expect(listBookingsQuerySchema.parse({ status: 'CANCELLED' })).toMatchObject({
        status: 'CANCELLED',
        page: 1,
        limit: 20,
      });
    });
  });

  describe('BookingsService Business Rules', () => {
    const fixedNow = new Date('2026-12-13T12:00:00.000Z');
    const makeRepo = () => ({
      bookTicketsTransaction: vi.fn(),
      cancelBookingTransaction: vi.fn(),
      findByUserIdWithEvent: vi.fn(),
      findById: vi.fn(),
    });

    it('rejects non-positive or non-integer tickets in service guard', async () => {
      const service = new BookingsService(makeRepo(), () => fixedNow);

      await expect(service.bookTickets('user-1', 'evt-1', 0)).rejects.toBeInstanceOf(
        BadRequestError,
      );
      await expect(service.bookTickets('user-1', 'evt-1', 1.5)).rejects.toBeInstanceOf(
        BadRequestError,
      );
    });

    it('maps repository booking errors cleanly and returns formatted DTO on success', async () => {
      const repo = makeRepo();
      const eventDate = new Date('2027-06-01T18:00:00.000Z');
      repo.bookTicketsTransaction.mockResolvedValue({
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: new Prisma.Decimal('99.50'),
        bookedAt: fixedNow,
        status: 'CONFIRMED',
        createdAt: fixedNow,
        updatedAt: fixedNow,
        event: {
          id: 'evt-1',
          eventCode: 'EVT-1',
          name: 'Craft Conf',
          description: 'Desc',
          venue: 'Main Hall',
          category: 'Tech',
          dateTime: eventDate,
          ticketPrice: new Prisma.Decimal('49.75'),
          totalSeats: 100,
          availableSeats: 98,
          archivedAt: null,
          createdAt: fixedNow,
          updatedAt: fixedNow,
        },
      });

      const service = new BookingsService(repo, () => fixedNow);
      const booking = await service.bookTickets('user-1', 'evt-1', 2);

      expect(booking.totalPrice).toBe(99.5);
      expect(booking.tickets).toBe(2);
      expect(booking.status).toBe('CONFIRMED');
      expect(booking.event.availableSeats).toBe(98);
    });

    it('propagates ForbiddenError, NotFoundError, and ConflictError on cancellation', async () => {
      const repo = makeRepo();
      repo.cancelBookingTransaction
        .mockRejectedValueOnce(new NotFoundError('Booking not found'))
        .mockRejectedValueOnce(new ForbiddenError('Forbidden'))
        .mockRejectedValueOnce(new ConflictError('Already cancelled'));

      const service = new BookingsService(repo, () => fixedNow);

      await expect(service.cancelBooking('u1', 'b1')).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.cancelBooking('u2', 'b1')).rejects.toBeInstanceOf(ForbiddenError);
      await expect(service.cancelBooking('u1', 'b1')).rejects.toBeInstanceOf(ConflictError);
    });
  });
});

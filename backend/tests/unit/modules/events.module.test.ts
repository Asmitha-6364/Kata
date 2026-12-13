import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, NotFoundError } from '../../../src/errors/app-error';
import {
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../../../src/modules/events/events.schemas';
import { EventsService } from '../../../src/modules/events/events.service';

describe('Events Module Unit Tests', () => {
  describe('Validation Schemas', () => {
    it('validates createEventSchema with UTC ISO dateTime and defaults/constraints', () => {
      const parsed = createEventSchema.parse({
        eventCode: 'evt-101',
        name: 'Clean Code Live',
        description: 'Engineering workshop',
        venue: 'Main Auditorium',
        category: 'Workshop',
        dateTime: '2027-05-01T14:00:00.000Z',
        ticketPrice: 49.99,
        totalSeats: 150,
      });

      expect(parsed.eventCode).toBe('EVT-101');
      expect(parsed.totalSeats).toBe(150);
      expect(parsed.dateTime).toBeInstanceOf(Date);
    });

    it('rejects negative ticketPrice, zero seats, or availableSeats exceeding totalSeats', () => {
      expect(
        createEventSchema.safeParse({
          eventCode: 'EVT-102',
          name: 'Bad Event',
          description: 'Invalid numbers',
          venue: 'Hall A',
          category: 'Tech',
          dateTime: '2027-05-01T14:00:00.000Z',
          ticketPrice: -10,
          totalSeats: 0,
        }).success,
      ).toBe(false);

      expect(
        createEventSchema.safeParse({
          eventCode: 'EVT-103',
          name: 'Overbooked Init',
          description: 'Invalid available seats',
          venue: 'Hall A',
          category: 'Tech',
          dateTime: '2027-05-01T14:00:00.000Z',
          ticketPrice: 25,
          totalSeats: 50,
          availableSeats: 60,
        }).success,
      ).toBe(false);
    });

    it('parses pagination query defaults and search filter constraints', () => {
      expect(listEventsQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });

      expect(searchEventsQuerySchema.safeParse({ minPrice: 100, maxPrice: 50 }).success).toBe(
        false,
      );

      expect(
        searchEventsQuerySchema.safeParse({
          startDate: '2027-06-10T00:00:00.000Z',
          endDate: '2027-06-01T00:00:00.000Z',
        }).success,
      ).toBe(false);
    });

    it('requires at least one field in updateEventSchema', () => {
      expect(updateEventSchema.safeParse({}).success).toBe(false);
      expect(updateEventSchema.safeParse({ venue: 'New Venue' }).success).toBe(true);
    });
  });

  describe('EventsService Business Rules', () => {
    const fixedNow = new Date('2026-12-13T12:00:00.000Z');
    const makeRepo = () => ({
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteById: vi.fn(),
      archiveById: vi.fn(),
      addSeats: vi.fn(),
      countBookingsByEventId: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
    });

    it('rejects creating an event scheduled in the past', async () => {
      const repo = makeRepo();
      const service = new EventsService(repo, () => fixedNow);

      await expect(
        service.createEvent({
          eventCode: 'EVT-PAST',
          name: 'Past Event',
          description: 'Already passed',
          venue: 'Hall',
          category: 'Music',
          dateTime: new Date('2026-12-13T11:59:59.000Z'),
          ticketPrice: 20,
          totalSeats: 10,
        }),
      ).rejects.toBeInstanceOf(BadRequestError);
    });

    it('rejects duplicate eventCode on create', async () => {
      const repo = makeRepo();
      repo.findByEventCode.mockResolvedValue({ id: 'existing-id' });
      const service = new EventsService(repo, () => fixedNow);

      await expect(
        service.createEvent({
          eventCode: 'EVT-DUP',
          name: 'Duplicate Event',
          description: 'Duplicate code',
          venue: 'Hall',
          category: 'Music',
          dateTime: new Date('2027-01-01T12:00:00.000Z'),
          ticketPrice: 20,
          totalSeats: 10,
        }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it('prevents reducing totalSeats below already booked seats on update', async () => {
      const repo = makeRepo();
      repo.findById.mockResolvedValue({
        id: 'evt-1',
        eventCode: 'EVT-1',
        name: 'Conf',
        description: 'Desc',
        venue: 'Hall',
        category: 'Tech',
        dateTime: new Date('2027-02-01T12:00:00.000Z'),
        ticketPrice: new Prisma.Decimal('50.00'),
        totalSeats: 100,
        availableSeats: 70, // 30 seats already booked
        archivedAt: null,
        createdAt: fixedNow,
        updatedAt: fixedNow,
      });
      const service = new EventsService(repo, () => fixedNow);

      await expect(service.updateEvent('evt-1', { totalSeats: 25 })).rejects.toBeInstanceOf(
        BadRequestError,
      );
    });

    it('archives event instead of deleting when booking history exists', async () => {
      const repo = makeRepo();
      const existing = {
        id: 'evt-1',
        eventCode: 'EVT-1',
        name: 'Conf',
        description: 'Desc',
        venue: 'Hall',
        category: 'Tech',
        dateTime: new Date('2027-02-01T12:00:00.000Z'),
        ticketPrice: new Prisma.Decimal('50.00'),
        totalSeats: 100,
        availableSeats: 95,
        archivedAt: null,
        createdAt: fixedNow,
        updatedAt: fixedNow,
      };
      repo.findById.mockResolvedValue(existing);
      repo.countBookingsByEventId.mockResolvedValue(2);
      repo.archiveById.mockResolvedValue({ ...existing, archivedAt: fixedNow });

      const service = new EventsService(repo, () => fixedNow);
      const result = await service.deleteEvent('evt-1');

      expect(repo.deleteById).not.toHaveBeenCalled();
      expect(repo.archiveById).toHaveBeenCalledWith('evt-1', fixedNow);
      expect(result.action).toBe('archived');
    });

    it('throws NotFoundError when deleting non-existent event', async () => {
      const repo = makeRepo();
      repo.findById.mockResolvedValue(null);
      const service = new EventsService(repo, () => fixedNow);

      await expect(service.deleteEvent('missing-id')).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});

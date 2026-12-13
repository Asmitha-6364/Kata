import { Event, Prisma, PrismaClient } from '@prisma/client';
import { SearchEventsQuery } from './events.schemas';

export interface CreateEventRecord {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
}

export interface UpdateEventRecord {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  totalSeats?: number;
  availableSeats?: number;
}

export interface PaginatedEventsRecord {
  items: Event[];
  total: number;
}

export interface EventsRepository {
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  create(data: CreateEventRecord): Promise<Event>;
  update(id: string, data: UpdateEventRecord): Promise<Event>;
  deleteById(id: string): Promise<Event>;
  archiveById(id: string, archivedAt: Date): Promise<Event>;
  addSeats(id: string, seats: number): Promise<Event | null>;
  countBookingsByEventId(eventId: string): Promise<number>;
  findUpcoming(now: Date, page: number, limit: number): Promise<PaginatedEventsRecord>;
  search(filters: SearchEventsQuery, now: Date): Promise<PaginatedEventsRecord>;
}

/**
 * Prisma-backed repository for Event persistence operations.
 */
export class PrismaEventsRepository implements EventsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(id: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  create(data: CreateEventRecord): Promise<Event> {
    return this.prisma.event.create({
      data: {
        ...data,
        ticketPrice: new Prisma.Decimal(data.ticketPrice.toFixed(2)),
      },
    });
  }

  update(id: string, data: UpdateEventRecord): Promise<Event> {
    const { ticketPrice, ...rest } = data;
    return this.prisma.event.update({
      where: { id },
      data: {
        ...rest,
        ...(ticketPrice !== undefined
          ? { ticketPrice: new Prisma.Decimal(ticketPrice.toFixed(2)) }
          : {}),
      },
    });
  }

  deleteById(id: string): Promise<Event> {
    return this.prisma.event.delete({ where: { id } });
  }

  archiveById(id: string, archivedAt: Date): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data: { archivedAt },
    });
  }

  addSeats(id: string, seats: number): Promise<Event | null> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: { id, archivedAt: null },
        data: {
          totalSeats: { increment: seats },
          availableSeats: { increment: seats },
        },
      });

      if (updated.count === 0) {
        return null;
      }

      return tx.event.findUniqueOrThrow({ where: { id } });
    });
  }

  countBookingsByEventId(eventId: string): Promise<number> {
    return this.prisma.booking.count({ where: { eventId } });
  }

  async findUpcoming(now: Date, page: number, limit: number): Promise<PaginatedEventsRecord> {
    const where: Prisma.EventWhereInput = {
      archivedAt: null,
      dateTime: { gt: now },
    };

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { dateTime: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total };
  }

  async search(filters: SearchEventsQuery, now: Date): Promise<PaginatedEventsRecord> {
    const lowerDateBound = filters.startDate && filters.startDate > now ? filters.startDate : now;

    const where: Prisma.EventWhereInput = {
      archivedAt: null,
      dateTime: {
        ...(filters.startDate ? { gte: lowerDateBound } : { gt: now }),
        ...(filters.endDate ? { lte: filters.endDate } : {}),
      },
      ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' } } : {}),
      ...(filters.venue ? { venue: { contains: filters.venue, mode: 'insensitive' } } : {}),
      ...(filters.category ? { category: { equals: filters.category, mode: 'insensitive' } } : {}),
      ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
        ? {
            ticketPrice: {
              ...(filters.minPrice !== undefined
                ? { gte: new Prisma.Decimal(filters.minPrice.toFixed(2)) }
                : {}),
              ...(filters.maxPrice !== undefined
                ? { lte: new Prisma.Decimal(filters.maxPrice.toFixed(2)) }
                : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { [filters.sortBy]: filters.sortOrder },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total };
  }
}

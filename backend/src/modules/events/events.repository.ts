import { Event, PrismaClient } from '@prisma/client';

export interface EventsRepository {
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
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
}

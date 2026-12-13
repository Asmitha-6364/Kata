import { Booking, PrismaClient } from '@prisma/client';

export interface BookingsRepository {
  findById(id: string): Promise<Booking | null>;
  findByUserId(userId: string): Promise<Booking[]>;
}

/**
 * Prisma-backed repository for Booking persistence operations.
 */
export class PrismaBookingsRepository implements BookingsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(id: string): Promise<Booking | null> {
    return this.prisma.booking.findUnique({ where: { id } });
  }

  findByUserId(userId: string): Promise<Booking[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
    });
  }
}

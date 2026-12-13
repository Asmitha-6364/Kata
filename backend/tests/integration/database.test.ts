import { Prisma, PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

describe('PostgreSQL Database Schema & Constraints', () => {
  const prisma = new PrismaClient();

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('creates a User with default USER role and UTC timestamps', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Alice Craft',
        email: 'alice@example.com',
        passwordHash: 'hashed-password-placeholder',
      },
    });

    expect(user.id).toBeTruthy();
    expect(user.role).toBe('USER');
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  it('enforces unique email constraint on User', async () => {
    await prisma.user.create({
      data: {
        name: 'Alice',
        email: 'duplicate@example.com',
        passwordHash: 'hash-1',
      },
    });

    await expect(
      prisma.user.create({
        data: {
          name: 'Bob',
          email: 'duplicate@example.com',
          passwordHash: 'hash-2',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('creates an Event with Decimal ticketPrice and UTC dateTime', async () => {
    const eventDate = new Date('2027-06-15T18:30:00.000Z');

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-2027-001',
        name: 'Incubyte Craft Conf',
        description: 'Software craftsmanship conference',
        venue: 'Bengaluru Arena',
        category: 'Conference',
        dateTime: eventDate,
        ticketPrice: new Prisma.Decimal('149.99'),
        totalSeats: 200,
        availableSeats: 200,
      },
    });

    expect(event.id).toBeTruthy();
    expect(event.eventCode).toBe('EVT-2027-001');
    expect(event.ticketPrice.toFixed(2)).toBe('149.99');
    expect(event.dateTime.toISOString()).toBe('2027-06-15T18:30:00.000Z');
  });

  it('enforces unique eventCode constraint on Event', async () => {
    const baseEvent = {
      eventCode: 'EVT-UNIQUE-1',
      name: 'Event One',
      description: 'First event',
      venue: 'Main Hall',
      category: 'Music',
      dateTime: new Date('2027-07-01T19:00:00.000Z'),
      ticketPrice: new Prisma.Decimal('50.00'),
      totalSeats: 100,
      availableSeats: 100,
    };

    await prisma.event.create({ data: baseEvent });

    await expect(
      prisma.event.create({
        data: {
          ...baseEvent,
          name: 'Event Two',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('creates a Booking linked to User and Event with CONFIRMED default status', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Booking User',
        email: 'booker@example.com',
        passwordHash: 'hash',
        role: 'ADMIN',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-BOOK-1',
        name: 'Jazz Night',
        description: 'Live jazz',
        venue: 'Blue Note',
        category: 'Music',
        dateTime: new Date('2027-08-20T20:00:00.000Z'),
        ticketPrice: new Prisma.Decimal('75.50'),
        totalSeats: 50,
        availableSeats: 48,
      },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: new Prisma.Decimal('151.00'),
      },
      include: {
        user: true,
        event: true,
      },
    });

    expect(booking.status).toBe('CONFIRMED');
    expect(booking.totalPrice.toFixed(2)).toBe('151.00');
    expect(booking.bookedAt).toBeInstanceOf(Date);
    expect(booking.user.email).toBe('booker@example.com');
    expect(booking.event.eventCode).toBe('EVT-BOOK-1');
  });

  it('enforces foreign key constraints on Booking', async () => {
    await expect(
      prisma.booking.create({
        data: {
          userId: '00000000-0000-0000-0000-000000000001',
          eventId: '00000000-0000-0000-0000-000000000002',
          tickets: 1,
          totalPrice: new Prisma.Decimal('25.00'),
        },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('preserves original booking totalPrice when event ticketPrice changes', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Price Check User',
        email: 'price@example.com',
        passwordHash: 'hash',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-PRICE-1',
        name: 'Tech Summit',
        description: 'Annual summit',
        venue: 'Expo Center',
        category: 'Tech',
        dateTime: new Date('2027-09-10T09:00:00.000Z'),
        ticketPrice: new Prisma.Decimal('49.50'),
        totalSeats: 300,
        availableSeats: 298,
      },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: new Prisma.Decimal('99.00'),
      },
    });

    await prisma.event.update({
      where: { id: event.id },
      data: { ticketPrice: new Prisma.Decimal('80.00') },
    });

    const reloadedBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
    });

    expect(reloadedBooking.totalPrice.toFixed(2)).toBe('99.00');
  });

  it('retains cancelled bookings in the database', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Cancel User',
        email: 'cancel@example.com',
        passwordHash: 'hash',
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-CANCEL-1',
        name: 'Theater Play',
        description: 'Evening drama',
        venue: 'City Stage',
        category: 'Theater',
        dateTime: new Date('2027-10-05T19:30:00.000Z'),
        ticketPrice: new Prisma.Decimal('35.00'),
        totalSeats: 120,
        availableSeats: 119,
      },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 1,
        totalPrice: new Prisma.Decimal('35.00'),
      },
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED' },
    });

    const cancelledRecord = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(cancelledRecord).not.toBeNull();
    expect(cancelledRecord?.status).toBe('CANCELLED');
  });
});

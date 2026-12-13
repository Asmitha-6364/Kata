import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/kata_test?schema=public';

export const e2ePrisma = new PrismaClient({
  datasources: {
    db: { url: TEST_DATABASE_URL },
  },
});

export interface SeededE2eContext {
  adminEmail: string;
  adminPassword: string;
  userEmail: string;
  userPassword: string;
  otherUserEmail: string;
  otherUserPassword: string;
  upcomingEventId: string;
  soldOutEventId: string;
  startedEventId: string;
  startedBookingId: string;
}

export async function resetAndSeedE2eDatabase(): Promise<SeededE2eContext> {
  await e2ePrisma.booking.deleteMany();
  await e2ePrisma.event.deleteMany();
  await e2ePrisma.user.deleteMany();

  const adminPass = 'AdminPass123!';
  const userPass = 'UserPass123!';

  await e2ePrisma.user.create({
    data: {
      name: 'E2E Admin',
      email: 'admin@e2e.test',
      passwordHash: await bcrypt.hash(adminPass, 4),
      role: 'ADMIN',
    },
  });

  const user = await e2ePrisma.user.create({
    data: {
      name: 'E2E Attendee',
      email: 'attendee@e2e.test',
      passwordHash: await bcrypt.hash(userPass, 4),
      role: 'USER',
    },
  });

  await e2ePrisma.user.create({
    data: {
      name: 'Other Attendee',
      email: 'other@e2e.test',
      passwordHash: await bcrypt.hash(userPass, 4),
      role: 'USER',
    },
  });

  const upcomingEvent = await e2ePrisma.event.create({
    data: {
      eventCode: 'EVT-E2E-CONF',
      name: 'E2E Craftsmanship Live',
      description: 'End-to-end verified software craftsmanship conference.',
      venue: 'Bengaluru Grand Hall',
      category: 'Technology',
      dateTime: new Date('2027-08-20T14:00:00.000Z'),
      ticketPrice: new Prisma.Decimal('75.00'),
      totalSeats: 50,
      availableSeats: 50,
    },
  });

  const soldOutEvent = await e2ePrisma.event.create({
    data: {
      eventCode: 'EVT-E2E-SOLDOUT',
      name: 'Sold Out Acoustic Night',
      description: 'Sold out concert for edge case verification.',
      venue: 'Blue Note Lounge',
      category: 'Music',
      dateTime: new Date('2027-09-10T19:00:00.000Z'),
      ticketPrice: new Prisma.Decimal('40.00'),
      totalSeats: 20,
      availableSeats: 0,
    },
  });

  const startedEvent = await e2ePrisma.event.create({
    data: {
      eventCode: 'EVT-E2E-STARTED',
      name: 'Already Started Workshop',
      description: 'Past event for post-start cancellation checks.',
      venue: 'Old Auditorium',
      category: 'Workshop',
      dateTime: new Date('2022-05-01T10:00:00.000Z'),
      ticketPrice: new Prisma.Decimal('30.00'),
      totalSeats: 30,
      availableSeats: 28,
    },
  });

  const startedBooking = await e2ePrisma.booking.create({
    data: {
      userId: user.id,
      eventId: startedEvent.id,
      tickets: 2,
      totalPrice: new Prisma.Decimal('60.00'),
      status: 'CONFIRMED',
    },
  });

  return {
    adminEmail: 'admin@e2e.test',
    adminPassword: adminPass,
    userEmail: 'attendee@e2e.test',
    userPassword: userPass,
    otherUserEmail: 'other@e2e.test',
    otherUserPassword: userPass,
    upcomingEventId: upcomingEvent.id,
    soldOutEventId: soldOutEvent.id,
    startedEventId: startedEvent.id,
    startedBookingId: startedBooking.id,
  };
}

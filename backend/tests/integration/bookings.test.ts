import { Prisma, PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { getEnv } from '../../src/config/env';
import { BcryptPasswordHasher } from '../../src/modules/auth/password';
import { JwtTokenService } from '../../src/modules/auth/token';
import { PrismaBookingsRepository } from '../../src/modules/bookings/bookings.repository';

describe('Ticket Booking & Cancellation Integration (PostgreSQL)', () => {
  const prisma = new PrismaClient();
  const env = getEnv();
  const passwordHasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService(env.jwtSecret, env.jwtExpiresIn);

  const app = createApp({
    prisma,
    authRateLimit: { windowMs: 60_000, limit: 100 },
  });

  let adminToken: string;
  let userOneToken: string;
  let userTwoToken: string;
  let userOneId: string;
  let userTwoId: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@booking.test',
        passwordHash: await passwordHasher.hash('AdminPass123!'),
        role: 'ADMIN',
      },
    });

    const userOne = await prisma.user.create({
      data: {
        name: 'User One',
        email: 'user1@booking.test',
        passwordHash: await passwordHasher.hash('UserPass123!'),
        role: 'USER',
      },
    });

    const userTwo = await prisma.user.create({
      data: {
        name: 'User Two',
        email: 'user2@booking.test',
        passwordHash: await passwordHasher.hash('UserPass123!'),
        role: 'USER',
      },
    });

    userOneId = userOne.id;
    userTwoId = userTwo.id;

    adminToken = tokenService.signAccessToken({
      sub: admin.id,
      email: admin.email,
      role: admin.role,
    });
    userOneToken = tokenService.signAccessToken({
      sub: userOne.id,
      email: userOne.email,
      role: userOne.role,
    });
    userTwoToken = tokenService.signAccessToken({
      sub: userTwo.id,
      email: userTwo.email,
      role: userTwo.role,
    });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  async function createTestEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
    return prisma.event.create({
      data: {
        eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: 'Craftsmanship Concert',
        description: 'Live tech and music evening',
        venue: 'Grand Hall',
        category: 'Music',
        dateTime: new Date('2027-08-15T19:00:00.000Z'),
        ticketPrice: new Prisma.Decimal('49.50'),
        totalSeats: 10,
        availableSeats: 10,
        ...overrides,
      },
    });
  }

  describe('POST /api/events/:id/book', () => {
    it('books a single ticket and decrements availableSeats accurately', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        eventId: event.id,
        userId: userOneId,
        tickets: 1,
        totalPrice: 49.5,
        status: 'CONFIRMED',
      });

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updatedEvent.availableSeats).toBe(9);
    });

    it('books multiple tickets and calculates exact totalPrice', async () => {
      const event = await createTestEvent({
        ticketPrice: new Prisma.Decimal('33.33'),
        totalSeats: 20,
        availableSeats: 20,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.data.tickets).toBe(3);
      expect(res.body.data.totalPrice).toBe(99.99);

      const updatedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(updatedEvent.availableSeats).toBe(17);
    });

    it('preserves booking totalPrice even if event ticketPrice changes later', async () => {
      const event = await createTestEvent({ ticketPrice: new Prisma.Decimal('50.00') });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.data.totalPrice).toBe(100);

      await prisma.event.update({
        where: { id: event.id },
        data: { ticketPrice: new Prisma.Decimal('120.00') },
      });

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.data[0].totalPrice).toBe(100);
    });

    it('rejects booking more tickets than available and leaves DB unchanged', async () => {
      const event = await createTestEvent({ totalSeats: 5, availableSeats: 3 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');

      const reloaded = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloaded.availableSeats).toBe(3);
      expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(0);
    });

    it('rejects booking a sold-out event', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 0 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('rejects zero, negative, and decimal ticket counts with 400 VALIDATION_ERROR', async () => {
      const event = await createTestEvent();

      for (const tickets of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      const reloaded = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloaded.availableSeats).toBe(10);
    });

    it('rejects booking events that have already started', async () => {
      const pastEvent = await createTestEvent({
        dateTime: new Date('2022-01-01T10:00:00.000Z'),
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('BAD_REQUEST');
    });

    it('rejects unauthenticated booking requests with 401', async () => {
      const event = await createTestEvent();

      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('handles concurrent booking requests safely without overselling or negative seats', async () => {
      const event = await createTestEvent({ totalSeats: 5, availableSeats: 5 });

      // Two users simultaneously request 3 tickets each when only 5 exist
      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userTwoToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [resA.status, resB.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const reloadedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloadedEvent.availableSeats).toBe(2);

      const confirmedBookings = await prisma.booking.findMany({
        where: { eventId: event.id, status: 'CONFIRMED' },
      });
      expect(confirmedBookings).toHaveLength(1);
      expect(confirmedBookings[0]?.tickets).toBe(3);

      // Now 6 concurrent requests for 1 ticket each when only 2 seats remain
      const burstResults = await Promise.all(
        Array.from({ length: 6 }, (_, index) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${index % 2 === 0 ? userOneToken : userTwoToken}`)
            .send({ tickets: 1 }),
        ),
      );

      const succeeded = burstResults.filter((r) => r.status === 201);
      const rejected = burstResults.filter((r) => r.status === 409);
      expect(succeeded).toHaveLength(2);
      expect(rejected).toHaveLength(4);

      const finalEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(finalEvent.availableSeats).toBe(0);
    });

    it('rolls back seat decrement when booking creation fails inside transaction', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });
      const repo = new PrismaBookingsRepository(prisma);

      await expect(
        repo.bookTicketsTransaction({
          userId: '00000000-0000-0000-0000-000000000999', // non-existent FK forces booking insert failure AFTER seat decrement
          eventId: event.id,
          tickets: 4,
          now: new Date(),
        }),
      ).rejects.toThrow();

      // Seat decrement MUST have rolled back completely
      const reloaded = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloaded.availableSeats).toBe(10);
      expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(0);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and increases both totalSeats and availableSeats', async () => {
      const event = await createTestEvent({ totalSeats: 100, availableSeats: 25 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        totalSeats: 150,
        availableSeats: 75,
      });
    });

    it('rejects non-admin and invalid seat counts', async () => {
      const event = await createTestEvent();

      const userRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ seats: 10 });
      expect(userRes.status).toBe(403);

      for (const seats of [0, -10, 2.5]) {
        const invalidRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats });
        expect(invalidRes.status).toBe(400);
      }
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns authenticated user booking history with event details and excludes other users', async () => {
      const evt1 = await createTestEvent({ eventCode: 'EVT-HIST-1', name: 'Event One' });
      const evt2 = await createTestEvent({ eventCode: 'EVT-HIST-2', name: 'Event Two' });

      await request(app)
        .post(`/api/events/${evt1.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${evt2.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toMatchObject({
        userId: userOneId,
        tickets: 2,
        totalPrice: 99,
        status: 'CONFIRMED',
        event: {
          id: evt1.id,
          eventCode: 'EVT-HIST-1',
          name: 'Event One',
        },
      });
      expect(res.body.data[0].id).toBeTruthy();
      expect(res.body.data[0].bookedAt).toBeTruthy();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels CONFIRMED booking, restores availableSeats, and preserves booking record', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data).toMatchObject({
        id: bookingId,
        status: 'CANCELLED',
        tickets: 4,
      });

      const reloadedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloadedEvent.availableSeats).toBe(10);

      // Booking record remains preserved in DB and visible in history
      const persistedBooking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(persistedBooking.status).toBe('CANCELLED');

      // Another user can now book the restored seats
      const rebookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 10 });
      expect(rebookRes.status).toBe(201);
    });

    it('forbids cancellation by another user with 403', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.data.id}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);

      expect(cancelRes.status).toBe(403);
      expect(cancelRes.body.error.code).toBe('FORBIDDEN');

      const reloadedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloadedEvent.availableSeats).toBe(8);
    });

    it('rejects cancellation after the event has started', async () => {
      const event = await createTestEvent({
        dateTime: new Date('2022-01-01T10:00:00.000Z'),
        totalSeats: 10,
        availableSeats: 8,
      });

      const booking = await prisma.booking.create({
        data: {
          userId: userOneId,
          eventId: event.id,
          tickets: 2,
          totalPrice: new Prisma.Decimal('99.00'),
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('BAD_REQUEST');

      const reloadedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloadedEvent.availableSeats).toBe(8);
    });

    it('prevents sequential and concurrent double cancellation or double seat restoration', async () => {
      const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.data.id as string;

      // Concurrent double cancel
      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
      ]);

      expect([c1.status, c2.status].sort((a, b) => a - b)).toEqual([200, 409]);

      // Subsequent sequential cancel
      const c3 = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(c3.status).toBe(409);

      // Seats restored only ONCE (back to 10, never 13 or 16)
      const reloadedEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(reloadedEvent.availableSeats).toBe(10);
      expect(userTwoId).toBeTruthy();
    });

    it('maintains seat-count database invariant across mixed bookings, cancellations, and add-seats', async () => {
      const event = await createTestEvent({ totalSeats: 8, availableSeats: 8 });

      const b1 = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      const b2 = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 4 });

      expect(b1.status).toBe(201);
      expect(b2.status).toBe(201);

      await request(app)
        .post(`/api/bookings/${b1.body.data.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 5 });

      const finalEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      const confirmedAgg = await prisma.booking.aggregate({
        where: { eventId: event.id, status: 'CONFIRMED' },
        _sum: { tickets: true },
      });

      const confirmedTickets = confirmedAgg._sum.tickets ?? 0;
      expect(finalEvent.totalSeats).toBe(13);
      expect(confirmedTickets).toBe(4);
      expect(finalEvent.totalSeats - finalEvent.availableSeats).toBe(confirmedTickets);
      expect(finalEvent.availableSeats).toBe(9);
    });

    it('rejects invalid event/booking IDs, non-existent IDs, and expired JWT tokens', async () => {
      const badEventId = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });
      expect(badEventId.status).toBe(400);
      expect(badEventId.body.error.code).toBe('VALIDATION_ERROR');

      const missingEventId = await request(app)
        .post('/api/events/00000000-0000-0000-0000-000000000999/book')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });
      expect(missingEventId.status).toBe(404);
      expect(missingEventId.body.error.code).toBe('NOT_FOUND');

      const badBookingCancel = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(badBookingCancel.status).toBe(400);
      expect(badBookingCancel.body.error.code).toBe('VALIDATION_ERROR');

      const missingBookingCancel = await request(app)
        .post('/api/bookings/00000000-0000-0000-0000-000000000999/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(missingBookingCancel.status).toBe(404);
      expect(missingBookingCancel.body.error.code).toBe('NOT_FOUND');

      const badBookingGet = await request(app)
        .get('/api/bookings/not-a-uuid')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(badBookingGet.status).toBe(400);

      const expiredToken = new JwtTokenService(env.jwtSecret, '-10s').signAccessToken({
        sub: userOneId,
        email: 'user1@booking.test',
        role: 'USER',
      });
      const event = await createTestEvent();
      const expiredRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${expiredToken}`)
        .send({ tickets: 1 });
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});

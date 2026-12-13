import { Prisma, PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { getEnv } from '../../src/config/env';
import { BcryptPasswordHasher } from '../../src/modules/auth/password';
import { JwtTokenService } from '../../src/modules/auth/token';

describe('Event Management Integration (PostgreSQL)', () => {
  const prisma = new PrismaClient();
  const env = getEnv();
  const passwordHasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService(env.jwtSecret, env.jwtExpiresIn);

  const app = createApp({
    prisma,
    authRateLimit: { windowMs: 60_000, limit: 100 },
  });

  let adminToken: string;
  let userToken: string;
  let userId: string;

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const admin = await prisma.user.create({
      data: {
        name: 'Admin Organizer',
        email: 'admin@events.test',
        passwordHash: await passwordHasher.hash('AdminPass123!'),
        role: 'ADMIN',
      },
    });

    const regularUser = await prisma.user.create({
      data: {
        name: 'Regular Attendee',
        email: 'user@events.test',
        passwordHash: await passwordHasher.hash('UserPass123!'),
        role: 'USER',
      },
    });

    userId = regularUser.id;
    adminToken = tokenService.signAccessToken({
      sub: admin.id,
      email: admin.email,
      role: admin.role,
    });
    userToken = tokenService.signAccessToken({
      sub: regularUser.id,
      email: regularUser.email,
      role: regularUser.role,
    });
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  const validEventPayload = {
    eventCode: 'EVT-2027-CONF',
    name: 'Incubyte Craftsmanship Summit',
    description: 'Deep dive into TDD, SOLID, and clean architecture',
    venue: 'Bengaluru Convention Center',
    category: 'Technology',
    dateTime: '2027-06-15T10:00:00.000Z',
    ticketPrice: 99.5,
    totalSeats: 200,
  };

  describe('POST /api/events', () => {
    it('allows ADMIN to create an upcoming event with default availableSeats = totalSeats', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        eventCode: 'EVT-2027-CONF',
        name: 'Incubyte Craftsmanship Summit',
        venue: 'Bengaluru Convention Center',
        category: 'Technology',
        ticketPrice: 99.5,
        totalSeats: 200,
        availableSeats: 200,
      });
      expect(new Date(res.body.data.dateTime).toISOString()).toBe('2027-06-15T10:00:00.000Z');
    });

    it('rejects duplicate eventCode with 409 CONFLICT', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEventPayload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, name: 'Different Name' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('CONFLICT');
    });

    it('rejects invalid event information (past date, negative price, invalid seats)', async () => {
      const pastRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, dateTime: '2020-01-01T10:00:00.000Z' });
      expect(pastRes.status).toBe(400);

      const negPriceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, ticketPrice: -5 });
      expect(negPriceRes.status).toBe(400);

      const seatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, totalSeats: 10, availableSeats: 15 });
      expect(seatsRes.status).toBe(400);
    });

    it('rejects unauthenticated creation with 401 and USER creation with 403', async () => {
      const unauthRes = await request(app).post('/api/events').send(validEventPayload);
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEventPayload);
      expect(userRes.status).toBe(403);
    });
  });

  describe('GET /api/events', () => {
    it('returns paginated upcoming events and excludes past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-PAST',
            name: 'Past Concert',
            description: 'Already happened',
            venue: 'Old Hall',
            category: 'Music',
            dateTime: new Date('2022-05-01T18:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('40.00'),
            totalSeats: 100,
            availableSeats: 50,
          },
          {
            eventCode: 'EVT-UP-2',
            name: 'Future Event B',
            description: 'Second upcoming',
            venue: 'Hall B',
            category: 'Tech',
            dateTime: new Date('2027-09-01T18:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('60.00'),
            totalSeats: 100,
            availableSeats: 100,
          },
          {
            eventCode: 'EVT-UP-1',
            name: 'Future Event A',
            description: 'First upcoming',
            venue: 'Hall A',
            category: 'Music',
            dateTime: new Date('2027-07-01T18:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('50.00'),
            totalSeats: 100,
            availableSeats: 100,
          },
          {
            eventCode: 'EVT-UP-3',
            name: 'Future Event C',
            description: 'Third upcoming',
            venue: 'Hall C',
            category: 'Art',
            dateTime: new Date('2027-11-01T18:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('70.00'),
            totalSeats: 100,
            availableSeats: 100,
          },
        ],
      });

      const page1 = await request(app).get('/api/events?page=1&limit=2');
      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(2);
      expect(page1.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-UP-1',
        'EVT-UP-2',
      ]);
      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });

      const page2 = await request(app).get('/api/events?page=2&limit=2');
      expect(page2.status).toBe(200);
      expect(page2.body.data).toHaveLength(1);
      expect(page2.body.data[0].eventCode).toBe('EVT-UP-3');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-S1',
            name: 'Jazz Under The Stars',
            description: 'Outdoor jazz',
            venue: 'Riverside Amphitheater',
            category: 'Music',
            dateTime: new Date('2027-07-10T19:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('45.00'),
            totalSeats: 120,
            availableSeats: 120,
          },
          {
            eventCode: 'EVT-S2',
            name: 'TypeScript Craft Workshop',
            description: 'Hands-on TypeScript',
            venue: 'Tech Hub Downtown',
            category: 'Technology',
            dateTime: new Date('2027-08-15T09:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('120.00'),
            totalSeats: 60,
            availableSeats: 60,
          },
          {
            eventCode: 'EVT-S3',
            name: 'Symphony Jazz Gala',
            description: 'Orchestra night',
            venue: 'Grand Opera House',
            category: 'Music',
            dateTime: new Date('2027-09-20T20:00:00.000Z'),
            ticketPrice: new Prisma.Decimal('180.00'),
            totalSeats: 300,
            availableSeats: 300,
          },
        ],
      });
    });

    it('filters by name, venue, category, date range, and price range individually', async () => {
      const byName = await request(app).get('/api/events/search?name=jazz');
      expect(byName.status).toBe(200);
      expect(byName.body.data).toHaveLength(2);

      const byVenue = await request(app).get('/api/events/search?venue=riverside');
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data).toHaveLength(1);
      expect(byVenue.body.data[0].eventCode).toBe('EVT-S1');

      const byCategory = await request(app).get('/api/events/search?category=technology');
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data).toHaveLength(1);
      expect(byCategory.body.data[0].eventCode).toBe('EVT-S2');

      const byDateRange = await request(app).get(
        '/api/events/search?startDate=2027-08-01T00:00:00.000Z&endDate=2027-08-31T23:59:59.000Z',
      );
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.data).toHaveLength(1);
      expect(byDateRange.body.data[0].eventCode).toBe('EVT-S2');

      const byPriceRange = await request(app).get('/api/events/search?minPrice=100&maxPrice=150');
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body.data).toHaveLength(1);
      expect(byPriceRange.body.data[0].eventCode).toBe('EVT-S2');
    });

    it('supports combined filters, sorting, and pagination', async () => {
      const combined = await request(app).get(
        '/api/events/search?category=Music&name=Jazz&minPrice=40&maxPrice=200&sortBy=ticketPrice&sortOrder=desc&page=1&limit=1',
      );

      expect(combined.status).toBe(200);
      expect(combined.body.data).toHaveLength(1);
      expect(combined.body.data[0].eventCode).toBe('EVT-S3');
      expect(combined.body.meta).toEqual({
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });
    });

    it('rejects invalid date ranges, invalid price ranges, and invalid event IDs', async () => {
      const badDateRange = await request(app).get(
        '/api/events/search?startDate=2027-10-10T00:00:00.000Z&endDate=2027-09-01T00:00:00.000Z',
      );
      expect(badDateRange.status).toBe(400);
      expect(badDateRange.body.error.code).toBe('VALIDATION_ERROR');

      const badPriceRange = await request(app).get('/api/events/search?minPrice=200&maxPrice=50');
      expect(badPriceRange.status).toBe(400);
      expect(badPriceRange.body.error.code).toBe('VALIDATION_ERROR');

      const badUuid = await request(app).get('/api/events/not-a-uuid');
      expect(badUuid.status).toBe(400);
      expect(badUuid.body.error.code).toBe('VALIDATION_ERROR');

      const missingEvent = await request(app).get(
        '/api/events/00000000-0000-0000-0000-000000000999',
      );
      expect(missingEvent.status).toBe(404);
      expect(missingEvent.body.error.code).toBe('NOT_FOUND');

      const zeroSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEventPayload, eventCode: 'EVT-ZERO', totalSeats: 0 });
      expect(zeroSeats.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update event without corrupting existing booking totalPrice', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-UPD-1',
          name: 'Original Name',
          description: 'Original Desc',
          venue: 'Original Venue',
          category: 'Music',
          dateTime: new Date('2027-10-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('50.00'),
          totalSeats: 100,
          availableSeats: 98,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPrice: new Prisma.Decimal('100.00'),
        },
      });

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Name',
          ticketPrice: 85,
          totalSeats: 120,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data).toMatchObject({
        name: 'Updated Name',
        ticketPrice: 85,
        totalSeats: 120,
        availableSeats: 118, // 2 booked seats preserved
      });

      const reloadedBooking = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(reloadedBooking.totalPrice.toFixed(2)).toBe('100.00');
    });

    it('rejects duplicate eventCode during update with 409 CONFLICT', async () => {
      const evt1 = await prisma.event.create({
        data: {
          eventCode: 'EVT-CODE-A',
          name: 'Event A',
          description: 'Desc',
          venue: 'Venue A',
          category: 'Tech',
          dateTime: new Date('2027-10-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('50.00'),
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      await prisma.event.create({
        data: {
          eventCode: 'EVT-CODE-B',
          name: 'Event B',
          description: 'Desc',
          venue: 'Venue B',
          category: 'Tech',
          dateTime: new Date('2027-10-02T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('50.00'),
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const res = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-CODE-B' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('rejects non-admin update with 403 FORBIDDEN', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-NOAUTH',
          name: 'Protected Event',
          description: 'Desc',
          venue: 'Venue',
          category: 'Tech',
          dateTime: new Date('2027-10-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('50.00'),
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('hard-deletes an event that has no booking history', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-EMPTY',
          name: 'Empty Event',
          description: 'No bookings',
          venue: 'Small Hall',
          category: 'Art',
          dateTime: new Date('2027-12-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('30.00'),
          totalSeats: 40,
          availableSeats: 40,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        action: 'deleted',
        eventId: event.id,
      });

      const found = await prisma.event.findUnique({ where: { id: event.id } });
      expect(found).toBeNull();
    });

    it('archives an event with booking history and preserves booking records', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-BOOKED',
          name: 'Booked Event',
          description: 'Has booking history',
          venue: 'Main Arena',
          category: 'Music',
          dateTime: new Date('2027-12-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('75.00'),
          totalSeats: 100,
          availableSeats: 98,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPrice: new Prisma.Decimal('150.00'),
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.action).toBe('archived');
      expect(res.body.data.event.archivedAt).toBeTruthy();

      // Historical booking remains intact
      const persistedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(persistedBooking).not.toBeNull();
      expect(persistedBooking?.totalPrice.toFixed(2)).toBe('150.00');

      // Archived event is excluded from public listings and search
      const listRes = await request(app).get('/api/events');
      expect(listRes.body.data).toHaveLength(0);

      const searchRes = await request(app).get('/api/events/search?name=Booked');
      expect(searchRes.body.data).toHaveLength(0);
    });

    it('rejects non-admin deletion with 403 FORBIDDEN', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-USER',
          name: 'Protected Event',
          description: 'Desc',
          venue: 'Arena',
          category: 'Music',
          dateTime: new Date('2027-12-01T18:00:00.000Z'),
          ticketPrice: new Prisma.Decimal('75.00'),
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });
});

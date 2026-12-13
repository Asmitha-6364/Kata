import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function futureDate(daysAhead: number, hourUtc: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const adminHash = await bcrypt.hash('AdminPass123!', 12);
  const userHash = await bcrypt.hash('Attendee123!', 12);

  await prisma.user.upsert({
    where: { email: 'admin@stagepass.dev' },
    update: {},
    create: {
      name: 'StagePass Admin',
      email: 'admin@stagepass.dev',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'alex@stagepass.dev' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex@stagepass.dev',
      passwordHash: userHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'EVT-TECH-2027',
      name: 'Incubyte Software Craftsmanship Summit',
      description:
        'A full-day engineering conference exploring Test-Driven Development, clean architecture, evolutionary design, and high-reliability distributed systems with live coding sessions.',
      venue: 'Bengaluru International Convention Centre',
      category: 'Technology',
      dateTime: futureDate(14, 9),
      ticketPrice: new Prisma.Decimal('89.00'),
      totalSeats: 250,
      availableSeats: 142,
    },
    {
      eventCode: 'EVT-MUS-JAZZ',
      name: 'Midnight Blue Jazz Ensemble',
      description:
        'An intimate acoustic evening featuring contemporary jazz quartets, horn improvisations, and classic vinyl sets under warm concert hall acoustics.',
      venue: 'Royal Opera Conservatory, Mumbai',
      category: 'Music',
      dateTime: futureDate(7, 19),
      ticketPrice: new Prisma.Decimal('65.00'),
      totalSeats: 180,
      availableSeats: 6,
    },
    {
      eventCode: 'EVT-WORK-TS',
      name: 'Extreme Programming & TDD Intensive',
      description:
        'Hands-on pair-programming workshop covering Red-Green-Refactor workflows, PostgreSQL transaction safety, and refactoring legacy codebases.',
      venue: 'Koramangala Innovation Loft',
      category: 'Workshop',
      dateTime: futureDate(21, 10),
      ticketPrice: new Prisma.Decimal('120.00'),
      totalSeats: 40,
      availableSeats: 18,
    },
    {
      eventCode: 'EVT-ART-SYMPH',
      name: 'Contemporary Stage & Light Festival',
      description:
        'A curated fusion of modern choreography, live chamber strings, and projection-mapped stage design celebrating urban storytelling.',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'Arts & Theater',
      dateTime: futureDate(30, 18),
      ticketPrice: new Prisma.Decimal('54.50'),
      totalSeats: 320,
      availableSeats: 210,
    },
    {
      eventCode: 'EVT-COM-LIVE',
      name: 'Friday Night Stand-Up Showcase',
      description:
        'Six touring comedians take the mic for ninety minutes of sharp observational comedy, crowd work, and surprise guest appearances.',
      venue: 'Canvas Laugh Studio, Gurugram',
      category: 'Comedy',
      dateTime: futureDate(10, 20),
      ticketPrice: new Prisma.Decimal('32.00'),
      totalSeats: 120,
      availableSeats: 0,
    },
    {
      eventCode: 'EVT-MUS-INDIE',
      name: 'Horizon Indie & Electronic Night',
      description:
        'Open-air sunset concert featuring indie rock headliners followed by modular synth live sets and curated local food stalls.',
      venue: 'Jawaharlal Nehru Grounds, New Delhi',
      category: 'Music',
      dateTime: futureDate(45, 17),
      ticketPrice: new Prisma.Decimal('49.99'),
      totalSeats: 500,
      availableSeats: 340,
    },
    {
      eventCode: 'EVT-SPR-FINALS',
      name: 'National Badminton Championship Finals',
      description:
        'Center-court courtside access to the men’s and women’s championship singles finals with live tactical commentary.',
      venue: 'Gachibowli Indoor Arena, Hyderabad',
      category: 'Sports',
      dateTime: futureDate(25, 14),
      ticketPrice: new Prisma.Decimal('42.00'),
      totalSeats: 400,
      availableSeats: 115,
    },
    {
      eventCode: 'EVT-TECH-AI',
      name: 'Full-Stack Architecture & Postgres Deep Dive',
      description:
        'Practical architectural patterns for high-concurrency REST APIs, row-level locking, zero-downtime migrations, and resilient TypeScript frontends.',
      venue: 'Hitech City Tech Forum, Hyderabad',
      category: 'Technology',
      dateTime: futureDate(60, 9),
      ticketPrice: new Prisma.Decimal('75.00'),
      totalSeats: 150,
      availableSeats: 94,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded 2 users and ${sampleEvents.length} upcoming events.`);
}

main()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

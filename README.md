# Event Ticket Booking System

A full-stack Event Ticket Booking System built as part of the **Incubyte Software Craftsperson Apprentice** assessment, following **Test-Driven Development (TDD)**, **Clean Code**, **SOLID principles**, and **Extreme Programming (XP)** practices.

---

## Tech Stack

| Layer              | Technology                                                 |
| ------------------ | ---------------------------------------------------------- |
| **Frontend**       | React 18, TypeScript, Vite, HTML5, CSS3, Tailwind CSS      |
| **Backend**        | Node.js, Express.js, TypeScript, RESTful APIs, Zod         |
| **Database & ORM** | PostgreSQL (Neon), Prisma ORM                              |
| **Authentication** | JWT (`jsonwebtoken`), `bcrypt`                             |
| **Testing**        | Vitest, Supertest, React Testing Library, Playwright       |
| **Tooling**        | ESLint (flat config), Prettier, npm Workspaces             |
| **Deployment**     | Vercel (Frontend & Backend API), Neon (Managed PostgreSQL) |

---

## Architecture Principles

- **Separation of Concerns**: HTTP transport (`controllers`, `routes`, `middleware`) is strictly separated from business rules (`services`) and persistence (`repositories`).
- **Dependency Injection**: Dependencies flow inward and are wired in a lightweight composition root (`backend/src/container.ts`) using constructor injection—making services and controllers trivial to unit test without heavy DI container overhead.
- **Fail-Fast Configuration**: Environment variables are validated at startup with Zod (`backend/src/config/env.ts`).
- **Testability First**: `createApp()` returns an unbound Express instance so integration tests can invoke it directly via Supertest without opening network ports.
- **No Overengineering**: Clean, idiomatic TypeScript interfaces and plain classes/functions without premature abstractions.

---

## Monorepo Directory Structure

```text
.
├── .editorconfig
├── .gitignore
├── .prettierignore
├── .prettierrc
├── eslint.config.mjs              # Shared ESLint v9 flat config for backend & frontend
├── package.json                   # Root npm workspaces configuration & scripts
├── tsconfig.base.json             # Strict shared TypeScript compiler options
├── docker-compose.yml             # Local PostgreSQL 16 service (kata_dev + kata_test)
├── docker/postgres/init.sql       # Initializes the kata_test database
├── README.md
├── backend/
│   ├── .env.example               # Backend environment variable template
│   ├── package.json
│   ├── tsconfig.json              # Backend TypeScript config (includes tests)
│   ├── tsconfig.build.json        # Production build config (src only)
│   ├── vitest.config.ts           # Backend Vitest & coverage configuration
│   ├── vercel.json                # Vercel serverless routing for Express API
│   ├── api/
│   │   └── index.ts               # Vercel serverless entry point
│   ├── prisma/
│   │   ├── schema.prisma          # PostgreSQL schema (User, Event, Booking) & generator
│   │   └── migrations/            # Versioned Prisma SQL migrations
│   ├── src/
│   │   ├── app.ts                 # Express app factory (middleware, routes, errors)
│   │   ├── server.ts              # Local HTTP server entry point & graceful shutdown
│   │   ├── container.ts           # Composition root for dependency injection
│   │   ├── config/                # Zod-validated runtime configuration
│   │   ├── db/                    # PrismaClient singleton, connect/disconnect, health check
│   │   ├── modules/               # Feature modules (routes, controllers, services, schemas, repos)
│   │   │   ├── health/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── events/
│   │   │   └── bookings/
│   │   ├── routes/                # Top-level /api router mounting feature modules
│   │   ├── middleware/            # Request logging, Zod validation, centralized error handler
│   │   ├── errors/                # Operational & HTTP error classes
│   │   ├── types/                 # Backend DTOs and shared interfaces
│   │   └── utils/                 # Structured logger, API response helpers, asyncHandler
│   └── tests/
│       ├── setup.ts               # Global test environment setup (PostgreSQL kata_test)
│       ├── unit/                  # Isolated unit & module foundation tests
│       └── integration/           # Real PostgreSQL schema & Supertest API tests
└── frontend/
    ├── .env.example               # Frontend environment variable template
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── vite.config.ts             # Vite dev server & API proxy config
    ├── vitest.config.ts           # Vitest + jsdom configuration
    ├── playwright.config.ts       # Playwright E2E configuration
    ├── vercel.json                # SPA fallback rewrite rules for Vercel
    ├── e2e/                       # Playwright end-to-end tests
    └── src/
        ├── main.tsx               # React root mount
        ├── App.tsx                # Application shell
        ├── index.css              # Tailwind CSS entry point
        ├── components/            # Reusable presentational UI components
        ├── pages/                 # Route-level page views
        ├── features/              # Feature-grouped modules (auth, events, bookings)
        ├── hooks/                 # Custom React hooks
        ├── services/              # Typed HTTP API clients
        ├── types/                 # Frontend TypeScript models & DTOs
        ├── utils/                 # Pure formatting & validation helpers
        └── test/                  # React Testing Library setup & tests
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 20.x
- **npm** >= 10.x
- **PostgreSQL** (or a **Neon** database connection string)

### Installation

```bash
npm install
```

### Environment Configuration

Copy the example environment files and populate your local values (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

#### Backend Variables (`backend/.env`)

| Variable         | Description                                                       | Default / Example       |
| ---------------- | ----------------------------------------------------------------- | ----------------------- |
| `NODE_ENV`       | Runtime environment (`development`, `test`, `production`)         | `development`           |
| `PORT`           | Local HTTP port                                                   | `4000`                  |
| `LOG_LEVEL`      | Structured log level (`debug`, `info`, `warn`, `error`, `silent`) | `info`                  |
| `DATABASE_URL`   | PostgreSQL / Neon connection string                               | `postgresql://...`      |
| `DIRECT_URL`     | Direct PostgreSQL connection string for Prisma migrations         | `postgresql://...`      |
| `JWT_SECRET`     | Signing secret (minimum 32 characters)                            | —                       |
| `JWT_EXPIRES_IN` | JWT token expiration window                                       | `1d`                    |
| `CORS_ORIGIN`    | Allowed frontend origin                                           | `http://localhost:5173` |

#### Frontend Variables (`frontend/.env`)

| Variable            | Description               | Default / Example           |
| ------------------- | ------------------------- | --------------------------- |
| `VITE_API_BASE_URL` | Backend REST API base URL | `http://localhost:4000/api` |

---

## Available Scripts

Run from the repository root:

| Command                 | Description                                               |
| ----------------------- | --------------------------------------------------------- |
| `npm run dev:backend`   | Start backend API in watch mode (`tsx`)                   |
| `npm run dev:frontend`  | Start Vite development server (`http://localhost:5173`)   |
| `npm run build`         | Type-check and build both workspaces                      |
| `npm run typecheck`     | Run TypeScript compiler checks across all workspaces      |
| `npm run lint`          | Run ESLint across the monorepo                            |
| `npm run lint:fix`      | Auto-fix lint issues                                      |
| `npm run format`        | Format codebase with Prettier                             |
| `npm run format:check`  | Check Prettier formatting                                 |
| `npm run test`          | Run Vitest unit & integration tests across all workspaces |
| `npm run test:backend`  | Run backend Vitest suite                                  |
| `npm run test:frontend` | Run frontend Vitest + RTL suite                           |

---

## Engineering Practices

### Safe Event Deletion & Archival Strategy

To protect historical booking records (`bookings.event_id` uses `ON DELETE RESTRICT`), `DELETE /api/events/:id` evaluates booking history before acting:

- **No booking history**: Hard-deletes the event row (`{ action: "deleted", eventId }`).
- **Existing booking history**: Sets `events.archived_at` to the current UTC timestamp (`{ action: "archived", event }`). Archived events are excluded from upcoming listings (`GET /api/events`), search (`GET /api/events/search`), and public lookups (`GET /api/events/:id`), while all `Booking` rows and historical `totalPrice` records remain intact in PostgreSQL.

### Concurrency & Transaction Integrity

Ticket booking and cancellation run inside `prisma.$transaction` with atomic conditional SQL updates in PostgreSQL (`PrismaBookingsRepository`):

- **Concurrent Ticket Booking (`POST /api/events/:id/book`)**: Executes an atomic conditional `UPDATE` (`updateMany` with `archivedAt: null`, `dateTime > now`, and `availableSeats >= tickets`) inside the transaction. PostgreSQL's row-level write lock serializes competing transactions on the same event row and re-evaluates `availableSeats >= tickets` after the lock holder commits, preventing overselling or negative `availableSeats`. Any error inside the transaction rolls back the seat decrement automatically.
- **Price Preservation**: `Booking.totalPrice` is computed inside the transaction using `Prisma.Decimal` multiplication from the event's `ticketPrice` at booking time, preserving historical prices if `Event.ticketPrice` changes later.
- **Concurrent Cancellation (`POST /api/bookings/:id/cancel`)**: Verifies ownership, future event time, and `CONFIRMED` status, then performs an atomic conditional transition (`WHERE id = :id AND userId = :userId AND status = 'CONFIRMED'`) before incrementing `Event.availableSeats` in the same transaction—guaranteeing seats can never be restored twice.

### Test-Driven Development (Red-Green-Refactor)

All domain logic, API endpoints, and UI behaviors are developed strictly test-first:

1. **Red**: Write a failing test defining the expected behavior.
2. **Green**: Write the minimal implementation needed to pass the test.
3. **Refactor**: Clean up duplication, enforce SOLID boundaries, and keep all tests passing.

### Git & Commit Conventions

- Small, focused commits aligned with Conventional Commits (`feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`).
- AI-assisted commits include the required co-author trailer:

```text
Co-authored-by: Antigravity <noreply@antigravity.dev>
```

---

## Deployment Target

- **Database**: Neon Serverless PostgreSQL managed via Prisma migrations.
- **Backend API**: Deployed to Vercel using `backend/api/index.ts` and `backend/vercel.json`.
- **Frontend Client**: Deployed to Vercel as a Vite static SPA using `frontend/vercel.json`.

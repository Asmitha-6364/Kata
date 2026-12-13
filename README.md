# Event Ticket Booking System

A full-stack **Event Ticket Booking System** (**StagePass**) built for the **Incubyte Software Craftsperson Apprentice** assessment, following **Test-Driven Development (TDD)**, **Clean Code**, **SOLID principles**, and **Extreme Programming (XP)** practices.

---

## Project Overview

The Event Ticket Booking System solves the core reliability and concurrency challenges of live ticket reservations:

- **Preventing Overselling Under Concurrency**: Simultaneous booking requests for limited seats are serialized inside PostgreSQL transactions using atomic conditional updates, guaranteeing `availableSeats` never becomes negative.
- **Preserving Financial & Historical Integrity**: Ticket prices at booking time are snapshotted onto `Booking.totalPrice` (`DECIMAL(10, 2)`), cancelled bookings remain persisted with `CANCELLED` status, and events with booking history are soft-archived rather than hard-deleted.
- **Role-Based Event Operations**: Attendees browse, search, filter, book, and cancel eligible tickets, while administrators manage event lifecycles and seat capacity through protected `ADMIN` endpoints.

---

## Features

### Attendee & Public Features

- **Event Discovery**: Hero overview, upcoming event grid (automatically excluding started and archived events), and pagination.
- **Multi-Criteria Search & Filtering**: Search by event name and venue; filter by category, UTC date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`); sort by date, price, name, or availability.
- **Event Details & Reservations**: Full event view with live seat progress bar, clamped ticket quantity selector (`1..availableSeats`), real-time price calculation, and instant booking confirmation.
- **Authentication & Security**: Public registration (`USER` role enforced server-side), `bcrypt` password hashing, JWT Bearer authentication, session expiration detection, and rate-limited auth endpoints.
- **My Bookings & Cancellation**: View booking history filtered by status (`All`, `Confirmed`, `Cancelled`) and cancel eligible `CONFIRMED` bookings prior to event start with atomic seat restoration.

### Administrator Features

- **Admin Dashboard**: KPI overview cards (upcoming events, total capacity, available seats, sold-out count) and searchable event management table.
- **Event Lifecycle Management**: Create upcoming events, edit event details (preserving booked seat allocations and historical booking prices), and add extra seats (`totalSeats` + `availableSeats`).
- **Safe Deletion / Archival**: Events without bookings are hard-deleted; events with existing booking history are soft-archived (`archivedAt`), keeping historical bookings intact while hiding the event from public listings.

---

## Technology Stack

| Layer              | Technologies                                                                   | Purpose                                                                                             |
| ------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| **Frontend**       | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide React | Responsive SPA with typed REST client, JWT interceptors, and accessible forms/dialogs               |
| **Backend**        | Node.js 20, Express.js, TypeScript, Zod, Helmet, CORS, `express-rate-limit`    | Modular REST API with input validation, structured JSON logging, and centralized errors             |
| **Database & ORM** | PostgreSQL 16 (Docker local / Neon production), Prisma ORM                     | Relational persistence, decimal precision, UTC timestamps, migrations, and transactions             |
| **Authentication** | `jsonwebtoken` (HS256), `bcrypt`                                               | Password hashing, stateless JWT verification, and role-based access control (`USER` / `ADMIN`)      |
| **Testing**        | Vitest, Supertest, React Testing Library, Playwright                           | Unit tests, PostgreSQL-backed API integration tests, UI component tests, and Chromium E2E workflows |
| **Tooling**        | ESLint v9 (flat config), Prettier, npm Workspaces                              | Monorepo script orchestration, strict TypeScript checks, and consistent formatting                  |

---

## Architecture

The codebase is organized as an **npm workspaces monorepo** (`backend/` and `frontend/`) with strict separation of concerns and lightweight constructor-based dependency injection.

### Request Flow

```text
React UI (Axios + JWT Interceptor)
  └─▶ Express Router (/api/auth, /api/events, /api/bookings, /api/health)
        └─▶ Middleware (helmet, cors, requestLogger, rateLimiter, authenticate, requireAdmin, validateRequest)
              └─▶ Thin Controller (HTTP request/response translation via sendSuccess)
                    └─▶ Domain Service (business rules, DTO mapping, AppError hierarchy)
                          └─▶ Prisma Repository (PostgreSQL queries & atomic $transaction blocks)
```

### Directory Structure

```text
.
├── .env.example                 # Root reference template for backend & frontend env vars
├── .gitignore                   # Excludes node_modules, .env*, dist, coverage, test artifacts
├── LICENSE                      # MIT License
├── docker-compose.yml           # Local PostgreSQL 16 service (kata_dev + kata_test)
├── package.json                 # npm workspaces root scripts
├── tsconfig.base.json           # Shared strict TypeScript compiler options
├── eslint.config.mjs            # Shared ESLint v9 flat config
├── prompts/                     # Complete unmodified AI conversation transcripts
├── screenshots/                 # Real application screenshots captured via Playwright
├── backend/
│   ├── api/index.ts             # Vercel serverless Express entry point
│   ├── prisma/
│   │   ├── schema.prisma        # User, Event, Booking models + enums + indexes
│   │   ├── migrations/          # Versioned SQL migrations
│   │   └── seed.ts              # Idempotent seed script (2 users, 8 upcoming events)
│   ├── src/
│   │   ├── app.ts               # Unbound Express app factory (enables Supertest & Vercel)
│   │   ├── server.ts            # Local HTTP server + graceful shutdown
│   │   ├── container.ts         # Composition root wiring repositories, services, controllers
│   │   ├── config/env.ts        # Zod-validated environment configuration
│   │   ├── db/prisma.ts         # PrismaClient singleton, connect/disconnect, health check
│   │   ├── errors/app-error.ts  # AppError, BadRequestError, ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError
│   │   ├── middleware/          # auth, validate, rate-limit, request-logger, error handler
│   │   ├── utils/               # api-response, asyncHandler, structured JSON logger
│   │   └── modules/             # auth, users, events, bookings, health
│   └── tests/
│       ├── unit/                # Isolated unit tests (services, schemas, security, foundation)
│       └── integration/         # Real PostgreSQL + Supertest API & concurrency tests
└── frontend/
    ├── e2e/                     # Playwright E2E workflows (workflows.spec.ts) & DB helper
    └── src/
        ├── components/          # Navbar, Footer, EventCard, EventGrid, SearchBar, FilterPanel, BookingModal, guards, forms
        ├── context/             # AuthContext, ToastContext
        ├── features/admin/      # EventFormModal, AddSeatsModal
        ├── pages/               # EventsPage, RegisterPage, LoginPage, EventDetailsPage, MyBookingsPage, AdminDashboardPage
        ├── services/            # Axios client + auth, events, bookings API modules
        ├── utils/               # Currency/date/error formatting & category SVG artwork
        └── test/                # React Testing Library unit & page suites
```

---

## Database Design

Defined in [backend/prisma/schema.prisma](backend/prisma/schema.prisma) using PostgreSQL:

| Entity      | Table      | Key Columns & Constraints                                                                                                                                                                                                                                                   | Indexes                                                                  |
| ----------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **User**    | `users`    | `id` (UUID PK), `name`, `email` (`UNIQUE`), `password_hash`, `role` (`USER` \| `ADMIN`, default `USER`), `created_at` / `updated_at` (`TIMESTAMPTZ(3)`)                                                                                                                     | `users_email_key`, `role`                                                |
| **Event**   | `events`   | `id` (UUID PK), `event_code` (`UNIQUE`), `name`, `description`, `venue`, `category`, `date_time` (`TIMESTAMPTZ(3)`), `ticket_price` (`DECIMAL(10, 2)`), `total_seats`, `available_seats`, `archived_at` (nullable `TIMESTAMPTZ(3)`), timestamps                             | `events_event_code_key`, `category`, `date_time`, `venue`, `archived_at` |
| **Booking** | `bookings` | `id` (UUID PK), `user_id` (FK → `users.id`, `ON DELETE RESTRICT`), `event_id` (FK → `events.id`, `ON DELETE RESTRICT`), `tickets`, `total_price` (`DECIMAL(10, 2)`), `booked_at` (`TIMESTAMPTZ(3)`), `status` (`CONFIRMED` \| `CANCELLED`, default `CONFIRMED`), timestamps | `user_id`, `event_id`, `status`, `(user_id, status)`, `booked_at`        |

### Key Transaction & Integrity Decisions

1. **Concurrent Seat Booking (`POST /api/events/:id/book`)**: Inside `prisma.$transaction`, `tx.event.updateMany` atomically checks `archivedAt IS NULL`, `dateTime > now`, and `availableSeats >= tickets` while decrementing `availableSeats`. PostgreSQL's row lock serializes competing transactions and prevents overselling or negative seats. Any subsequent failure rolls back the entire transaction.
2. **Concurrent Cancellation (`POST /api/bookings/:id/cancel`)**: Inside `prisma.$transaction`, `tx.booking.updateMany` atomically transitions `status` from `CONFIRMED` to `CANCELLED` before incrementing `availableSeats`, preventing double restoration under concurrent cancel requests.
3. **Price & History Preservation**: `Booking.totalPrice` is calculated at booking time via `Prisma.Decimal.mul(tickets)` and stored independently of `Event.ticketPrice`. Cancelled bookings remain in PostgreSQL, and events with booking history are soft-archived via `archived_at` instead of deleted.

---

## API Documentation

All endpoints return a consistent JSON envelope:

- **Success**: `{ "success": true, "data": ..., "meta"?: { "page", "limit", "total", "totalPages" } }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ... } }`

| Method & Endpoint                | Auth / Role           | Request Body / Query                                                                                    | Response                                                                                    |
| -------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `GET /api/health`                | Public                | —                                                                                                       | `200` (`503` if DB down): `{ status, service, database, timestamp }`                        |
| `POST /api/auth/register`        | Public (Rate-limited) | `{ name, email, password }`                                                                             | `201`: `{ user, accessToken }` (`USER` role enforced)                                       |
| `POST /api/auth/login`           | Public (Rate-limited) | `{ email, password }`                                                                                   | `200`: `{ user, accessToken }` (`401` on invalid credentials)                               |
| `GET /api/auth/me`               | Bearer JWT            | —                                                                                                       | `200`: `{ user }`                                                                           |
| `GET /api/events`                | Public                | `?page=1&limit=20`                                                                                      | `200`: upcoming active events + pagination `meta`                                           |
| `GET /api/events/search`         | Public                | `?name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=&sortBy=&sortOrder=&page=&limit=`       | `200`: filtered upcoming events + pagination `meta`                                         |
| `GET /api/events/:id`            | Public                | UUID param `:id`                                                                                        | `200`: active event (`404` if missing/archived)                                             |
| `POST /api/events`               | `ADMIN`               | `{ eventCode, name, description, venue, category, dateTime, ticketPrice, totalSeats, availableSeats? }` | `201`: created event (`409` on duplicate `eventCode`)                                       |
| `PUT /api/events/:id`            | `ADMIN`               | Partial/full event fields                                                                               | `200`: updated event (`400` if `totalSeats < bookedSeats`)                                  |
| `DELETE /api/events/:id`         | `ADMIN`               | UUID param `:id`                                                                                        | `200`: `{ action: "deleted", eventId }` or `{ action: "archived", event }`                  |
| `POST /api/events/:id/add-seats` | `ADMIN`               | `{ seats }` (positive integer)                                                                          | `200`: event with incremented `totalSeats` & `availableSeats`                               |
| `POST /api/events/:id/book`      | Authenticated         | `{ tickets }` (positive integer `1..100`)                                                               | `201`: created booking + updated event (`409` if insufficient seats)                        |
| `GET /api/bookings/me`           | Authenticated         | `?status=CONFIRMED\|CANCELLED&page=1&limit=20`                                                          | `200`: current user's bookings with `event` details + `meta`                                |
| `GET /api/bookings/:id`          | Authenticated (Owner) | UUID param `:id`                                                                                        | `200`: booking details (`403` for non-owner)                                                |
| `POST /api/bookings/:id/cancel`  | Authenticated (Owner) | UUID param `:id`                                                                                        | `200`: cancelled booking with seats restored (`400` if started, `409` if already cancelled) |

_(Note: Foundation stubs `GET /api/users/:id` and `PATCH /api/users/:id` currently return `501 NOT_IMPLEMENTED`; current-user profile retrieval is served by `GET /api/auth/me`.)_

---

## Installation and Setup

### Prerequisites

- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **PostgreSQL 16** (via Docker Desktop or a Neon PostgreSQL database)

### 1. Clone the repository & install dependencies

```bash
git clone <your-repository-url>
cd Kata
npm install
```

### 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your PostgreSQL `DATABASE_URL` and a strong 32+ character `JWT_SECRET`.

### 3. Connect PostgreSQL & run Prisma migrations

If running locally with Docker:

```bash
docker compose up -d --wait
```

Apply migrations to the development database (and `kata_test` for integration/E2E tests):

```bash
npx --workspace=backend prisma migrate deploy
npm run prisma:generate --workspace=backend
```

_(For the isolated test database `kata_test`, run `prisma migrate deploy` with `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kata_test?schema=public"`.)_

### 4. Seed realistic sample data

```bash
npm run prisma:seed --workspace=backend
```

Seeded demo accounts (`backend/prisma/seed.ts`):

- **Admin**: `admin@stagepass.dev` / `AdminPass123!`
- **Attendee**: `alex@stagepass.dev` / `Attendee123!`

### 5. Start the backend and frontend

```bash
# Terminal 1: Start Express API (http://localhost:4000)
npm run dev:backend

# Terminal 2: Start Vite React Client (http://localhost:5173)
npm run dev:frontend
```

---

## Environment Variables

Safe templates are provided in [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), and [`frontend/.env.example`](frontend/.env.example):

| Scope    | Variable            | Description                                                              | Example Placeholder                                                    |
| -------- | ------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Backend  | `NODE_ENV`          | Runtime mode (`development`, `test`, `production`)                       | `development`                                                          |
| Backend  | `PORT`              | Backend HTTP port                                                        | `4000`                                                                 |
| Backend  | `LOG_LEVEL`         | Structured logger threshold (`debug`, `info`, `warn`, `error`, `silent`) | `debug`                                                                |
| Backend  | `DATABASE_URL`      | PostgreSQL / Neon connection string                                      | `postgresql://postgres:postgres@localhost:5432/kata_dev?schema=public` |
| Backend  | `DIRECT_URL`        | Direct PostgreSQL URL for Prisma migrations                              | `postgresql://postgres:postgres@localhost:5432/kata_dev?schema=public` |
| Backend  | `JWT_SECRET`        | HS256 signing secret (minimum 32 chars)                                  | `replace-with-a-strong-secret-at-least-32-chars`                       |
| Backend  | `JWT_EXPIRES_IN`    | JWT expiration window                                                    | `1d`                                                                   |
| Backend  | `CORS_ORIGIN`       | Comma-separated allowed frontend origin(s)                               | `http://localhost:5173`                                                |
| Frontend | `VITE_API_BASE_URL` | Backend API base URL                                                     | `http://localhost:4000/api`                                            |

---

## Testing

### Commands

```bash
# Backend unit & PostgreSQL integration tests
npm run test:backend

# Backend tests with V8 coverage report
npm run test:coverage --workspace=backend

# Frontend unit & React Testing Library component tests
npm run test:frontend

# Frontend tests with V8 coverage report
npx --workspace=frontend vitest run --coverage

# Playwright end-to-end tests (requires built backend & Chromium installed)
npm run build:backend
npx --workspace=frontend playwright install chromium
npm run test:e2e --workspace=frontend

# Typecheck, ESLint, Prettier, and production build
npm run typecheck
npm run lint
npm run format:check
npm run build
```

### Observed Test Results

All checks ran against the current codebase with zero skipped or relaxed tests:

| Suite                          | Command                                          | Result                                                     | Coverage                                                                      |
| ------------------------------ | ------------------------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Backend Unit & Integration** | `npm run test:coverage --workspace=backend`      | **14 files, 112 passed, 0 failed, 0 skipped**              | **93.51%** statements/lines, **84.41%** branches, **93.33%** functions        |
| **Frontend Component & Page**  | `npx --workspace=frontend vitest run --coverage` | **5 files, 18 passed, 0 failed, 0 skipped**                | **79.12%** statements/lines overall (**91.26%** components, **85.62%** pages) |
| **Playwright End-to-End**      | `npm run test:e2e --workspace=frontend`          | **3 workflows passed, 0 failed, 0 skipped**                | Live Chromium against real Express + PostgreSQL `kata_test`                   |
| **Static Checks & Build**      | `typecheck`, `lint`, `format:check`, `build`     | **Passed** (0 TypeScript errors, 0 ESLint errors/warnings) | —                                                                             |

---

## Screenshots

All screenshots below were captured from the live running application (`1440×900` Chromium viewport) via Playwright:

### Landing Page

![Landing Page](screenshots/landing-page.png)

### Login Page

![Login Page](screenshots/login-page.png)

### Registration Page

![Registration Page](screenshots/register-page.png)

### Event Details

![Event Details](screenshots/event-details.png)

### Booking Confirmation

![Booking Confirmation](screenshots/booking-confirmation.png)

### My Bookings

![My Bookings](screenshots/my-bookings.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

---

## My AI Usage

### AI Tools Used

- **Antigravity (Google DeepMind)**: Primary agentic coding assistant used across project initialization, database schema & migration design, backend modules, frontend implementation, testing, debugging, and documentation.
- **ChatGPT / Other AI Tools**: _(Not used directly inside this workspace session; if you used ChatGPT for initial assessment planning outside this IDE, document that usage here and add the exported chat file to `prompts/`.)_

### How AI Assisted

- **Architecture**: Helped structure the npm workspaces monorepo (`backend/` and `frontend/`), design the layered module layout (`routes → controllers → services → repositories`), constructor-based dependency injection container, Zod validation pipeline, and PostgreSQL transactional locking strategy.
- **Test-Driven Development**: Generated Red-phase unit, PostgreSQL integration, concurrency (`Promise.all`), React Testing Library, and Playwright E2E test suites prior to implementing features, and verified V8 coverage across modules.
- **Debugging**: Diagnosed and resolved Windows Vitest worker OOM issues (`singleFork: true` + `fileParallelism: false`), duplicate `vite` package hoisting between `vitest@2` and `vite@6`, Express async error forwarding (`asyncHandler`), Playwright `webServer` `127.0.0.1` binding, and strict locator collisions caused by toast notifications.
- **Code Quality & UI**: Extracted shared helpers (`buildPaginationMeta`, `requireUserId`), removed ESLint `react-refresh` warnings by separating context definitions from providers, and elevated UI polish, skeleton loaders, seat capacity bars, and WCAG keyboard focus states.

### What Was Manually Reviewed & Controlled

- All architectural boundaries, Prisma schema constraints (`DECIMAL(10, 2)`, `TIMESTAMPTZ(3)`, `ON DELETE RESTRICT`, `archived_at`), security rules (no plaintext passwords, `USER` role enforcement on public signup, generic `401` login failures, rate limiting), git commits, and test outputs were reviewed step-by-step before advancing phases.
- _(Candidate note: Before submitting, review the codebase personally and add any manual adjustments or external ChatGPT usage notes here.)_

### Lessons Learned About Responsible AI-Assisted Development

- Enforcing **Red-Green-Refactor** prevented AI-generated code from silently skipping edge cases—especially around concurrent bookings, double cancellations, and transaction rollbacks.
- Running real PostgreSQL integration tests and real Chromium E2E workflows (instead of mocking databases) caught real environment, concurrency, and UI selector bugs that unit mocks alone would have missed.
- Preserving raw session transcripts and attributing AI assistance transparently in git commit trailers and documentation builds engineering trust.

---

## AI Prompt History

Complete, unmodified AI conversation exports are stored in [`prompts/`](prompts/README.md):

- [`prompts/antigravity-session-745e7e87-41b8-41f0-90ab-51592576b219.jsonl`](prompts/antigravity-session-745e7e87-41b8-41f0-90ab-51592576b219.jsonl): Complete raw JSONL transcript exported from Antigravity without modification or summarization (capturing the session up to export before the final commit).
- _(If you also used ChatGPT for assessment planning, export that conversation in its original format and place it in `prompts/` before submitting.)_

---

## Deployment

**Current Status**: **Not deployed yet** (verified locally against PostgreSQL 16 + Express + Vite + Playwright).

Deployment configuration is included for **Vercel** and **Neon PostgreSQL**:

1. **Database (Neon PostgreSQL)**:
   - Provision a Neon PostgreSQL database and copy both connection strings:
     - **Pooled connection string** (`-pooler...neon.tech/...?sslmode=require`) → `DATABASE_URL`
     - **Direct connection string** (unpooled host) → `DIRECT_URL`
   - Run production migrations safely from a terminal with those variables exported (PowerShell `$env:DATABASE_URL` / `$env:DIRECT_URL` or bash `export`):
     ```bash
     npx --workspace=backend prisma migrate deploy
     ```
   - Create an initial production administrator securely via environment variables (avoid seeding demo passwords in production):
     ```bash
     ADMIN_NAME="StagePass Admin" ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="Strong#Password123" npm run admin:create --workspace=backend
     ```
   - _(Optional — demo/staging only)_ Populate sample events using `npm run prisma:seed --workspace=backend`.
2. **Backend API (Vercel Project — Root Directory: `backend`)**:
   - Uses [`backend/vercel.json`](backend/vercel.json), [`backend/api/index.ts`](backend/api/index.ts), and `backend/package.json` (`postinstall` & `vercel-build` run `prisma generate`).
   - Configure Vercel Environment Variables: `NODE_ENV=production`, `LOG_LEVEL=info`, `DATABASE_URL` (Neon pooled), `DIRECT_URL` (Neon direct), `JWT_SECRET` (32+ random characters), `JWT_EXPIRES_IN=1d`, and `CORS_ORIGIN` (the deployed frontend `https://...vercel.app` URL).
3. **Frontend SPA (Vercel Project — Root Directory: `frontend`)**:
   - Uses [`frontend/vercel.json`](frontend/vercel.json) (SPA rewrite + security headers).
   - Configure Vercel Environment Variable: `VITE_API_BASE_URL` = `https://<your-backend-project>.vercel.app/api`.

_(Once deployed, add the live URLs below:)_

- **Frontend URL**: `TBD`
- **Backend API URL**: `TBD`

---

## Future Improvements

1. **User Profile Endpoints**: Implement `GET /api/users/:id` and `PATCH /api/users/:id` (replacing the `501` foundation stubs) and add a user profile settings page.
2. **Refresh Token Rotation / HttpOnly Cookies**: Add short-lived access tokens with refresh token rotation or `HttpOnly`, `Secure`, `SameSite=Strict` cookies for enhanced XSS resilience.
3. **Interactive Seat Selection & Waitlists**: Support tiered ticket types (VIP / General) and automated waitlist notifications when cancellations free up seats.
4. **Email Confirmations & QR E-Tickets**: Send booking confirmation emails with signed QR ticket passes upon successful reservation.
5. **CI/CD Pipeline**: Add a GitHub Actions workflow running `typecheck`, `lint`, `format:check`, PostgreSQL service container integration tests, and Playwright E2E checks on every pull request.

---

## License

This project is licensed under the [MIT License](LICENSE).

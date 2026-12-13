import { expect, test } from '@playwright/test';
import { e2ePrisma, resetAndSeedE2eDatabase, SeededE2eContext } from './helpers/db';

let seed: SeededE2eContext;

test.beforeEach(async () => {
  seed = await resetAndSeedE2eDatabase();
});

test.afterAll(async () => {
  await e2ePrisma.$disconnect();
});

test.describe('Event Ticket Booking System E2E Workflows', () => {
  test('Workflow 1: Regular User registers, logs in, searches, books 2 tickets, verifies My Bookings, and cancels restoring seats', async ({
    page,
  }) => {
    const newEmail = 'workflow1@e2e.test';
    const newPass = 'WorkflowPass123!';

    // 1. Register a new account
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Workflow One User');
    await page.getByLabel(/email address/i).fill(newEmail);
    await page.getByLabel(/^password/i).fill(newPass);
    await page.getByLabel(/confirm password/i).fill(newPass);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(
      page.getByRole('banner').getByText('Workflow One User', { exact: true }),
    ).toBeVisible();

    // 2. Log out and log in via /login
    await page.getByRole('button', { name: /logout/i }).click();
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill(newEmail);
    await page.getByLabel(/password/i).fill(newPass);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(
      page.getByRole('banner').getByText('Workflow One User', { exact: true }),
    ).toBeVisible();

    // 3. Browse upcoming events
    await expect(page.getByText('E2E Craftsmanship Live', { exact: true })).toBeVisible();

    // 4. Search for an event
    await page.getByLabel(/search by event name/i).fill('Craftsmanship');
    await page.getByRole('button', { name: /^search$/i }).click();
    await expect(page.getByText('E2E Craftsmanship Live', { exact: true })).toBeVisible();
    await expect(page.getByText('Sold Out Acoustic Night', { exact: true })).not.toBeVisible();

    // 5. Open event details
    await page
      .getByRole('link', { name: /details/i })
      .first()
      .click();
    await expect(page).toHaveURL(new RegExp(`/events/${seed.upcomingEventId}`));
    await expect(page.getByText('50 / 50', { exact: true })).toBeVisible();

    // 6. Book two tickets
    await page.getByRole('button', { name: /increase tickets/i }).click();
    await expect(page.getByLabel(/select quantity/i)).toHaveValue('2');
    await page.getByRole('button', { name: /book tickets/i }).click();

    await expect(page.getByText('Booking Confirmed', { exact: true })).toBeVisible();
    await expect(page.getByText('48 / 50', { exact: true })).toBeVisible();

    // 7. Navigate to My Bookings
    await page.getByRole('link', { name: /view in my bookings/i }).click();
    await expect(page).toHaveURL(/\/bookings$/);

    // 8. Verify booking information
    await expect(page.getByText('E2E Craftsmanship Live', { exact: true })).toBeVisible();
    await expect(page.getByText('2 tickets', { exact: true })).toBeVisible();
    await expect(page.getByText('$150.00', { exact: true })).toBeVisible();
    await expect(page.getByText('CONFIRMED', { exact: true })).toBeVisible();

    // 9. Cancel the booking
    await page.getByRole('button', { name: /cancel booking/i }).click();

    // 10. Verify status changes to CANCELLED and seats are restored
    await expect(page.getByText('CANCELLED', { exact: true })).toBeVisible();
    await page.goto(`/events/${seed.upcomingEventId}`);
    await expect(page.getByText('50 / 50', { exact: true })).toBeVisible();
  });

  test('Workflow 2: Admin logs in, creates, updates, adds seats, and deletes/archives events', async ({
    page,
    request,
  }) => {
    // 1. Log in as administrator
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill(seed.adminEmail);
    await page.getByLabel(/password/i).fill(seed.adminPassword);
    await page.getByRole('button', { name: /sign in/i }).click();

    // 2. Open admin dashboard (auto-redirected for ADMIN)
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();

    // 3. Create an event
    await page.getByRole('button', { name: /add event/i }).click();
    const createDialog = page.getByRole('dialog');
    await createDialog.getByLabel(/event code/i).fill('EVT-ADMIN-99');
    await createDialog.getByLabel(/category/i).fill('Technology');
    await createDialog.getByLabel(/event name/i).fill('Admin Created Summit');
    await createDialog.getByLabel(/venue/i).fill('Hyderabad Tech Center');
    await createDialog.getByLabel(/description/i).fill('Created via Playwright E2E');
    await createDialog.getByLabel(/date & time/i).fill('2027-11-15T10:00');
    await createDialog.getByLabel(/ticket price/i).fill('85');
    await createDialog.getByLabel(/total seats/i).fill('100');
    await createDialog.getByRole('button', { name: /create event/i }).click();

    await expect(
      page.getByRole('table').getByText('Admin Created Summit', { exact: true }),
    ).toBeVisible();

    // 4. Verify the event appears in public listing
    await page.getByRole('navigation').getByRole('link', { name: 'Events', exact: true }).click();
    await expect(page.getByText('Admin Created Summit', { exact: true })).toBeVisible();

    // Return to admin dashboard
    await page
      .getByRole('navigation')
      .getByRole('link', { name: /admin dashboard/i })
      .click();

    // 5. Update the event
    await page.getByRole('button', { name: 'Edit Admin Created Summit' }).click();
    const editDialog = page.getByRole('dialog');
    await editDialog.getByLabel(/event name/i).fill('Admin Updated Summit');
    await editDialog.getByLabel(/ticket price/i).fill('95');
    await editDialog.getByRole('button', { name: /update event/i }).click();
    await expect(
      page.getByRole('table').getByText('Admin Updated Summit', { exact: true }),
    ).toBeVisible();

    // 6. Add additional seats
    await page.getByRole('button', { name: 'Add seats to Admin Updated Summit' }).click();
    const seatsDialog = page.getByRole('dialog');
    await seatsDialog.getByLabel(/additional seats/i).fill('25');
    await seatsDialog.getByRole('button', { name: /^add seats$/i }).click();

    // 7. Verify updated seat count (125 / 125)
    await expect(page.getByRole('table').getByText('125 / 125', { exact: true })).toBeVisible();

    // 8a. Delete unbooked event -> permanently removed
    await page.getByRole('button', { name: 'Delete Admin Updated Summit' }).click();
    await expect(
      page.getByRole('table').getByText('Admin Updated Summit', { exact: true }),
    ).not.toBeVisible();

    // 8b. Create a booking on E2E Craftsmanship Live, then delete -> safely archived preserving booking
    const loginRes = await request.post('http://127.0.0.1:4000/api/auth/login', {
      data: { email: seed.userEmail, password: seed.userPassword },
    });
    const userToken = (await loginRes.json()).data.accessToken as string;
    const bookRes = await request.post(
      `http://127.0.0.1:4000/api/events/${seed.upcomingEventId}/book`,
      {
        headers: { Authorization: `Bearer ${userToken}` },
        data: { tickets: 1 },
      },
    );
    expect(bookRes.status()).toBe(201);

    await page.getByRole('button', { name: 'Delete E2E Craftsmanship Live' }).click();
    await expect(
      page.getByRole('table').getByText('E2E Craftsmanship Live', { exact: true }),
    ).not.toBeVisible();

    // Verify archived event is excluded from public listing while booking persists in DB
    await page.getByRole('navigation').getByRole('link', { name: 'Events', exact: true }).click();
    await expect(page.getByText('E2E Craftsmanship Live', { exact: true })).not.toBeVisible();
    const persistedBookings = await e2ePrisma.booking.count({
      where: { eventId: seed.upcomingEventId },
    });
    expect(persistedBookings).toBe(1);
  });

  test('Workflow 3: Invalid operations, authorization boundaries, and edge cases', async ({
    page,
    request,
  }) => {
    // 1. Attempt booking without authentication (UI redirects to /login; API returns 401)
    await page.goto('/');
    await page.getByRole('button', { name: 'Book Now' }).first().click();
    await expect(page).toHaveURL(/\/login$/);

    const unauthBook = await request.post(
      `http://127.0.0.1:4000/api/events/${seed.upcomingEventId}/book`,
      { data: { tickets: 1 } },
    );
    expect(unauthBook.status()).toBe(401);

    // Log in as regular USER via UI
    await page.getByLabel(/email address/i).fill(seed.userEmail);
    await page.getByLabel(/password/i).fill(seed.userPassword);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('banner').getByText('E2E Attendee', { exact: true })).toBeVisible();

    // 7. Attempt ADMIN operations as regular USER (UI blocks /admin; API returns 403)
    await page.goto('/admin');
    await expect(page.getByText(/administrator access required/i)).toBeVisible();

    // Obtain tokens for API invalid-operation assertions
    const userLoginRes = await request.post('http://127.0.0.1:4000/api/auth/login', {
      data: { email: seed.userEmail, password: seed.userPassword },
    });
    const userToken = (await userLoginRes.json()).data.accessToken as string;

    const otherLoginRes = await request.post('http://127.0.0.1:4000/api/auth/login', {
      data: { email: seed.otherUserEmail, password: seed.otherUserPassword },
    });
    const otherToken = (await otherLoginRes.json()).data.accessToken as string;

    const adminLoginRes = await request.post('http://127.0.0.1:4000/api/auth/login', {
      data: { email: seed.adminEmail, password: seed.adminPassword },
    });
    const adminToken = (await adminLoginRes.json()).data.accessToken as string;

    const nonAdminCreate = await request.post('http://127.0.0.1:4000/api/events', {
      headers: { Authorization: `Bearer ${userToken}` },
      data: {
        eventCode: 'EVT-FORBIDDEN',
        name: 'Forbidden Event',
        description: 'Should fail',
        venue: 'Nowhere',
        category: 'Tech',
        dateTime: '2027-10-10T10:00:00.000Z',
        ticketPrice: 10,
        totalSeats: 10,
      },
    });
    expect(nonAdminCreate.status()).toBe(403);

    // 2. Attempt booking more tickets than available (and sold-out event)
    const overbookRes = await request.post(
      `http://127.0.0.1:4000/api/events/${seed.upcomingEventId}/book`,
      {
        headers: { Authorization: `Bearer ${userToken}` },
        data: { tickets: 99 },
      },
    );
    expect(overbookRes.status()).toBe(409);

    const soldOutBookRes = await request.post(
      `http://127.0.0.1:4000/api/events/${seed.soldOutEventId}/book`,
      {
        headers: { Authorization: `Bearer ${userToken}` },
        data: { tickets: 1 },
      },
    );
    expect(soldOutBookRes.status()).toBe(409);

    // 3. Attempt duplicate event creation (via API)
    const dupCodeRes = await request.post('http://127.0.0.1:4000/api/events', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        eventCode: 'EVT-E2E-CONF',
        name: 'Duplicate Code',
        description: 'Should fail',
        venue: 'Hall',
        category: 'Technology',
        dateTime: '2027-10-10T10:00:00.000Z',
        ticketPrice: 50,
        totalSeats: 20,
      },
    });
    expect(dupCodeRes.status()).toBe(409);

    // Create a booking for USER to test 4, 5, and 6
    const createBookRes = await request.post(
      `http://127.0.0.1:4000/api/events/${seed.upcomingEventId}/book`,
      {
        headers: { Authorization: `Bearer ${userToken}` },
        data: { tickets: 2 },
      },
    );
    expect(createBookRes.status()).toBe(201);
    const bookingId = (await createBookRes.json()).data.id as string;

    // 4. Attempt cancellation by another user -> 403
    const otherCancelRes = await request.post(
      `http://127.0.0.1:4000/api/bookings/${bookingId}/cancel`,
      { headers: { Authorization: `Bearer ${otherToken}` } },
    );
    expect(otherCancelRes.status()).toBe(403);

    // 5. Cancel once (200), then attempt repeated cancellation (409)
    const firstCancel = await request.post(
      `http://127.0.0.1:4000/api/bookings/${bookingId}/cancel`,
      { headers: { Authorization: `Bearer ${userToken}` } },
    );
    expect(firstCancel.status()).toBe(200);

    const repeatCancel = await request.post(
      `http://127.0.0.1:4000/api/bookings/${bookingId}/cancel`,
      { headers: { Authorization: `Bearer ${userToken}` } },
    );
    expect(repeatCancel.status()).toBe(409);

    // 6. Attempt cancellation after the event starts -> 400 (and UI shows Event already started)
    const startedCancel = await request.post(
      `http://127.0.0.1:4000/api/bookings/${seed.startedBookingId}/cancel`,
      { headers: { Authorization: `Bearer ${userToken}` } },
    );
    expect(startedCancel.status()).toBe(400);

    await page.goto('/bookings');
    await expect(page.getByText('Already Started Workshop', { exact: true })).toBeVisible();
    await expect(page.getByText('Event already started', { exact: true })).toBeVisible();
  });
});

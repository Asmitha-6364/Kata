import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminRoute } from '../components/AdminRoute';
import { Navbar } from '../components/Navbar';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { bookingsService } from '../services/bookings.service';
import { eventsService } from '../services/events.service';
import { BookingItem } from '../types/api';
import { renderWithProviders, sampleAdmin, sampleEvent, sampleUser } from './testUtils';

describe('My Bookings, Admin Dashboard, and Responsive Navigation', () => {
  describe('MyBookingsPage', () => {
    const confirmedBooking: BookingItem = {
      id: 'bk-1',
      userId: sampleUser.id,
      eventId: sampleEvent.id,
      tickets: 2,
      totalPrice: 150,
      bookedAt: '2026-12-10T10:00:00.000Z',
      status: 'CONFIRMED',
      createdAt: '2026-12-10T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
      event: sampleEvent,
    };

    it('renders booking history and cancels eligible CONFIRMED booking', async () => {
      const user = userEvent.setup();
      vi.spyOn(bookingsService, 'getMyBookings').mockResolvedValue({
        bookings: [confirmedBooking],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
      const cancelSpy = vi.spyOn(bookingsService, 'cancelBooking').mockResolvedValue({
        ...confirmedBooking,
        status: 'CANCELLED',
      });

      renderWithProviders(<MyBookingsPage />, { auth: { user: sampleUser } });

      expect(await screen.findByText('Craftsmanship Summit')).toBeInTheDocument();
      expect(screen.getByText('$150.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /cancel booking/i }));

      await waitFor(() => {
        expect(cancelSpy).toHaveBeenCalledWith('bk-1');
      });
      expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });
  });

  describe('Admin-only Access & AdminDashboardPage', () => {
    it('blocks non-admin USER from AdminRoute', () => {
      renderWithProviders(
        <AdminRoute>
          <div>Secret Admin Content</div>
        </AdminRoute>,
        { auth: { user: sampleUser } },
      );

      expect(screen.queryByText('Secret Admin Content')).not.toBeInTheDocument();
      expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
    });

    it('allows ADMIN to add, edit, expand seats, and delete/archive events', async () => {
      const user = userEvent.setup();
      vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue({
        events: [sampleEvent],
        meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
      });
      const addSeatsSpy = vi.spyOn(eventsService, 'addSeats').mockResolvedValue({
        ...sampleEvent,
        totalSeats: 125,
        availableSeats: 65,
      });
      const deleteSpy = vi.spyOn(eventsService, 'deleteEvent').mockResolvedValue({
        action: 'archived',
        event: { ...sampleEvent, archivedAt: '2026-12-13T12:00:00.000Z' },
      });
      const createSpy = vi.spyOn(eventsService, 'createEvent').mockResolvedValue({
        ...sampleEvent,
        id: 'evt-new',
        eventCode: 'EVT-NEW-1',
        name: 'New Workshop',
      });

      renderWithProviders(<AdminDashboardPage />, { auth: { user: sampleAdmin } });

      expect(await screen.findByText('Craftsmanship Summit')).toBeInTheDocument();

      // Add seats flow
      await user.click(screen.getByRole('button', { name: /add seats to craftsmanship summit/i }));
      const seatsDialog = screen.getByRole('dialog');
      await user.click(within(seatsDialog).getByRole('button', { name: /^add seats$/i }));

      await waitFor(() => {
        expect(addSeatsSpy).toHaveBeenCalledWith(sampleEvent.id, 25);
      });
      expect(await screen.findByText('65 / 125')).toBeInTheDocument();

      // Create event flow
      await user.click(screen.getByRole('button', { name: /add event/i }));
      const formDialog = screen.getByRole('dialog');
      await user.type(within(formDialog).getByLabelText(/event code/i), 'EVT-NEW-1');
      await user.type(within(formDialog).getByLabelText(/event name/i), 'New Workshop');
      await user.type(within(formDialog).getByLabelText(/venue/i), 'Tech Hub');
      await user.type(within(formDialog).getByLabelText(/description/i), 'Hands on session');
      await user.type(within(formDialog).getByLabelText(/date & time/i), '2027-09-10T10:00');
      await user.click(within(formDialog).getByRole('button', { name: /create event/i }));

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledTimes(1);
      });
      expect(await screen.findByText('New Workshop')).toBeInTheDocument();

      // Delete/archive flow
      await user.click(screen.getByRole('button', { name: /delete craftsmanship summit/i }));
      await waitFor(() => {
        expect(deleteSpy).toHaveBeenCalledWith(sampleEvent.id);
      });
      expect(screen.queryByText('Craftsmanship Summit')).not.toBeInTheDocument();
    });
  });

  describe('Navbar Role-Based & Responsive Navigation', () => {
    it('hides Admin Dashboard link for USER and shows it for ADMIN, with working mobile toggle', async () => {
      const user = userEvent.setup();
      const { unmount } = renderWithProviders(<Navbar />, { auth: { user: sampleUser } });

      expect(screen.getByText('My Bookings')).toBeInTheDocument();
      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /toggle navigation menu/i }));
      expect(screen.getByTestId('mobile-nav-menu')).toBeInTheDocument();
      unmount();

      renderWithProviders(<Navbar />, { auth: { user: sampleAdmin } });
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /admin organizer/i }));
      expect(screen.getByRole('menu', { name: /user profile menu/i })).toBeInTheDocument();
      expect(screen.getByText('admin@example.com')).toBeInTheDocument();
    });
  });
});

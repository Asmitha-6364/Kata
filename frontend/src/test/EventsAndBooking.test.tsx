import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { EventsPage } from '../pages/EventsPage';
import { bookingsService } from '../services/bookings.service';
import { eventsService } from '../services/events.service';
import { renderWithProviders, sampleEvent, sampleUser } from './testUtils';

describe('Events Discovery, Search, Filtering, and Booking Flows', () => {
  it('renders upcoming events and supports pagination', async () => {
    const user = userEvent.setup();
    const listSpy = vi
      .spyOn(eventsService, 'getUpcomingEvents')
      .mockResolvedValueOnce({
        events: [sampleEvent],
        meta: { page: 1, limit: 9, total: 12, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        events: [{ ...sampleEvent, id: 'evt-2', name: 'Jazz Evening', eventCode: 'EVT-JAZZ' }],
        meta: { page: 2, limit: 9, total: 12, totalPages: 2 },
      });

    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Craftsmanship Summit')).toBeInTheDocument();
    expect(screen.getByText(/40 of 100 seats available/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(await screen.findByText('Jazz Evening')).toBeInTheDocument();
    expect(listSpy).toHaveBeenNthCalledWith(2, 2, 9);
  });

  it('searches events by name/venue and filters by category, date, and price', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue({
      events: [sampleEvent],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });
    const searchSpy = vi.spyOn(eventsService, 'searchEvents').mockResolvedValue({
      events: [{ ...sampleEvent, name: 'Midnight Jazz', category: 'Music', ticketPrice: 65 }],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderWithProviders(<EventsPage />);
    await screen.findByText('Craftsmanship Summit');

    await user.type(screen.getByLabelText(/search by event name/i), 'Jazz');
    await user.type(screen.getByLabelText(/search by venue/i), 'Opera');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Jazz',
          venue: 'Opera',
        }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Music' }));
    await user.type(screen.getByLabelText(/min price/i), '40');
    await user.type(screen.getByLabelText(/max price/i), '100');

    await waitFor(() => {
      expect(searchSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category: 'Music',
          minPrice: 40,
          maxPrice: 100,
        }),
      );
    });
  });

  it('disables Book Now when event is sold out or already started', async () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue({
      events: [
        { ...sampleEvent, id: 'sold-out', name: 'Sold Out Show', availableSeats: 0 },
        {
          ...sampleEvent,
          id: 'started',
          name: 'Started Show',
          dateTime: '2020-01-01T10:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 9, total: 2, totalPages: 1 },
    });

    renderWithProviders(<EventsPage />, { auth: { user: sampleUser } });

    await screen.findByText('Sold Out Show');
    const soldOutBtn = screen.getByRole('button', { name: 'Sold Out' });
    const startedBtn = screen.getByRole('button', { name: 'Started' });

    expect(soldOutBtn).toBeDisabled();
    expect(startedBtn).toBeDisabled();
  });

  it('completes booking from modal and updates available seats on success', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue({
      events: [sampleEvent],
      meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });
    const bookSpy = vi.spyOn(bookingsService, 'bookTickets').mockResolvedValue({
      id: 'booking-99',
      userId: sampleUser.id,
      eventId: sampleEvent.id,
      tickets: 2,
      totalPrice: 150,
      bookedAt: '2026-12-13T12:00:00.000Z',
      status: 'CONFIRMED',
      createdAt: '2026-12-13T12:00:00.000Z',
      updatedAt: '2026-12-13T12:00:00.000Z',
      event: { ...sampleEvent, availableSeats: 38 },
    });

    renderWithProviders(<EventsPage />, { auth: { user: sampleUser } });
    await screen.findByText('Craftsmanship Summit');

    await user.click(screen.getByRole('button', { name: 'Book Now' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase ticket quantity/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith(sampleEvent.id, 2);
    });
    expect(await screen.findByText(/38 of 100 seats available/i)).toBeInTheDocument();
  });

  it('shows booking failure message on EventDetailsPage when API rejects booking', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsService, 'getEventById').mockResolvedValue(sampleEvent);
    vi.spyOn(bookingsService, 'bookTickets').mockRejectedValue(
      new Error('Insufficient seats available for this event'),
    );

    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailsPage />} />
      </Routes>,
      {
        route: `/events/${sampleEvent.id}`,
        auth: { user: sampleUser },
      },
    );

    await screen.findByRole('heading', { name: 'Craftsmanship Summit' });
    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(
      await screen.findByText(/insufficient seats available for this event/i),
    ).toBeInTheDocument();
  });
});

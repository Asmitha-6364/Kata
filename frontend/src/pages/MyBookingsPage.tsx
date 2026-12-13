import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useToast } from '../hooks/useToast';
import { bookingsService } from '../services/bookings.service';
import { BookingItem, BookingStatus } from '../types/api';
import {
  extractApiErrorMessage,
  formatCurrency,
  formatEventDateTime,
  formatShortDate,
  hasEventStarted,
} from '../utils/format';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await bookingsService.getMyBookings(
        statusFilter === 'ALL' ? undefined : { status: statusFilter },
      );
      setBookings(response.bookings);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: BookingItem) => {
    setCancellingId(booking.id);
    try {
      const updated = await bookingsService.cancelBooking(booking.id);
      setBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast({
        type: 'success',
        title: 'Booking cancelled',
        message: `Released ${booking.tickets} seat(s) for ${booking.event.name}.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cancellation failed',
        message: extractApiErrorMessage(err, 'Could not cancel booking.'),
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your ticket reservations, total prices, and cancellation eligibility.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <LoadingSpinner label="Loading your reservations..." size="lg" />
        ) : error ? (
          <ErrorMessage
            title="Unable to load bookings"
            message={error}
            onRetry={() => void loadBookings()}
          />
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore upcoming events and reserve your seats.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const eventStarted = hasEventStarted(booking.event.dateTime);
              const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

              return (
                <article
                  key={booking.id}
                  className={`flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 border-l-4 bg-white p-6 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center ${
                    booking.status === 'CONFIRMED' ? 'border-l-emerald-500' : 'border-l-slate-300'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {booking.event.eventCode}
                      </span>
                      <span className="text-xs text-slate-500">
                        Booked {formatShortDate(booking.bookedAt)}
                      </span>
                    </div>

                    <Link
                      to={`/events/${booking.event.id}`}
                      className="block font-display text-lg font-bold text-slate-900 transition hover:text-indigo-600"
                    >
                      {booking.event.name}
                    </Link>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                        {formatEventDateTime(booking.event.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                        {booking.event.venue}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500">
                        {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </p>
                      <p className="font-display text-xl font-bold tabular-nums text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => void handleCancel(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    ) : booking.status === 'CONFIRMED' && eventStarted ? (
                      <span className="text-xs font-medium text-slate-400">
                        Event already started
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

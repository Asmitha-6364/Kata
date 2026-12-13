import { ArrowLeft, Calendar, CheckCircle2, MapPin, Minus, Plus, Ticket } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { bookingsService } from '../services/bookings.service';
import { eventsService } from '../services/events.service';
import { BookingItem, EventItem } from '../types/api';
import { getEventImageSrc } from '../utils/eventArtwork';
import {
  extractApiErrorMessage,
  formatCurrency,
  formatEventDateTime,
  hasEventStarted,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);

    try {
      const data = await eventsService.getEventById(id);
      setEvent(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load event details.'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <LoadingSpinner label="Loading event details..." size="lg" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all events
        </Link>
        <ErrorMessage
          title="Event unavailable"
          message={error ?? 'This event could not be found.'}
          onRetry={() => void loadEvent()}
        />
      </div>
    );
  }

  const started = hasEventStarted(event.dateTime);
  const soldOut = event.availableSeats <= 0;
  const unavailable = started || soldOut;
  const maxSelectable = Math.max(1, event.availableSeats);

  const updateTickets = (next: number) => {
    if (!Number.isInteger(next)) return;
    setTickets(Math.min(maxSelectable, Math.max(1, next)));
  };

  const handleBookSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (tickets < 1 || tickets > event.availableSeats || !Number.isInteger(tickets)) {
      setBookingError(`Select between 1 and ${event.availableSeats} whole tickets.`);
      return;
    }

    setIsBooking(true);
    setBookingError(null);
    try {
      const booking = await bookingsService.bookTickets(event.id, tickets);
      setConfirmedBooking(booking);
      setEvent((prev) => (prev ? { ...prev, availableSeats: booking.event.availableSeats } : prev));
      setTickets(1);
      showToast({
        type: 'success',
        title: 'Tickets booked!',
        message: `Reserved ${booking.tickets} ticket(s) for ${event.name}.`,
      });
    } catch (err) {
      setBookingError(extractApiErrorMessage(err, 'Unable to book tickets.'));
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Events
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Event Info */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="aspect-[16/8] overflow-hidden">
              <img
                src={getEventImageSrc(event)}
                alt={event.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  {event.category}
                </span>
                <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
                {started ? (
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Event Started
                  </span>
                ) : soldOut ? (
                  <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Sold Out
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {event.availableSeats} seats open
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {event.name}
              </h1>

              <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Date & Time
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {formatEventDateTime(event.dateTime)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Venue
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-bold text-slate-900">About This Event</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Ticket Reservation Sidebar */}
        <aside className="space-y-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Ticket Price
                </p>
                <p className="mt-0.5 font-display text-3xl font-extrabold tabular-nums text-slate-900">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <div className="text-right">
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                  <Ticket className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  {event.availableSeats} / {event.totalSeats}
                </p>
                <p className="text-[11px] text-slate-500">seats remaining</p>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  soldOut
                    ? 'bg-rose-500'
                    : event.availableSeats <= 10
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{
                  width: `${
                    event.totalSeats > 0
                      ? Math.max(
                          0,
                          Math.min(
                            100,
                            Math.round((event.availableSeats / event.totalSeats) * 100),
                          ),
                        )
                      : 0
                  }%`,
                }}
              />
            </div>

            {confirmedBooking ? (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-bold">Booking Confirmed</p>
                    <p className="mt-1 text-xs text-emerald-800">
                      Reserved {confirmedBooking.tickets} ticket(s) for{' '}
                      {formatCurrency(confirmedBooking.totalPrice)}.
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-emerald-700">
                      ID: {confirmedBooking.id}
                    </p>
                    <Link
                      to="/bookings"
                      className="mt-3 inline-flex text-xs font-semibold text-emerald-800 underline hover:text-emerald-950"
                    >
                      View in My Bookings
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleBookSubmit} className="mt-5 space-y-5">
              {bookingError ? (
                <ErrorMessage title="Could not complete booking" message={bookingError} />
              ) : null}

              <div>
                <label
                  htmlFor="details-ticket-qty"
                  className="block text-sm font-medium text-slate-700"
                >
                  Select Quantity
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={unavailable || tickets <= 1 || isBooking}
                    onClick={() => updateTickets(tickets - 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <input
                    id="details-ticket-qty"
                    type="number"
                    min={1}
                    max={maxSelectable}
                    step={1}
                    disabled={unavailable || isBooking}
                    value={tickets}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) updateTickets(Math.trunc(val));
                    }}
                    className="w-20 rounded-lg border border-slate-300 py-2 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
                  />

                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={unavailable || tickets >= event.availableSeats || isBooking}
                    onClick={() => updateTickets(tickets + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                <span className="font-medium text-slate-600">Total</span>
                <span className="font-display text-xl font-bold tabular-nums text-slate-900">
                  {formatCurrency(event.ticketPrice * tickets)}
                </span>
              </div>

              {isAuthenticated ? (
                <button
                  type="submit"
                  disabled={unavailable || isBooking}
                  className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {started
                    ? 'Event Has Started'
                    : soldOut
                      ? 'Sold Out'
                      : isBooking
                        ? 'Booking...'
                        : 'Book Tickets'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={unavailable}
                  onClick={() => navigate('/login', { state: { from: location } })}
                  className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {started ? 'Event Has Started' : soldOut ? 'Sold Out' : 'Sign In to Book Tickets'}
                </button>
              )}
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}

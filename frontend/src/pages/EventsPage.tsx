import {
  ArrowDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookingModal } from '../components/BookingModal';
import { EventGrid } from '../components/EventGrid';
import { EventFilterState, FilterPanel } from '../components/FilterPanel';
import { SearchBar } from '../components/SearchBar';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { eventsService } from '../services/events.service';
import { BookingItem, EventItem, PaginationMeta } from '../types/api';
import { extractApiErrorMessage } from '../utils/format';

const INITIAL_FILTERS: EventFilterState = {
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  sortBy: 'dateTime',
  sortOrder: 'asc',
};

export function EventsPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [nameInput, setNameInput] = useState('');
  const [venueInput, setVenueInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState({ name: '', venue: '' });
  const [filters, setFilters] = useState<EventFilterState>(INITIAL_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const hasActiveSearchOrFilter = useMemo(() => {
    return Boolean(
      submittedSearch.name ||
      submittedSearch.venue ||
      filters.category ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.sortBy !== 'dateTime' ||
      filters.sortOrder !== 'asc',
    );
  }, [submittedSearch, filters]);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = hasActiveSearchOrFilter
        ? await eventsService.searchEvents({
            name: submittedSearch.name || undefined,
            venue: submittedSearch.venue || undefined,
            category: filters.category || undefined,
            startDate: filters.startDate ? `${filters.startDate}T00:00:00.000Z` : undefined,
            endDate: filters.endDate ? `${filters.endDate}T23:59:59.999Z` : undefined,
            minPrice: filters.minPrice !== '' ? Number(filters.minPrice) : undefined,
            maxPrice: filters.maxPrice !== '' ? Number(filters.maxPrice) : undefined,
            sortBy: filters.sortBy,
            sortOrder: filters.sortOrder,
            page,
            limit: 9,
          })
        : await eventsService.getUpcomingEvents(page, 9);

      setEvents(response.events);
      setMeta(response.meta);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch upcoming events.'));
    } finally {
      setIsLoading(false);
    }
  }, [hasActiveSearchOrFilter, submittedSearch, filters, page]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const handleFilterChange = (next: Partial<EventFilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  };

  const handleSearchSubmit = () => {
    setSubmittedSearch({ name: nameInput.trim(), venue: venueInput.trim() });
    setPage(1);
  };

  const handleClearSearch = () => {
    setNameInput('');
    setVenueInput('');
    setSubmittedSearch({ name: '', venue: '' });
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleBookClick = (event: EventItem) => {
    if (!isAuthenticated) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Please sign in to reserve your tickets.',
      });
      navigate('/login', { state: { from: location } });
      return;
    }
    setSelectedEvent(event);
  };

  const handleBookingSuccess = (booking: BookingItem) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === booking.eventId
          ? { ...item, availableSeats: booking.event.availableSeats }
          : item,
      ),
    );
    setSelectedEvent(null);
    showToast({
      type: 'success',
      title: 'Booking confirmed!',
      message: `Reserved ${booking.tickets} ticket(s) for ${booking.event.name}.`,
    });
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.32),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,0.16),transparent_45%)]"
        />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Curated Live Experiences
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Discover unforgettable events &amp; reserve seats in seconds.
            </h1>
            <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
              Concerts, tech summits, hands-on workshops, and live performances—backed by real-time
              seat availability and atomic reservations.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#events-discovery"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Explore Events
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              {isAuthenticated ? (
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
                >
                  View My Tickets
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
                >
                  Create Free Account
                </Link>
              )}
            </div>

            <div className="mt-8 flex flex-wrap gap-6 text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-400" aria-hidden="true" />
                Instant booking confirmation
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Zero double-booking guarantee
              </span>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-md">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Live Platform Overview
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
                  <Calendar className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                  <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-white">
                    {meta.total}
                  </p>
                  <p className="text-xs text-slate-400">Active upcoming events</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
                  <Ticket className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                  <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-white">
                    {events.reduce((sum, item) => sum + item.availableSeats, 0)}
                  </p>
                  <p className="text-xs text-slate-400">Open seats on this page</p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-300">
                Every reservation runs in an atomic PostgreSQL transaction—locking seat inventory
                and preserving your original ticket price.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery & Filtering */}
      <section
        id="events-discovery"
        className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8"
      >
        <SearchBar
          nameQuery={nameInput}
          venueQuery={venueInput}
          onNameChange={setNameInput}
          onVenueChange={setVenueInput}
          onSubmit={handleSearchSubmit}
          onClear={handleClearSearch}
        />

        <FilterPanel filters={filters} onChange={handleFilterChange} onReset={handleResetFilters} />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {hasActiveSearchOrFilter ? 'Search Results' : 'Upcoming Events'}
          </h2>
          {!isLoading && !error ? (
            <p className="text-sm text-slate-500">
              Showing <span className="font-semibold text-slate-800">{events.length}</span> of{' '}
              <span className="font-semibold text-slate-800">{meta.total}</span> events
            </p>
          ) : null}
        </div>

        <EventGrid
          events={events}
          isLoading={isLoading}
          error={error}
          onRetry={() => void fetchEvents()}
          onBookClick={handleBookClick}
        />

        {/* Pagination */}
        {meta.totalPages > 1 && !isLoading ? (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <span className="text-sm font-medium text-slate-600 tabular-nums">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      <BookingModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onSuccess={handleBookingSuccess}
      />
    </div>
  );
}

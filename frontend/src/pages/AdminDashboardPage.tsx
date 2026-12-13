import {
  AlertTriangle,
  Calendar,
  Edit3,
  Layers,
  Plus,
  PlusCircle,
  Search,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AddSeatsModal } from '../features/admin/AddSeatsModal';
import { EventFormModal } from '../features/admin/EventFormModal';
import { useToast } from '../hooks/useToast';
import { eventsService } from '../services/events.service';
import { EventItem, EventMutationPayload } from '../types/api';
import { extractApiErrorMessage, formatCurrency, formatShortDate } from '../utils/format';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tableQuery, setTableQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventsService.getUpcomingEvents(1, 50);
      setEvents(response.events);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load events for management.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const stats = useMemo(() => {
    const totalCapacity = events.reduce((acc, item) => acc + item.totalSeats, 0);
    const totalAvailable = events.reduce((acc, item) => acc + item.availableSeats, 0);
    const soldOutCount = events.filter((item) => item.availableSeats === 0).length;
    return { totalCapacity, totalAvailable, soldOutCount };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.eventCode.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [events, tableQuery]);

  const handleSaveEvent = async (payload: EventMutationPayload, existingId?: string) => {
    try {
      if (existingId) {
        const updated = await eventsService.updateEvent(existingId, payload);
        setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        showToast({
          type: 'success',
          title: 'Event updated',
          message: `${updated.name} changes saved.`,
        });
      } else {
        const created = await eventsService.createEvent(payload);
        setEvents((prev) => [created, ...prev]);
        showToast({
          type: 'success',
          title: 'Event created',
          message: `${created.name} is now live.`,
        });
      }
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to save event.');
      showToast({ type: 'error', title: 'Save failed', message: msg });
      throw new Error(msg);
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    try {
      const updated = await eventsService.addSeats(eventId, seats);
      setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast({
        type: 'success',
        title: 'Seats added',
        message: `Added ${seats} seats to ${updated.name}.`,
      });
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to add seats.');
      showToast({ type: 'error', title: 'Seat update failed', message: msg });
      throw new Error(msg);
    }
  };

  const handleDeleteEvent = async (event: EventItem) => {
    setDeletingId(event.id);
    try {
      const result = await eventsService.deleteEvent(event.id);
      setEvents((prev) => prev.filter((item) => item.id !== event.id));
      showToast({
        type: 'success',
        title: result.action === 'archived' ? 'Event archived' : 'Event deleted',
        message:
          result.action === 'archived'
            ? `${event.name} was archived to preserve booking history.`
            : `${event.name} was permanently removed.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete failed',
        message: extractApiErrorMessage(err, 'Unable to delete event.'),
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, update, expand capacity, and safely manage upcoming events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Event
        </button>
      </div>

      {/* Overview cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Upcoming Events
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
              {events.length}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Capacity
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
              {stats.totalCapacity}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Available Seats
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-emerald-600">
              {stats.totalAvailable}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sold Out
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-rose-600">
              {stats.soldOutCount}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Management table */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Event Management</h2>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter management table"
              placeholder="Filter by name, code, or venue..."
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        {isLoading ? (
          <LoadingSpinner label="Loading event management table..." size="lg" />
        ) : error ? (
          <ErrorMessage
            title="Unable to load events"
            message={error}
            onRetry={() => void loadEvents()}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEvents.map((event) => {
                    const seatPct =
                      event.totalSeats > 0
                        ? Math.round((event.availableSeats / event.totalSeats) * 100)
                        : 0;

                    return (
                      <tr key={event.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">{event.name}</p>
                          <p className="text-xs text-slate-500">
                            {event.eventCode} · {event.venue}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                            {event.category}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          {formatShortDate(event.dateTime)}
                        </td>
                        <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">
                          {formatCurrency(event.ticketPrice)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="w-28 space-y-1">
                            <p className="text-xs font-semibold tabular-nums text-slate-700">
                              {event.availableSeats} / {event.totalSeats}
                            </p>
                            <div
                              aria-hidden="true"
                              className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                            >
                              <div
                                className={`h-full rounded-full ${
                                  event.availableSeats === 0
                                    ? 'bg-rose-400'
                                    : event.availableSeats <= 10
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                }`}
                                style={{ width: `${seatPct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSeatsTarget(event)}
                              aria-label={`Add seats to ${event.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Seats
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEvent(event);
                                setFormOpen(true);
                              }}
                              aria-label={`Edit ${event.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === event.id}
                              onClick={() => void handleDeleteEvent(event)}
                              aria-label={`Delete ${event.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredEvents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <p className="text-sm font-medium text-slate-700">
                          {tableQuery
                            ? 'No events match your table filter.'
                            : 'No upcoming events found.'}
                        </p>
                        {!tableQuery ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(null);
                              setFormOpen(true);
                            }}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Create your first event
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <EventFormModal
        isOpen={formOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsTarget}
        onClose={() => setSeatsTarget(null)}
        onSubmit={handleAddSeats}
      />
    </section>
  );
}

import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../types/api';
import { getEventImageSrc } from '../utils/eventArtwork';
import { formatCurrency, formatEventDateTime, hasEventStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const started = hasEventStarted(event.dateTime);
  const soldOut = event.availableSeats <= 0;
  const lowSeats = !soldOut && !started && event.availableSeats <= 10;
  const unavailable = started || soldOut;
  const seatPercent =
    event.totalSeats > 0
      ? Math.max(0, Math.min(100, Math.round((event.availableSeats / event.totalSeats) * 100)))
      : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg">
      <Link to={`/events/${event.id}`} className="relative block aspect-[16/9] overflow-hidden">
        <img
          src={getEventImageSrc(event)}
          alt={event.name}
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
            unavailable ? 'grayscale-[30%] opacity-90' : ''
          }`}
        />
        <div className="absolute right-3 top-3">
          {started ? (
            <span className="rounded-full bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-slate-100 backdrop-blur">
              Event Started
            </span>
          ) : soldOut ? (
            <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Sold Out
            </span>
          ) : lowSeats ? (
            <span className="rounded-full bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Only {event.availableSeats} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Available
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500">{event.eventCode}</span>
        </div>

        <Link
          to={`/events/${event.id}`}
          className="mt-2.5 line-clamp-2 font-display text-lg font-bold tracking-tight text-slate-900 transition hover:text-indigo-600"
        >
          {event.name}
        </Link>

        <div className="mt-3 space-y-2 text-xs text-slate-600">
          <p className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
            <span>{formatEventDateTime(event.dateTime)}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </p>
          <div className="space-y-1 pt-0.5">
            <p className="flex items-center gap-2">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
              <span className="tabular-nums font-medium text-slate-700">
                {event.availableSeats} of {event.totalSeats} seats available
              </span>
            </p>
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  soldOut ? 'bg-rose-400' : lowSeats ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="pt-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Ticket Price
            </span>
            <span className="font-display text-lg font-bold tabular-nums text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Link
              to={`/events/${event.id}`}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              Details
            </Link>
            <button
              type="button"
              disabled={unavailable}
              onClick={() => onBookClick(event)}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
            >
              {soldOut ? 'Sold Out' : started ? 'Started' : 'Book Now'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

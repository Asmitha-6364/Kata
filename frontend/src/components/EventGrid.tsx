import { CalendarX2 } from 'lucide-react';
import { EventItem } from '../types/api';
import { ErrorMessage } from './ErrorMessage';
import { EventCard } from './EventCard';

interface EventGridProps {
  events: EventItem[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  onBookClick: (event: EventItem) => void;
}

function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="aspect-[16/9] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="space-y-2 pt-1">
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="h-6 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function EventGrid({ events, isLoading, error, onRetry, onBookClick }: EventGridProps) {
  if (isLoading) {
    return (
      <div role="status" aria-live="polite" aria-label="Loading upcoming events">
        <span className="sr-only">Loading upcoming events...</span>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorMessage title="Unable to load events" message={error} onRetry={onRetry} />;
  }

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <CalendarX2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">No matching events found</h3>
        <p className="mt-1 text-sm text-slate-600">
          Try clearing filters or adjusting your search criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} event={event} onBookClick={onBookClick} />
      ))}
    </div>
  );
}

import { CalendarX2 } from 'lucide-react';
import { EventItem } from '../types/api';
import { ErrorMessage } from './ErrorMessage';
import { EventCard } from './EventCard';
import { LoadingSpinner } from './LoadingSpinner';

interface EventGridProps {
  events: EventItem[];
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  onBookClick: (event: EventItem) => void;
}

export function EventGrid({ events, isLoading, error, onRetry, onBookClick }: EventGridProps) {
  if (isLoading) {
    return <LoadingSpinner label="Loading upcoming events..." size="lg" />;
  }

  if (error) {
    return <ErrorMessage title="Unable to load events" message={error} onRetry={onRetry} />;
  }

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <CalendarX2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">No matching events found</h3>
        <p className="mt-1 text-sm text-slate-500">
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

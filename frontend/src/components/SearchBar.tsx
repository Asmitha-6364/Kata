import { Search, X } from 'lucide-react';
import { FormEvent } from 'react';

interface SearchBarProps {
  nameQuery: string;
  venueQuery: string;
  onNameChange: (value: string) => void;
  onVenueChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function SearchBar({
  nameQuery,
  venueQuery,
  onNameChange,
  onVenueChange,
  onSubmit,
  onClear,
}: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const hasText = Boolean(nameQuery || venueQuery);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search by event name"
          placeholder="Search events by name..."
          value={nameQuery}
          onChange={(e) => onNameChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <div className="relative flex-1">
        <input
          type="search"
          aria-label="Search by venue"
          placeholder="Filter by venue or city..."
          value={venueQuery}
          onChange={(e) => onVenueChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <div className="flex items-center gap-2">
        {hasText ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
        ) : null}
        <button
          type="submit"
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:flex-initial"
        >
          Search
        </button>
      </div>
    </form>
  );
}

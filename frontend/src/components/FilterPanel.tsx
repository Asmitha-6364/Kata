import { SlidersHorizontal, RotateCcw } from 'lucide-react';

export interface EventFilterState {
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
  sortBy: 'dateTime' | 'ticketPrice' | 'name' | 'availableSeats';
  sortOrder: 'asc' | 'desc';
}

const DEFAULT_CATEGORIES = [
  'Technology',
  'Music',
  'Workshop',
  'Arts & Theater',
  'Comedy',
  'Sports',
];

interface FilterPanelProps {
  filters: EventFilterState;
  categories?: string[];
  onChange: (next: Partial<EventFilterState>) => void;
  onReset: () => void;
}

export function FilterPanel({
  filters,
  categories = DEFAULT_CATEGORIES,
  onChange,
  onReset,
}: FilterPanelProps) {
  const hasActiveFilter = Boolean(
    filters.category ||
    filters.startDate ||
    filters.endDate ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.sortBy !== 'dateTime' ||
    filters.sortOrder !== 'asc',
  );

  return (
    <section
      aria-label="Event filters"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <span>Refine Events</span>
        </div>
        {hasActiveFilter ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </button>
        ) : null}
      </div>

      {/* Category quick chips */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category filter">
        <button
          type="button"
          onClick={() => onChange({ category: '' })}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            filters.category === ''
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => {
          const active = filters.category.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange({ category: active ? '' : cat })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Date, Price, and Sort controls */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-600">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ startDate: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-600">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
            Min Price ($)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
            Max Price ($)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="1"
            placeholder="Any"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="filter-sort-by" className="block text-xs font-medium text-slate-600">
            Sort By
          </label>
          <select
            id="filter-sort-by"
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as EventFilterState['sortBy'] })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="dateTime">Date</option>
            <option value="ticketPrice">Price</option>
            <option value="name">Name</option>
            <option value="availableSeats">Availability</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort-order" className="block text-xs font-medium text-slate-600">
            Order
          </label>
          <select
            id="filter-sort-order"
            value={filters.sortOrder}
            onChange={(e) =>
              onChange({ sortOrder: e.target.value as EventFilterState['sortOrder'] })
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </div>
    </section>
  );
}

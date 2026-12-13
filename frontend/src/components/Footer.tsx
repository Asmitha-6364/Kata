import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Ticket className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-white">StagePass</p>
            <p className="text-xs text-slate-400">
              Atomic seat reservations & live event discovery
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-400">
          <Link to="/" className="transition hover:text-white">
            Browse Events
          </Link>
          <Link to="/bookings" className="transition hover:text-white">
            My Bookings
          </Link>
          <Link to="/login" className="transition hover:text-white">
            Sign In
          </Link>
          <span>© {new Date().getFullYear()} StagePass Platform</span>
        </div>
      </div>
    </footer>
  );
}

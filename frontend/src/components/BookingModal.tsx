import { Minus, Plus, Ticket, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { bookingsService } from '../services/bookings.service';
import { BookingItem, EventItem } from '../types/api';
import { extractApiErrorMessage, formatCurrency, formatEventDateTime } from '../utils/format';
import { ErrorMessage } from './ErrorMessage';

interface BookingModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (booking: BookingItem) => void;
}

export function BookingModal({ event, isOpen, onClose, onSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTickets(1);
      setError(null);
    }
  }, [isOpen, event?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !event) return null;

  const maxSelectable = Math.max(1, event.availableSeats);
  const totalEstimate = event.ticketPrice * tickets;

  const updateTickets = (next: number) => {
    if (!Number.isInteger(next)) return;
    setTickets(Math.min(maxSelectable, Math.max(1, next)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (tickets < 1 || tickets > event.availableSeats || !Number.isInteger(tickets)) {
      setError(`Please select between 1 and ${event.availableSeats} whole tickets.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const booking = await bookingsService.bookTickets(event.id, tickets);
      onSuccess(booking);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to complete booking. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-fade-in-up"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
                Reserve Tickets
              </h2>
              <p className="text-xs text-slate-500">{event.eventCode}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="font-semibold text-slate-900">{event.name}</p>
          <p className="mt-1 text-xs text-slate-600">{formatEventDateTime(event.dateTime)}</p>
          <p className="mt-0.5 text-xs text-slate-600">{event.venue}</p>
          <p className="mt-2 text-xs font-medium text-emerald-700">
            {event.availableSeats} seats remaining · {formatCurrency(event.ticketPrice)} per ticket
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {error ? <ErrorMessage title="Booking failed" message={error} /> : null}

          <div>
            <label htmlFor="modal-ticket-qty" className="block text-sm font-medium text-slate-700">
              Number of Tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket quantity"
                onClick={() => updateTickets(tickets - 1)}
                disabled={tickets <= 1 || isSubmitting}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="modal-ticket-qty"
                type="number"
                min={1}
                max={maxSelectable}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) updateTickets(Math.trunc(val));
                }}
                className="w-20 rounded-lg border border-slate-300 py-2 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />

              <button
                type="button"
                aria-label="Increase ticket quantity"
                onClick={() => updateTickets(tickets + 1)}
                disabled={tickets >= event.availableSeats || isSubmitting}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Price breakdown</span>
              <span className="tabular-nums">
                {formatCurrency(event.ticketPrice)} × {tickets}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Total Amount</span>
              <span className="font-display text-xl font-bold tabular-nums text-slate-900">
                {formatCurrency(totalEstimate)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || event.availableSeats <= 0}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

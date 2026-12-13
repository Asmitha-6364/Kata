import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ErrorMessage } from '../../components/ErrorMessage';
import { FormInput } from '../../components/FormInput';
import { EventItem } from '../../types/api';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSubmit: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onSubmit }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('25');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setSeats('25');
      setError(null);
    }
  }, [event]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a positive whole number of seats to add.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit(event.id, count);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="add-seats-title" className="font-display text-lg font-bold text-slate-900">
            Add Seats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-600">
          {event.name} · Current capacity: {event.availableSeats} / {event.totalSeats}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error ? <ErrorMessage title="Seat update failed" message={error} /> : null}

          <FormInput
            id="add-seats-input"
            label="Additional Seats"
            type="number"
            min="1"
            step="1"
            required
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

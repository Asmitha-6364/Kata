import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ErrorMessage } from '../../components/ErrorMessage';
import { FormInput } from '../../components/FormInput';
import { EventItem, EventMutationPayload } from '../../types/api';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventMutationPayload, existingId?: string) => Promise<void>;
}

function toDatetimeLocalValue(isoDate: string): string {
  const date = new Date(isoDate);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function EventFormModal({ isOpen, editingEvent, onClose, onSubmit }: EventFormModalProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('Technology');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [totalSeats, setTotalSeats] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setDescription(editingEvent.description);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTime(toDatetimeLocalValue(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setTotalSeats(String(editingEvent.totalSeats));
    } else {
      setEventCode('');
      setName('');
      setDescription('');
      setVenue('');
      setCategory('Technology');
      setDateTime('');
      setTicketPrice('50');
      setTotalSeats('100');
    }
  }, [isOpen, editingEvent]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDate = new Date(dateTime);
    if (!dateTime || Number.isNaN(parsedDate.getTime())) {
      setError('Please provide a valid future date and time.');
      return;
    }

    const priceNum = Number(ticketPrice);
    const seatsNum = Number(totalSeats);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError('Ticket price must be zero or positive.');
      return;
    }
    if (!Number.isInteger(seatsNum) || seatsNum < 1) {
      setError('Total seats must be a positive whole number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          description: description.trim(),
          venue: venue.trim(),
          category: category.trim(),
          dateTime: parsedDate.toISOString(),
          ticketPrice: priceNum,
          totalSeats: seatsNum,
        },
        editingEvent?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 id="event-form-title" className="font-display text-lg font-bold text-slate-900">
            {editingEvent ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error ? <ErrorMessage title="Unable to save event" message={error} /> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              id="admin-event-code"
              label="Event Code"
              required
              placeholder="EVT-2027-CONF"
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
            />
            <FormInput
              id="admin-event-category"
              label="Category"
              required
              placeholder="Technology"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <FormInput
            id="admin-event-name"
            label="Event Name"
            required
            placeholder="Incubyte Craftsmanship Summit"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <FormInput
            id="admin-event-venue"
            label="Venue"
            required
            placeholder="Bengaluru Convention Centre"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
          />

          <div className="space-y-1.5">
            <label htmlFor="admin-event-desc" className="block text-sm font-medium text-slate-700">
              Description<span className="ml-0.5 text-rose-500">*</span>
            </label>
            <textarea
              id="admin-event-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what attendees can expect..."
              className="block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormInput
              id="admin-event-date"
              label="Date & Time"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
            />
            <FormInput
              id="admin-event-price"
              label="Ticket Price ($)"
              type="number"
              min="0"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
            />
            <FormInput
              id="admin-event-seats"
              label="Total Seats"
              type="number"
              min="1"
              step="1"
              required
              value={totalSeats}
              onChange={(e) => setTotalSeats(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

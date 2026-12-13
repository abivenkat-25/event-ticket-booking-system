import { useState } from 'react';
import { api } from '../api';
import { formatDateTime, formatMoney } from '../format';

/** Lets the user pick a ticket count and confirms the booking. */
export default function BookModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const clamp = (n) => Math.min(Math.max(1, n), event.seatsAvailable);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/events/${event.id}/book`, { method: 'POST', body: { tickets } });
      onBooked(event, tickets);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="book-title">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="book-title" className="font-display text-2xl font-bold">{event.name}</h2>
        <p className="mt-1 text-sm text-ink/70">{event.venue} · {formatDateTime(event.dateTime)}</p>

        <label htmlFor="tickets" className="label mt-6">How many tickets?</label>
        <div className="flex items-center gap-3">
          <button className="btn-ghost h-10 w-10" aria-label="Fewer tickets" onClick={() => setTickets((t) => clamp(t - 1))}>−</button>
          <input
            id="tickets"
            type="number"
            min={1}
            max={event.seatsAvailable}
            value={tickets}
            onChange={(e) => setTickets(clamp(Math.floor(Number(e.target.value)) || 1))}
            className="field w-20 text-center"
          />
          <button className="btn-ghost h-10 w-10" aria-label="More tickets" onClick={() => setTickets((t) => clamp(t + 1))}>+</button>
          <span className="text-sm text-ink/60">{event.seatsAvailable} available</span>
        </div>

        <div className="mt-6 flex items-center justify-between rounded-lg bg-mist px-4 py-3">
          <span className="text-sm">Total</span>
          <span className="font-display text-xl font-bold">{formatMoney(event.price * tickets)}</span>
        </div>

        {error && <p className="mt-3 text-sm font-medium text-brick" role="alert">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-accent" disabled={busy} onClick={confirm}>
            {busy ? 'Booking…' : `Book ${tickets} ticket${tickets > 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}

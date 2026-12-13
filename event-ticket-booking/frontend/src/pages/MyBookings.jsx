import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useToast } from '../components/Toast';
import { formatDateTime, formatMoney, hasStarted } from '../format';

export default function MyBookings() {
  const notify = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setBookings(await api('/bookings/me'));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking) => {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.eventName}?`)) return;
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: 'POST' });
      notify('Booking cancelled. Your tickets went back on sale.');
      load();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">My bookings</h1>
      {error && <p className="mt-6 font-medium text-brick" role="alert">{error}</p>}
      {loading && <p className="mt-6 text-ink/60">Loading your bookings…</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className="mt-6 rounded-xl bg-white p-6 ring-1 ring-ink/10">
          You haven't booked anything yet. <Link to="/" className="font-semibold underline">Browse events</Link>
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {bookings.map((b) => {
          const cancellable = b.status === 'confirmed' && !hasStarted(b.eventDateTime);
          const cancelled = b.status === 'cancelled';
          return (
            <li key={b.id} className={`flex flex-wrap items-center gap-4 rounded-xl bg-white p-4 ring-1 ring-ink/10 ${cancelled ? 'opacity-70' : ''}`}>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-bold">{b.eventName}</h2>
                <p className="text-sm text-ink/70">{b.venue} · {formatDateTime(b.eventDateTime)}</p>
                <p className="mt-1 text-sm">
                  {b.tickets} ticket{b.tickets > 1 ? 's' : ''} · {formatMoney(b.totalPrice)} · booked {formatDateTime(b.bookedAt)}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cancelled ? 'bg-ink/10 text-ink' : 'bg-teal-ticket/15 text-teal-800'}`}>
                {cancelled ? 'Cancelled' : 'Confirmed'}
              </span>
              {cancellable && <button className="btn-danger" onClick={() => cancel(b)}>Cancel booking</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

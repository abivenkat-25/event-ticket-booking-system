import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import BookModal from '../components/BookModal';
import EventCard from '../components/EventCard';
import { useToast } from '../components/Toast';
import { CATEGORIES, formatMoney } from '../format';

const NO_FILTERS = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function Events() {
  const notify = useToast();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);

  const load = useCallback(
    async (active) => {
      setLoading(true);
      setError('');
      try {
        const filtered = Object.values(active).some(Boolean);
        setEvents(await api(filtered ? '/events/search' : '/events', { query: filtered ? active : undefined }));
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    load(NO_FILTERS);
  }, [load]);

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const reset = () => {
    setFilters(NO_FILTERS);
    load(NO_FILTERS);
  };

  const handleBooked = (event, tickets) => {
    setBooking(null);
    notify(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name} (${formatMoney(event.price * tickets)})`);
    load(filters);
  };

  return (
    <>
      <h1 className="font-display text-4xl font-extrabold tracking-tight">What's on</h1>
      <p className="mt-1 text-ink/70">Upcoming events, soonest first.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(filters);
        }}
        className="mt-6 grid gap-3 rounded-xl bg-white p-4 ring-1 ring-ink/10 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Search events"
      >
        <div>
          <label htmlFor="f-name" className="label">Event name</label>
          <input id="f-name" className="field" value={filters.name} onChange={set('name')} />
        </div>
        <div>
          <label htmlFor="f-venue" className="label">Venue</label>
          <input id="f-venue" className="field" value={filters.venue} onChange={set('venue')} />
        </div>
        <div>
          <label htmlFor="f-category" className="label">Category</label>
          <select id="f-category" className="field capitalize" value={filters.category} onChange={set('category')}>
            <option value="">Any category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="f-min" className="label">Min price</label>
            <input id="f-min" type="number" min="0" className="field" value={filters.minPrice} onChange={set('minPrice')} />
          </div>
          <div>
            <label htmlFor="f-max" className="label">Max price</label>
            <input id="f-max" type="number" min="0" className="field" value={filters.maxPrice} onChange={set('maxPrice')} />
          </div>
        </div>
        <div>
          <label htmlFor="f-from" className="label">From date</label>
          <input id="f-from" type="date" className="field" value={filters.from} onChange={set('from')} />
        </div>
        <div>
          <label htmlFor="f-to" className="label">To date</label>
          <input id="f-to" type="date" className="field" value={filters.to} onChange={set('to')} />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button className="btn-primary">Search</button>
          <button type="button" className="btn-ghost" onClick={reset}>Clear filters</button>
        </div>
      </form>

      {error && <p className="mt-6 font-medium text-brick" role="alert">{error}</p>}
      {loading && <p className="mt-8 text-ink/60">Loading events…</p>}
      {!loading && !error && events.length === 0 && (
        <p className="mt-8 rounded-xl bg-white p-6 text-center ring-1 ring-ink/10">
          No upcoming events match. Try widening the dates or clearing a filter.
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {events.map((event) => <EventCard key={event.id} event={event} onBook={setBooking} />)}
      </div>

      {booking && <BookModal event={booking} onClose={() => setBooking(null)} onBooked={handleBooked} />}
    </>
  );
}

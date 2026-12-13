import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import EventForm from '../components/EventForm';
import { useToast } from '../components/Toast';
import { formatDateTime, formatMoney } from '../format';

export default function Admin() {
  const notify = useToast();
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(null); // null = hidden, {} = new, event = editing
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setEvents(await api('/events'));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (payload) => {
    if (form.id) {
      await api(`/events/${form.id}`, { method: 'PUT', body: payload });
      notify('Event saved');
    } else {
      await api('/events', { method: 'POST', body: payload });
      notify('Event added');
    }
    setForm(null);
    load();
  };

  const remove = async (event) => {
    if (!window.confirm(`Delete ${event.name}? This cannot be undone.`)) return;
    try {
      await api(`/events/${event.id}`, { method: 'DELETE' });
      notify('Event deleted');
      load();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const addSeats = async (event) => {
    const answer = window.prompt(`How many seats should be added to ${event.name}?`, '10');
    if (answer === null) return;
    try {
      await api(`/events/${event.id}/add-seats`, { method: 'POST', body: { seats: Number(answer) } });
      notify(`Added ${answer} seats`);
      load();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Manage events</h1>
        {!form && <button className="btn-accent" onClick={() => setForm({})}>Add event</button>}
      </div>

      {form && (
        <div className="mt-6">
          <EventForm key={form.id ?? 'new'} event={form.id ? form : null} onSubmit={save} onCancel={() => setForm(null)} />
        </div>
      )}
      {error && <p className="mt-6 font-medium text-brick" role="alert">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-xl bg-white ring-1 ring-ink/10">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-ink/10 bg-ink/5">
            <tr>
              <th className="p-3">Event</th>
              <th className="p-3">When</th>
              <th className="p-3">Price</th>
              <th className="p-3">Seats left</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-ink/5 last:border-0">
                <td className="p-3">
                  <div className="font-semibold">{e.name}</div>
                  <div className="text-xs text-ink/60">{e.code} · {e.venue}</div>
                </td>
                <td className="p-3">{formatDateTime(e.dateTime)}</td>
                <td className="p-3">{formatMoney(e.price)}</td>
                <td className="p-3">{e.seatsAvailable}</td>
                <td className="space-x-2 p-3 text-right">
                  <button className="btn-ghost" onClick={() => addSeats(e)}>Add seats</button>
                  <button className="btn-ghost" onClick={() => setForm(e)}>Edit</button>
                  <button className="btn-danger" onClick={() => remove(e)}>Delete</button>
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr><td className="p-6 text-center text-ink/60" colSpan={5}>No upcoming events yet. Add the first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

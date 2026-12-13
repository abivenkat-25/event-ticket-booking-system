import { useState } from 'react';
import { CATEGORIES, toLocalInput } from '../format';

const EMPTY = { code: '', name: '', venue: '', category: 'concert', dateTime: '', price: '', seatsAvailable: '' };

/** Create / edit form for admins. When `event` is given the form edits it (seats are changed via "Add seats"). */
export default function EventForm({ event, onSubmit, onCancel }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(
    editing ? { ...event, dateTime: toLocalInput(event.dateTime), seatsAvailable: event.seatsAvailable } : EMPTY,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
      price: Number(form.price),
    };
    if (!editing) payload.seatsAvailable = Number(form.seatsAvailable);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const input = (id, label, props = {}) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} className="field" value={form[id]} onChange={set(id)} required {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-ink/10">
      <h2 className="font-display text-xl font-bold">{editing ? `Edit ${event.name}` : 'Add an event'}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {input('code', 'Event code', { placeholder: 'MUS-101' })}
        {input('name', 'Name')}
        {input('venue', 'Venue')}
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" className="field capitalize" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {input('dateTime', 'Date and time', { type: 'datetime-local' })}
        {input('price', 'Ticket price (₹)', { type: 'number', min: 0, step: '0.01' })}
        {!editing && input('seatsAvailable', 'Seats available', { type: 'number', min: 0, step: 1 })}
      </div>
      {error && <p className="text-sm font-medium text-brick" role="alert">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn-primary" disabled={busy}>{editing ? 'Save changes' : 'Add event'}</button>
      </div>
    </form>
  );
}

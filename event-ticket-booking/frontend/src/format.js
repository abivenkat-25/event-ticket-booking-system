const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatMoney = (value) => money.format(value);

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const hasStarted = (iso) => new Date(iso).getTime() <= Date.now();

/** ISO string -> value for <input type="datetime-local"> in the user's timezone. */
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

/** Stub colour per category. Text colour is chosen for contrast on each background. */
export const CATEGORY_STYLES = {
  concert: 'bg-teal-ticket text-white',
  conference: 'bg-ink text-white',
  sports: 'bg-marigold text-ink',
  theatre: 'bg-brick text-white',
  other: 'bg-slate-500 text-white',
};

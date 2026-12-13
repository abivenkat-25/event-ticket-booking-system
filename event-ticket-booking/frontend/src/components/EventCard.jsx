import { CATEGORY_STYLES, formatDateTime, formatMoney, hasStarted } from '../format';

/** An event rendered as a ticket stub: coloured date block, perforation, details. */
export default function EventCard({ event, onBook }) {
  const date = new Date(event.dateTime);
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const disabled = started || soldOut;
  const label = started ? 'Event started' : soldOut ? 'Sold out' : 'Book tickets';
  const lowStock = !disabled && event.seatsAvailable <= 10;

  return (
    <article className="flex overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-ink/10">
      <div className={`flex w-24 shrink-0 flex-col items-center justify-center px-2 py-4 ${CATEGORY_STYLES[event.category]}`}>
        <span className="font-display text-4xl font-extrabold leading-none">{date.getDate()}</span>
        <span className="mt-1 text-sm font-semibold">{date.toLocaleString('en-IN', { month: 'short' })}</span>
        <span className="mt-3 text-xs capitalize opacity-90">{event.category}</span>
      </div>

      {/* perforation */}
      <div className="relative w-0 border-l-2 border-dashed border-ink/25" aria-hidden="true">
        <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-mist" />
        <span className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full bg-mist" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
        <h3 className="font-display text-lg font-bold leading-tight">{event.name}</h3>
        <p className="truncate text-sm text-ink/70">{event.venue}</p>
        <p className="text-sm text-ink/70">{formatDateTime(event.dateTime)}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          <div>
            <p className="font-display text-xl font-bold">{formatMoney(event.price)}</p>
            <p className={`text-xs ${lowStock ? 'font-semibold text-brick' : 'text-ink/60'}`}>
              {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button className="btn-primary" disabled={disabled} onClick={() => onBook(event)}>
            {label}
          </button>
        </div>
      </div>
    </article>
  );
}

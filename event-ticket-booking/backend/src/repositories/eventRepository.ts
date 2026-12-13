import { Db } from '../db';
import { Category, TicketEvent } from '../domain/types';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  date_time: string;
  price: number;
  seats_available: number;
}

const toEvent = (row: EventRow): TicketEvent => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  dateTime: row.date_time,
  price: row.price,
  seatsAvailable: row.seats_available,
});

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: Category;
  from?: string; // ISO lower bound (inclusive)
  to?: string; // ISO upper bound (inclusive)
  minPrice?: number;
  maxPrice?: number;
}

/** Maps API field names onto columns for partial updates. */
const UPDATABLE_COLUMNS: Record<string, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  dateTime: 'date_time',
  price: 'price',
};

export class EventRepository {
  constructor(private readonly db: Db) {}

  create(input: EventInput): TicketEvent {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(input.code, input.name, input.venue, input.category, input.dateTime, input.price, input.seatsAvailable);
    return this.findById(Number(result.lastInsertRowid)) as TicketEvent;
  }

  findById(id: number): TicketEvent | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): TicketEvent | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  /** Events that start strictly after `nowIso`, soonest first. */
  listUpcoming(nowIso: string): TicketEvent[] {
    return this.search({}, nowIso);
  }

  /** Upcoming events matching every supplied filter, soonest first. */
  search(filters: SearchFilters, nowIso: string): TicketEvent[] {
    const conditions = ['date_time > ?'];
    const params: (string | number)[] = [nowIso];

    if (filters.name) {
      conditions.push('name LIKE ?');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      conditions.push('venue LIKE ?');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }
    if (filters.from) {
      conditions.push('date_time >= ?');
      params.push(filters.from);
    }
    if (filters.to) {
      conditions.push('date_time <= ?');
      params.push(filters.to);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('price <= ?');
      params.push(filters.maxPrice);
    }

    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC, id ASC`)
      .all(...params) as EventRow[];
    return rows.map(toEvent);
  }

  update(id: number, patch: Partial<Omit<EventInput, 'seatsAvailable'>>): TicketEvent | undefined {
    const entries = Object.entries(patch).filter(([key]) => key in UPDATABLE_COLUMNS);
    if (entries.length > 0) {
      const assignments = entries.map(([key]) => `${UPDATABLE_COLUMNS[key]} = ?`).join(', ');
      const values = entries.map(([, value]) => value as string | number);
      this.db.prepare(`UPDATE events SET ${assignments} WHERE id = ?`).run(...values, id);
    }
    return this.findById(id);
  }

  delete(id: number): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  /** Atomically takes `count` seats. Returns false (changing nothing) when not enough are left. */
  reserveSeats(id: number, count: number): boolean {
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
      .run(count, id, count);
    return result.changes === 1;
  }

  /** Adds `count` seats back (used for cancellations and admin top-ups). */
  addSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(count, id);
  }
}

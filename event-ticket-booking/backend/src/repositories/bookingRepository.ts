import { Db } from '../db';
import { Booking, BookingStatus, BookingWithEvent } from '../domain/types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_name: string;
  event_code: string;
  venue: string;
  event_date_time: string;
}

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPrice: row.total_price,
  bookedAt: row.booked_at,
  status: row.status,
});

export class BookingRepository {
  constructor(private readonly db: Db) {}

  create(input: { userId: number; eventId: number; tickets: number; totalPrice: number; bookedAt: string }): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`,
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);
    return this.findById(Number(result.lastInsertRowid)) as Booking;
  }

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row && toBooking(row);
  }

  /** A user's bookings with event details, newest first. */
  listByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.name AS event_name, e.code AS event_code, e.venue, e.date_time AS event_date_time
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];
    return rows.map((row) => ({
      ...toBooking(row),
      eventName: row.event_name,
      eventCode: row.event_code,
      venue: row.venue,
      eventDateTime: row.event_date_time,
    }));
  }

  markCancelled(id: number): void {
    this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
  }

  hasConfirmedForEvent(eventId: number): boolean {
    const row = this.db
      .prepare("SELECT 1 FROM bookings WHERE event_id = ? AND status = 'confirmed' LIMIT 1")
      .get(eventId);
    return row !== undefined;
  }
}

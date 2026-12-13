import { Db } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { Booking, BookingWithEvent } from '../domain/types';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';

const roundMoney = (value: number) => Math.round(value * 100) / 100;

/** Booking and cancellation rules. Each operation runs inside a single DB transaction. */
export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: () => Date,
  ) {}

  book(userId: number, eventId: number, tickets: number): Booking {
    return this.db.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) throw notFound('Event not found');
      if (this.hasStarted(event.dateTime)) throw badRequest('This event has already started and cannot be booked');
      if (event.seatsAvailable === 0) throw conflict('This event is sold out');
      if (tickets > event.seatsAvailable) {
        throw conflict(`Only ${event.seatsAvailable} seat(s) left; you asked for ${tickets}`);
      }
      if (!this.events.reserveSeats(eventId, tickets)) throw conflict('Not enough seats available');

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPrice: roundMoney(event.price * tickets), // price frozen at booking time
        bookedAt: this.now().toISOString(),
      });
    })();
  }

  cancel(userId: number, bookingId: number): Booking {
    return this.db.transaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw notFound('Booking not found');
      if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw conflict('This booking is already cancelled');

      const event = this.events.findById(booking.eventId);
      if (event && this.hasStarted(event.dateTime)) throw badRequest('The event has already started; booking cannot be cancelled');

      this.bookings.markCancelled(bookingId);
      this.events.addSeats(booking.eventId, booking.tickets);
      return this.bookings.findById(bookingId) as Booking;
    })();
  }

  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.listByUser(userId);
  }

  private hasStarted(eventDateTime: string): boolean {
    return new Date(eventDateTime).getTime() <= this.now().getTime();
  }
}

import { conflict, isUniqueViolation, notFound } from '../errors';
import { TicketEvent } from '../domain/types';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository, SearchFilters } from '../repositories/eventRepository';
import { CreateEventInput, UpdateEventInput } from '../validation/schemas';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Turns a user-supplied bound into an ISO timestamp; date-only values cover the whole day. */
function toBound(value: string | undefined, edge: 'start' | 'end'): string | undefined {
  if (!value) return undefined;
  if (DATE_ONLY.test(value)) return `${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

/** Event catalogue management and search. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: () => Date,
  ) {}

  create(input: CreateEventInput): TicketEvent {
    this.assertCodeFree(input.code);
    try {
      return this.events.create(input);
    } catch (error) {
      if (isUniqueViolation(error)) throw this.duplicateCode(input.code);
      throw error;
    }
  }

  listUpcoming(): TicketEvent[] {
    return this.events.listUpcoming(this.now().toISOString());
  }

  search(filters: SearchFilters): TicketEvent[] {
    return this.events.search(
      { ...filters, from: toBound(filters.from, 'start'), to: toBound(filters.to, 'end') },
      this.now().toISOString(),
    );
  }

  get(id: number): TicketEvent {
    const event = this.events.findById(id);
    if (!event) throw notFound('Event not found');
    return event;
  }

  update(id: number, patch: UpdateEventInput): TicketEvent {
    const existing = this.get(id);
    if (patch.code && patch.code !== existing.code) this.assertCodeFree(patch.code);
    try {
      return this.events.update(id, patch) as TicketEvent;
    } catch (error) {
      if (isUniqueViolation(error) && patch.code) throw this.duplicateCode(patch.code);
      throw error;
    }
  }

  delete(id: number): void {
    this.get(id);
    if (this.bookings.hasConfirmedForEvent(id)) {
      throw conflict('This event has confirmed bookings. Cancel them before deleting the event');
    }
    this.events.delete(id);
  }

  addSeats(id: number, seats: number): TicketEvent {
    this.get(id);
    this.events.addSeats(id, seats);
    return this.get(id);
  }

  private assertCodeFree(code: string): void {
    if (this.events.findByCode(code)) throw this.duplicateCode(code);
  }

  private duplicateCode(code: string) {
    return conflict(`Event code "${code}" is already in use`);
  }
}

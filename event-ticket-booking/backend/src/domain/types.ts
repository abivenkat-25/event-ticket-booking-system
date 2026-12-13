export type Role = 'user' | 'admin';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
}

/** A user as exposed over the API (never includes the password hash). */
export type PublicUser = Omit<User, 'passwordHash'>;

/** The identity carried inside a verified JWT. */
export interface AuthUser {
  id: number;
  role: Role;
}

export interface TicketEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string; // ISO-8601, UTC
  price: number;
  seatsAvailable: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

/** A booking joined with the details of its event, for "My Bookings". */
export interface BookingWithEvent extends Booking {
  eventName: string;
  eventCode: string;
  venue: string;
  eventDateTime: string;
}

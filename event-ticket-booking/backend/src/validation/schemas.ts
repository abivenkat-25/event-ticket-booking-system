import { z } from 'zod';
import { CATEGORIES } from '../domain/types';

const categoryEnum = z.enum(CATEGORIES, {
  errorMap: () => ({ message: `category must be one of: ${CATEGORIES.join(', ')}` }),
});

const dateTime = z
  .string({ required_error: 'dateTime is required' })
  .refine((value) => !Number.isNaN(Date.parse(value)), 'dateTime must be a valid date and time')
  .transform((value) => new Date(value).toISOString());

const wholeNumber = (field: string) =>
  z
    .number({ required_error: `${field} is required`, invalid_type_error: `${field} must be a number` })
    .int(`${field} must be a whole number`)
    .min(1, `${field} must be at least 1`);

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100),
  email: z.string().trim().toLowerCase().email('a valid email is required'),
  password: z.string().min(8, 'password must be at least 8 characters').max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'email is required'),
  password: z.string().min(1, 'password is required'),
});

const eventFields = z.object({
  code: z
    .string({ required_error: 'code is required' })
    .trim()
    .min(1, 'code is required')
    .max(30)
    .transform((value) => value.toUpperCase()),
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name is required').max(150),
  venue: z.string({ required_error: 'venue is required' }).trim().min(1, 'venue is required').max(150),
  category: categoryEnum,
  dateTime,
  price: z
    .number({ required_error: 'price is required', invalid_type_error: 'price must be a number' })
    .min(0, 'price must not be negative'),
  seatsAvailable: z
    .number({ required_error: 'seatsAvailable is required', invalid_type_error: 'seatsAvailable must be a number' })
    .int('seatsAvailable must be a whole number')
    .min(0, 'seatsAvailable must not be negative'),
});

export const createEventSchema = eventFields;

/** Seat counts are changed through /add-seats and bookings, never via a plain update. */
export const updateEventSchema = eventFields
  .omit({ seatsAvailable: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'provide at least one field to update');

export const bookSchema = z.object({ tickets: wholeNumber('tickets') });
export const addSeatsSchema = z.object({ seats: wholeNumber('seats') });

const optionalPrice = (field: string) =>
  z.coerce.number({ invalid_type_error: `${field} must be a number` }).min(0, `${field} must not be negative`).optional();

export const searchSchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: categoryEnum.optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  minPrice: optionalPrice('minPrice'),
  maxPrice: optionalPrice('maxPrice'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

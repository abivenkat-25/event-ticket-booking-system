import cors from 'cors';
import express, { ErrorRequestHandler, Express } from 'express';
import { ZodError } from 'zod';
import { Db } from './db';
import { HttpError, notFound } from './errors';
import { authenticate } from './middleware/auth';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';

export interface AppOptions {
  db: Db;
  jwtSecret: string;
  /** Injectable clock so time-dependent rules are testable. */
  now?: () => Date;
  bcryptRounds?: number;
}

export interface AppContext {
  app: Express;
  authService: AuthService;
}

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const details = error.issues.map((i) => `${i.path.join('.') || 'body'} - ${i.message}`);
    return res.status(400).json({ error: `Validation failed: ${details.join('; ')}` });
  }
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  console.error(error);
  return res.status(500).json({ error: 'Something went wrong on our side' });
};

/** Wires repositories, services and routes together (composition root). */
export function buildApp({ db, jwtSecret, now = () => new Date(), bcryptRounds }: AppOptions): AppContext {
  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const bookings = new BookingRepository(db);

  const authService = new AuthService(users, jwtSecret, bcryptRounds);
  const eventService = new EventService(events, bookings, now);
  const bookingService = new BookingService(db, events, bookings, now);
  const protect = authenticate(authService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', protect, eventRoutes(eventService, bookingService));
  app.use('/api/bookings', protect, bookingRoutes(bookingService));

  app.use((_req, _res, next) => next(notFound('Route not found')));
  app.use(errorHandler);

  return { app, authService };
}

export const createApp = (options: AppOptions): Express => buildApp(options).app;

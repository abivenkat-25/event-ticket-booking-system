import { Router } from 'express';
import { currentUser, requireAdmin } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import {
  addSeatsSchema,
  bookSchema,
  createEventSchema,
  searchSchema,
  updateEventSchema,
} from '../validation/schemas';
import { parseId } from './helpers';

/** Drops empty-string query params so blank form fields mean "no filter". */
const withoutBlanks = (query: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(query).filter(([, value]) => value !== ''));

export function eventRoutes(events: EventService, bookings: BookingService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Must be registered before "/:id" routes so "search" is not parsed as an id.
  router.get('/search', (req, res) => {
    res.json(events.search(searchSchema.parse(withoutBlanks(req.query))));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(events.create(createEventSchema.parse(req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(events.update(parseId(req.params.id), updateEventSchema.parse(req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(parseId(req.params.id));
    res.status(204).send();
  });

  router.post('/:id/book', (req, res) => {
    const { tickets } = bookSchema.parse(req.body);
    res.status(201).json(bookings.book(currentUser(res).id, parseId(req.params.id), tickets));
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { seats } = addSeatsSchema.parse(req.body);
    res.json(events.addSeats(parseId(req.params.id), seats));
  });

  return router;
}

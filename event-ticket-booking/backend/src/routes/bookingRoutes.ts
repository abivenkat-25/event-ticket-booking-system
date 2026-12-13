import { Router } from 'express';
import { currentUser } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { parseId } from './helpers';

export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', (_req, res) => {
    res.json(bookings.listForUser(currentUser(res).id));
  });

  router.post('/:id/cancel', (req, res) => {
    res.json(bookings.cancel(currentUser(res).id, parseId(req.params.id)));
  });

  return router;
}

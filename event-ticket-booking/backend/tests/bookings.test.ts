import request from 'supertest';
import { clock, createTestApp } from './helpers';

describe('Bookings API', () => {
  const ctx = createTestApp();
  let admin: string;
  let alice: string;
  let bob: string;
  let counter = 0;

  const newEvent = (overrides: Record<string, unknown> = {}) => ctx.createEvent(admin, { code: `B-${++counter}`, ...overrides });
  const book = (token: string, eventId: number, body: unknown) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(ctx.auth(token)).send(body as object);

  beforeAll(async () => {
    admin = await ctx.adminToken();
    alice = await ctx.register('alice@example.com', 'Alice');
    bob = await ctx.register('bob@example.com', 'Bob');
  });

  describe('booking', () => {
    it('creates a confirmed booking, stores the total price and reduces seats', async () => {
      const event = await newEvent({ price: 250.5, seatsAvailable: 10 });
      const res = await book(alice, event.id, { tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ eventId: event.id, tickets: 3, totalPrice: 751.5, status: 'confirmed' });
      expect(res.body.bookedAt).toBe(clock.current.toISOString());
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(7);
    });

    it('keeps the booking price even if the event price changes later', async () => {
      const event = await newEvent({ price: 100 });
      await book(alice, event.id, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(admin)).send({ price: 999 });

      const mine = await request(ctx.app).get('/api/bookings/me').set(ctx.auth(alice));
      const booking = mine.body.find((b: { eventId: number }) => b.eventId === event.id);
      expect(booking.totalPrice).toBe(200);
    });

    it('allows booking every remaining seat', async () => {
      const event = await newEvent({ seatsAvailable: 4 });
      expect((await book(alice, event.id, { tickets: 4 })).status).toBe(201);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(0);
    });

    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['fractional', { tickets: 1.5 }],
      ['a numeric string', { tickets: '2' }],
      ['missing', {}],
    ])('rejects %s ticket counts and leaves seats unchanged', async (_label, body) => {
      const event = await newEvent({ seatsAvailable: 6 });
      const res = await book(alice, event.id, body);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets/);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(6);
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      const event = await newEvent({ seatsAvailable: 3 });
      const res = await book(alice, event.id, { tickets: 4 });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/Only 3 seat/);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(3);
    });

    it('reports a sold-out event clearly', async () => {
      const event = await newEvent({ seatsAvailable: 0 });
      const res = await book(alice, event.id, { tickets: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/sold out/i);
    });

    it('rejects booking an event that has already started, even exactly at start time', async () => {
      const event = await newEvent({ dateTime: '2030-06-02T10:00:00.000Z', seatsAvailable: 5 });
      clock.current = new Date('2030-06-02T10:00:00.000Z');
      const res = await book(alice, event.id, { tickets: 1 });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/);
      clock.current = new Date('2030-06-01T10:00:00.000Z');
    });

    it('returns 404 for an unknown event and 401 without a token', async () => {
      expect((await book(alice, 99999, { tickets: 1 })).status).toBe(404);
      const anon = await request(ctx.app).post('/api/events/1/book').send({ tickets: 1 });
      expect(anon.status).toBe(401);
    });

    it('never oversells when requests race for the last seats', async () => {
      const event = await newEvent({ seatsAvailable: 5 });
      const results = await Promise.all([alice, bob, alice, bob].map((t) => book(t, event.id, { tickets: 2 })));
      const confirmed = results.filter((r) => r.status === 201).length;
      expect(confirmed).toBe(2);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(1);
    });
  });

  describe('my bookings', () => {
    it('lists only the logged-in user\'s bookings with event details', async () => {
      const event = await newEvent({ name: 'Only Alice', venue: 'Hall Z' });
      await book(alice, event.id, { tickets: 1 });

      const bobList = await request(ctx.app).get('/api/bookings/me').set(ctx.auth(bob));
      expect(bobList.body.find((b: { eventId: number }) => b.eventId === event.id)).toBeUndefined();

      const aliceList = await request(ctx.app).get('/api/bookings/me').set(ctx.auth(alice));
      expect(aliceList.body.find((b: { eventId: number }) => b.eventId === event.id)).toMatchObject({
        eventName: 'Only Alice',
        venue: 'Hall Z',
        status: 'confirmed',
      });
    });
  });

  describe('cancelling', () => {
    const cancel = (token: string, bookingId: number) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(ctx.auth(token));

    it('marks the booking cancelled and returns its tickets to the seats', async () => {
      const event = await newEvent({ seatsAvailable: 5 });
      const booking = (await book(alice, event.id, { tickets: 3 })).body;
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(2);

      const res = await cancel(alice, booking.id);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(5);
    });

    it('makes a sold-out event bookable again', async () => {
      const event = await newEvent({ seatsAvailable: 2 });
      const booking = (await book(alice, event.id, { tickets: 2 })).body;
      expect((await book(bob, event.id, { tickets: 1 })).status).toBe(409);
      await cancel(alice, booking.id);
      expect((await book(bob, event.id, { tickets: 1 })).status).toBe(201);
    });

    it('only lets the owner cancel', async () => {
      const event = await newEvent();
      const booking = (await book(alice, event.id, { tickets: 1 })).body;
      const res = await cancel(bob, booking.id);
      expect(res.status).toBe(403);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(9);
    });

    it('cannot cancel twice, and seats are not returned twice', async () => {
      const event = await newEvent({ seatsAvailable: 5 });
      const booking = (await book(alice, event.id, { tickets: 2 })).body;
      await cancel(alice, booking.id);
      const again = await cancel(alice, booking.id);
      expect(again.status).toBe(409);
      expect((await ctx.getEvent(alice, event.id))?.seatsAvailable).toBe(5);
    });

    it('cannot cancel once the event has started', async () => {
      const event = await newEvent({ dateTime: '2030-06-05T10:00:00.000Z', seatsAvailable: 5 });
      const booking = (await book(alice, event.id, { tickets: 1 })).body;
      clock.current = new Date('2030-06-05T10:00:01.000Z');
      const res = await cancel(alice, booking.id);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/);
      clock.current = new Date('2030-06-01T10:00:00.000Z');
    });

    it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
      expect((await cancel(alice, 99999)).status).toBe(404);
      expect((await request(ctx.app).post('/api/bookings/abc/cancel').set(ctx.auth(alice))).status).toBe(400);
    });
  });
});

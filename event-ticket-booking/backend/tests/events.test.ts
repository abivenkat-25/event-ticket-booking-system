import request from 'supertest';
import { clock, createTestApp } from './helpers';

describe('Events API', () => {
  const ctx = createTestApp();
  let admin: string;
  let user: string;

  beforeAll(async () => {
    admin = await ctx.adminToken();
    user = await ctx.register('fan@example.com');
  });

  describe('create', () => {
    it('lets an admin create an event (code normalised to upper case)', async () => {
      const res = await request(ctx.app).post('/api/events').set(ctx.auth(admin)).send(ctx.eventPayload({ code: 'new-1' }));
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ code: 'NEW-1', name: 'Jazz Night', seatsAvailable: 10, price: 500 });
      expect(res.body.id).toEqual(expect.any(Number));
    });

    it('forbids regular users', async () => {
      const res = await request(ctx.app).post('/api/events').set(ctx.auth(user)).send(ctx.eventPayload({ code: 'U-1' }));
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await ctx.createEvent(admin, { code: 'DUP-1' });
      const res = await request(ctx.app).post('/api/events').set(ctx.auth(admin)).send(ctx.eventPayload({ code: 'dup-1' }));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/DUP-1.*already in use/);
    });

    it.each([
      ['negative price', { code: 'V-1', price: -5 }],
      ['unknown category', { code: 'V-2', category: 'circus' }],
      ['bad date', { code: 'V-3', dateTime: 'tomorrow-ish' }],
      ['fractional seats', { code: 'V-4', seatsAvailable: 2.5 }],
      ['blank name', { code: 'V-5', name: '  ' }],
    ])('validates input: %s', async (_label, overrides) => {
      const res = await request(ctx.app).post('/api/events').set(ctx.auth(admin)).send(ctx.eventPayload(overrides));
      expect(res.status).toBe(400);
    });
  });

  describe('list and search', () => {
    beforeAll(async () => {
      await ctx.createEvent(admin, { code: 'S-ROCK', name: 'Rock Riot', venue: 'Fort Ground', category: 'concert', dateTime: '2030-08-01T12:00:00.000Z', price: 300 });
      await ctx.createEvent(admin, { code: 'S-CONF', name: 'Cloud Conf', venue: 'Tech Park', category: 'conference', dateTime: '2030-09-10T04:00:00.000Z', price: 2500 });
      await ctx.createEvent(admin, { code: 'S-PLAY', name: 'Hamlet Reimagined', venue: 'Fort Ground', category: 'theatre', dateTime: '2030-10-05T13:00:00.000Z', price: 900 });
    });

    const search = async (query: string) =>
      (await request(ctx.app).get(`/api/events/search?${query}`).set(ctx.auth(user))).body as { code: string }[];

    it('lists upcoming events soonest first and hides past ones', async () => {
      const res = await request(ctx.app).get('/api/events').set(ctx.auth(user));
      const dates = res.body.map((e: { dateTime: string }) => e.dateTime);
      expect(dates).toEqual([...dates].sort());

      clock.current = new Date('2030-08-15T00:00:00.000Z'); // Rock Riot is now in the past
      const later = await request(ctx.app).get('/api/events').set(ctx.auth(user));
      expect(later.body.map((e: { code: string }) => e.code)).not.toContain('S-ROCK');
      clock.current = new Date('2030-06-01T10:00:00.000Z');
    });

    it('searches by name (partial, case-insensitive)', async () => {
      expect((await search('name=cloud')).map((e) => e.code)).toEqual(['S-CONF']);
    });

    it('searches by venue', async () => {
      expect((await search('venue=fort')).map((e) => e.code)).toEqual(['S-ROCK', 'S-PLAY']);
    });

    it('searches by category', async () => {
      expect((await search('category=theatre')).map((e) => e.code)).toEqual(['S-PLAY']);
    });

    it('searches by date range, treating date-only bounds as whole days', async () => {
      expect((await search('from=2030-09-01&to=2030-10-05')).map((e) => e.code)).toEqual(['S-CONF', 'S-PLAY']);
    });

    it('searches by price range', async () => {
      expect((await search('minPrice=800&maxPrice=3000')).map((e) => e.code)).toEqual(['S-CONF', 'S-PLAY']);
    });

    it('combines filters and ignores blank ones', async () => {
      expect((await search('venue=fort&maxPrice=500&name=')).map((e) => e.code)).toEqual(['S-ROCK']);
    });

    it('rejects an invalid category filter', async () => {
      const res = await request(ctx.app).get('/api/events/search?category=circus').set(ctx.auth(user));
      expect(res.status).toBe(400);
    });
  });

  describe('update', () => {
    it('lets an admin update details but not by non-admins', async () => {
      const event = await ctx.createEvent(admin, { code: 'UPD-1' });
      const ok = await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(admin)).send({ name: 'Renamed', price: 750 });
      expect(ok.status).toBe(200);
      expect(ok.body).toMatchObject({ name: 'Renamed', price: 750, code: 'UPD-1' });

      const denied = await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(user)).send({ name: 'Hack' });
      expect(denied.status).toBe(403);
    });

    it('rejects changing the code to one already used', async () => {
      await ctx.createEvent(admin, { code: 'TAKEN-1' });
      const event = await ctx.createEvent(admin, { code: 'TAKEN-2' });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(admin)).send({ code: 'taken-1' });
      expect(res.status).toBe(409);
    });

    it('allows re-sending the event\'s own code', async () => {
      const event = await ctx.createEvent(admin, { code: 'SELF-1' });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(admin)).send({ code: 'SELF-1', name: 'Same code' });
      expect(res.status).toBe(200);
    });

    it('returns 404 for a missing event and 400 for an empty or invalid body', async () => {
      expect((await request(ctx.app).put('/api/events/99999').set(ctx.auth(admin)).send({ name: 'x' })).status).toBe(404);
      const event = await ctx.createEvent(admin, { code: 'EMPTY-1' });
      expect((await request(ctx.app).put(`/api/events/${event.id}`).set(ctx.auth(admin)).send({})).status).toBe(400);
      expect((await request(ctx.app).put('/api/events/abc').set(ctx.auth(admin)).send({ name: 'x' })).status).toBe(400);
    });
  });

  describe('delete', () => {
    it('deletes an event (admin only)', async () => {
      const event = await ctx.createEvent(admin, { code: 'DEL-1' });
      expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(ctx.auth(user))).status).toBe(403);
      expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(ctx.auth(admin))).status).toBe(204);
      expect(await ctx.getEvent(user, event.id)).toBeUndefined();
    });

    it('refuses to delete an event that has confirmed bookings', async () => {
      const event = await ctx.createEvent(admin, { code: 'DEL-2' });
      await request(ctx.app).post(`/api/events/${event.id}/book`).set(ctx.auth(user)).send({ tickets: 1 });
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(ctx.auth(admin));
      expect(res.status).toBe(409);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await request(ctx.app).delete('/api/events/99999').set(ctx.auth(admin))).status).toBe(404);
    });
  });

  describe('add seats', () => {
    it('adds seats (admin only)', async () => {
      const event = await ctx.createEvent(admin, { code: 'SEAT-1', seatsAvailable: 5 });
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(ctx.auth(admin)).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(55);
      expect((await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(ctx.auth(user)).send({ seats: 1 })).status).toBe(403);
    });

    it.each([0, -3, 1.5, '10'])('rejects invalid seats value %p', async (seats) => {
      const event = await ctx.createEvent(admin, { code: `SEAT-BAD-${String(seats)}`, seatsAvailable: 5 });
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(ctx.auth(admin)).send({ seats });
      expect(res.status).toBe(400);
      expect((await ctx.getEvent(user, event.id))?.seatsAvailable).toBe(5);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await request(ctx.app).post('/api/events/99999/add-seats').set(ctx.auth(admin)).send({ seats: 5 })).status).toBe(404);
    });
  });
});

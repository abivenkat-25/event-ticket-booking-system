import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { buildApp } from '../src/app';
import { openDatabase } from '../src/db';

/** A controllable clock so tests can move time past an event's start. */
export const clock = { current: new Date('2030-06-01T10:00:00.000Z') };

export const FUTURE = '2030-07-15T18:00:00.000Z';

export function createTestApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-test-'));
  const db = openDatabase(path.join(dir, 'test.db')); // real on-disk SQLite, not in-memory
  clock.current = new Date('2030-06-01T10:00:00.000Z');
  const { app, authService } = buildApp({ db, jwtSecret: 'test-secret', now: () => clock.current, bcryptRounds: 4 });

  const register = async (email: string, name = 'Test User') => {
    const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Password1!' });
    return res.body.token as string;
  };

  const adminToken = async (email = 'admin@test.com') => {
    await authService.createUserWithRole({ name: 'Admin', email, password: 'Password1!', role: 'admin' });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'Password1!' });
    return res.body.token as string;
  };

  const eventPayload = (overrides: Record<string, unknown> = {}) => ({
    code: 'EVT-1',
    name: 'Jazz Night',
    venue: 'Blue Hall',
    category: 'concert',
    dateTime: FUTURE,
    price: 500,
    seatsAvailable: 10,
    ...overrides,
  });

  const createEvent = async (admin: string, overrides: Record<string, unknown> = {}) => {
    const res = await request(app).post('/api/events').set('Authorization', `Bearer ${admin}`).send(eventPayload(overrides));
    return res.body as { id: number; seatsAvailable: number };
  };

  const getEvent = async (token: string, id: number) => {
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
    return (res.body as { id: number; seatsAvailable: number }[]).find((e) => e.id === id);
  };

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  return { app, db, register, adminToken, eventPayload, createEvent, getEvent, auth };
}

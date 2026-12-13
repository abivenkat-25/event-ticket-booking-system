import request from 'supertest';
import { createTestApp } from './helpers';

describe('Auth API', () => {
  const ctx = createTestApp();

  it('registers a user and returns a token without the password hash', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com', password: 'Password1!' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('rejects a duplicate email', async () => {
    await ctx.register('dup@example.com');
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ name: 'Again', email: 'DUP@example.com', password: 'Password1!' });
    expect(res.status).toBe(409);
  });

  it.each([
    ['invalid email', { name: 'A', email: 'nope', password: 'Password1!' }],
    ['short password', { name: 'A', email: 'a@b.com', password: 'short' }],
    ['missing name', { email: 'a@b.com', password: 'Password1!' }],
  ])('rejects registration with %s', async (_label, body) => {
    const res = await request(ctx.app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Validation failed/);
  });

  it('logs in with correct credentials', async () => {
    await ctx.register('login@example.com');
    const res = await request(ctx.app).post('/api/auth/login').send({ email: 'login@example.com', password: 'Password1!' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password and an unknown email with the same message', async () => {
    await ctx.register('wrong@example.com');
    const wrong = await request(ctx.app).post('/api/auth/login').send({ email: 'wrong@example.com', password: 'nope-nope' });
    const unknown = await request(ctx.app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Password1!' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });

  it('protects event endpoints from missing or bad tokens', async () => {
    expect((await request(ctx.app).get('/api/events')).status).toBe(401);
    const bad = await request(ctx.app).get('/api/events').set('Authorization', 'Bearer garbage');
    expect(bad.status).toBe(401);
  });

  it('rejects malformed JSON bodies clearly', async () => {
    const res = await request(ctx.app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown routes', async () => {
    const token = await ctx.register('route@example.com');
    const res = await request(ctx.app).get('/api/nothing').set(ctx.auth(token));
    expect(res.status).toBe(404);
  });
});

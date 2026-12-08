import request from 'supertest';
import { makeTestApp } from '../helpers/setup';

describe('Auth API', () => {
  const { app } = makeTestApp();
  const body = { username: 'roni', email: 'roni@test.com', password: 'password123' };

  it('POST /api/auth/register -> 201 with token', async () => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register with invalid data -> 400 with details', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'a', email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.details.fieldErrors).toHaveProperty('email');
  });

  it('POST /api/auth/register duplicate -> 409', async () => {
    expect((await request(app).post('/api/auth/register').send(body)).status).toBe(409);
  });

  it('POST /api/auth/login -> 200, then GET /api/auth/me with the token', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.username).toBe('roni');
  });

  it('POST /api/auth/login with wrong password -> 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: body.email, password: 'nope-nope' });
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me without or with a bad token -> 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });

  it('malformed JSON -> 400, unknown route -> 404', async () => {
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(bad.status).toBe(400);
    expect((await request(app).get('/api/nothing-here')).status).toBe(404);
  });
});

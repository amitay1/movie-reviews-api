import request from 'supertest';
import { createAdmin, makeTestApp, registerUser, sampleMovie } from '../helpers/setup';

describe('Movies API', () => {
  const { app, repos } = makeTestApp();
  let ownerToken: string;
  let otherToken: string;
  let adminToken: string;
  let movieId: string;

  beforeAll(async () => {
    ownerToken = (await registerUser(app)).token;
    otherToken = (await registerUser(app)).token;
    adminToken = await createAdmin(app, repos);
  });

  it('POST /api/movies requires authentication', async () => {
    expect((await request(app).post('/api/movies').send(sampleMovie)).status).toBe(401);
  });

  it('POST /api/movies validates the body', async () => {
    const res = await request(app).post('/api/movies').set('Authorization', `Bearer ${ownerToken}`).send({ title: '' });
    expect(res.status).toBe(400);
  });

  it('POST /api/movies -> 201', async () => {
    const res = await request(app).post('/api/movies').set('Authorization', `Bearer ${ownerToken}`).send(sampleMovie);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Inception', reviewCount: 0, averageRating: null });
    movieId = res.body.id;
  });

  it('GET /api/movies/:id is public and shows review stats', async () => {
    const res = await request(app).get(`/api/movies/${movieId}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('reviewCount', 0);
  });

  it('GET /api/movies supports search and pagination', async () => {
    await request(app).post('/api/movies').set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...sampleMovie, title: 'Up', releaseYear: 2009, genres: ['Animation'], director: 'Pete Docter', actors: ['Ed Asner'] });
    const all = await request(app).get('/api/movies?limit=1&page=2');
    expect(all.body).toMatchObject({ total: 2, page: 2, limit: 1 });
    const byGenre = await request(app).get('/api/movies?genre=animation');
    expect(byGenre.body.items.map((m: { title: string }) => m.title)).toEqual(['Up']);
    expect((await request(app).get('/api/movies?limit=1000')).status).toBe(400);
  });

  it('PUT /api/movies/:id -> 403 for a non-owner, 200 for the owner', async () => {
    const forbidden = await request(app).put(`/api/movies/${movieId}`).set('Authorization', `Bearer ${otherToken}`).send({ title: 'X' });
    expect(forbidden.status).toBe(403);
    const ok = await request(app).put(`/api/movies/${movieId}`).set('Authorization', `Bearer ${ownerToken}`).send({ description: 'Updated' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ description: 'Updated', title: 'Inception' });
  });

  it('GET /api/movies/:id for a missing movie -> 404', async () => {
    expect((await request(app).get('/api/movies/does-not-exist')).status).toBe(404);
  });

  it('DELETE /api/movies/:id -> admin can delete any movie', async () => {
    expect((await request(app).delete(`/api/movies/${movieId}`).set('Authorization', `Bearer ${otherToken}`)).status).toBe(403);
    expect((await request(app).delete(`/api/movies/${movieId}`).set('Authorization', `Bearer ${adminToken}`)).status).toBe(204);
    expect((await request(app).get(`/api/movies/${movieId}`)).status).toBe(404);
  });

  it('serves the Swagger spec', async () => {
    const res = await request(app).get('/api-docs.json');
    expect(res.status).toBe(200);
    expect(res.body.paths).toHaveProperty('/api/movies');
  });
});

import request from 'supertest';
import { makeTestApp, registerUser, sampleMovie } from '../helpers/setup';

describe('Reviews API (full user flow)', () => {
  const { app } = makeTestApp();
  let aliceToken: string;
  let bobToken: string;
  let movieId: string;
  let aliceReviewId: string;

  beforeAll(async () => {
    aliceToken = (await registerUser(app)).token;
    bobToken = (await registerUser(app)).token;
    const movie = await request(app).post('/api/movies').set('Authorization', `Bearer ${aliceToken}`).send(sampleMovie);
    movieId = movie.body.id;
  });

  it('POST review requires auth and a valid rating', async () => {
    expect((await request(app).post(`/api/movies/${movieId}/reviews`).send({ rating: 8 })).status).toBe(401);
    const bad = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${aliceToken}`).send({ rating: 42 });
    expect(bad.status).toBe(400);
  });

  it('two users review the movie and the movie shows the count and average', async () => {
    const a = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${aliceToken}`).send({ rating: 9, text: 'Loved it' });
    expect(a.status).toBe(201);
    aliceReviewId = a.body.id;
    await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${bobToken}`).send({ rating: 6 });
    const movie = await request(app).get(`/api/movies/${movieId}`);
    expect(movie.body).toMatchObject({ reviewCount: 2, averageRating: 7.5 });
  });

  it('a second review by the same user -> 409', async () => {
    const res = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${aliceToken}`).send({ rating: 1 });
    expect(res.status).toBe(409);
  });

  it('GET reviews of a movie is public and paginated', async () => {
    const res = await request(app).get(`/api/movies/${movieId}/reviews?limit=1`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 2, limit: 1 });
    expect((await request(app).get('/api/movies/missing/reviews')).status).toBe(404);
  });

  it('only the author can edit; the average updates', async () => {
    expect((await request(app).put(`/api/reviews/${aliceReviewId}`).set('Authorization', `Bearer ${bobToken}`).send({ rating: 1 })).status).toBe(403);
    const ok = await request(app).put(`/api/reviews/${aliceReviewId}`).set('Authorization', `Bearer ${aliceToken}`).send({ rating: 10 });
    expect(ok.status).toBe(200);
    expect((await request(app).get(`/api/movies/${movieId}`)).body.averageRating).toBe(8);
  });

  it('the author deletes the review', async () => {
    expect((await request(app).delete(`/api/reviews/${aliceReviewId}`).set('Authorization', `Bearer ${aliceToken}`)).status).toBe(204);
    expect((await request(app).get(`/api/reviews/${aliceReviewId}`)).status).toBe(404);
    expect((await request(app).get(`/api/movies/${movieId}`)).body.reviewCount).toBe(1);
  });
});

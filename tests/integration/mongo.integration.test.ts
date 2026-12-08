/**
 * Integration tests against a real MongoDB (in-memory server, downloaded on first run).
 * Runs the full HTTP flow through the Mongo repositories.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createMongoRepositories } from '../../src/repositories/mongo';
import { makeTestApp, registerUser, sampleMovie } from '../helpers/setup';

describe('Integration: API + MongoDB', () => {
  let mongo: MongoMemoryServer;
  const { app, repos } = makeTestApp(createMongoRepositories());

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  it('persists users, movies and reviews and aggregates ratings', async () => {
    const alice = await registerUser(app);
    const bob = await registerUser(app);
    const movie = await request(app).post('/api/movies').set('Authorization', `Bearer ${alice.token}`).send(sampleMovie);
    expect(movie.status).toBe(201);
    expect(movie.body.createdBy).toBe(alice.user.id);

    await request(app).post(`/api/movies/${movie.body.id}/reviews`).set('Authorization', `Bearer ${alice.token}`).send({ rating: 8 });
    await request(app).post(`/api/movies/${movie.body.id}/reviews`).set('Authorization', `Bearer ${bob.token}`).send({ rating: 5 });

    const details = await request(app).get(`/api/movies/${movie.body.id}`);
    expect(details.body).toMatchObject({ reviewCount: 2, averageRating: 6.5 });

    const search = await request(app).get('/api/movies?title=incep');
    expect(search.body.items[0]).toMatchObject({ title: 'Inception', reviewCount: 2 });
  });

  it('enforces one review per user per movie at the database level', async () => {
    const movie = await repos.movies.create({ ...sampleMovie, createdBy: new mongoose.Types.ObjectId().toString() });
    const userId = new mongoose.Types.ObjectId().toString();
    await repos.reviews.create({ movieId: movie.id, userId, rating: 7, text: '' });
    await expect(repos.reviews.create({ movieId: movie.id, userId, rating: 3, text: '' })).rejects.toMatchObject({ code: 11000 });
  });

  it('treats malformed ObjectIds as not found instead of crashing', async () => {
    expect((await request(app).get('/api/movies/not-an-object-id')).status).toBe(404);
    expect(await repos.users.findById('bad')).toBeNull();
  });

  it('cascades review deletion when a movie is deleted', async () => {
    const user = await registerUser(app);
    const movie = await request(app).post('/api/movies').set('Authorization', `Bearer ${user.token}`).send({ ...sampleMovie, title: 'Temp' });
    await request(app).post(`/api/movies/${movie.body.id}/reviews`).set('Authorization', `Bearer ${user.token}`).send({ rating: 4 });
    expect((await request(app).delete(`/api/movies/${movie.body.id}`).set('Authorization', `Bearer ${user.token}`)).status).toBe(204);
    expect((await repos.reviews.listByMovie(movie.body.id, 1, 10)).total).toBe(0);
  });
});

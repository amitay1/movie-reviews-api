import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app';
import { Repositories } from '../../src/repositories/interfaces';
import { createMemoryRepositories } from '../../src/repositories/memory';

export const authOptions = { jwtSecret: 'test-secret', jwtExpiresIn: '1h', saltRounds: 4 };

export const makeTestApp = (repos: Repositories = createMemoryRepositories()) => ({
  repos,
  app: createApp(repos, authOptions),
});

let counter = 0;
export const registerUser = async (app: ReturnType<typeof createApp>) => {
  counter += 1;
  const res = await request(app).post('/api/auth/register').send({
    username: `user${counter}`, email: `user${counter}@test.com`, password: 'password123',
  });
  return { token: res.body.token as string, user: res.body.user as { id: string } };
};

/** Admins cannot self-register; tests create one directly in the repository and log in. */
export const createAdmin = async (app: ReturnType<typeof createApp>, repos: Repositories) => {
  await repos.users.create({
    username: 'admin', email: 'admin@test.com', role: 'admin', passwordHash: await bcrypt.hash('adminpass1', 4),
  });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass1' });
  return res.body.token as string;
};

export const sampleMovie = {
  title: 'Inception',
  releaseYear: 2010,
  genres: ['Sci-Fi', 'Thriller'],
  director: 'Christopher Nolan',
  actors: ['Leonardo DiCaprio', 'Elliot Page'],
  description: 'Dream heist.',
};

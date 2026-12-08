import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { AuthController } from './controllers/AuthController';
import { MovieController } from './controllers/MovieController';
import { ReviewController } from './controllers/ReviewController';
import { openApiSpec } from './docs/openapi';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { Repositories } from './repositories/interfaces';
import { buildRouter } from './routes';
import { AuthOptions, AuthService } from './services/AuthService';
import { MovieService } from './services/MovieService';
import { ReviewService } from './services/ReviewService';

/**
 * Composition root: wires repositories -> services -> controllers -> routes.
 * The repositories are injected, so the same app runs on MongoDB in production
 * and on in-memory repositories in tests.
 */
export const createApp = (repos: Repositories, authOptions: AuthOptions) => {
  const authService = new AuthService(repos.users, authOptions);
  const movieService = new MovieService(repos.movies, repos.reviews);
  const reviewService = new ReviewService(repos.reviews, repos.movies);

  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
  app.get('/api-docs.json', (_req, res) => { res.json(openApiSpec); });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api', buildRouter({
    auth: new AuthController(authService),
    movies: new MovieController(movieService),
    reviews: new ReviewController(reviewService),
  }, authService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

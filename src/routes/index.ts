import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { MovieController } from '../controllers/MovieController';
import { ReviewController } from '../controllers/ReviewController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AuthService } from '../services/AuthService';
import {
  loginSchema, movieCreateSchema, movieQuerySchema, movieUpdateSchema, paginationSchema,
  registerSchema, reviewCreateSchema, reviewUpdateSchema,
} from '../validation/schemas';

interface Controllers {
  auth: AuthController;
  movies: MovieController;
  reviews: ReviewController;
}

/**
 * Access rules (decided by us, the assignment left them open):
 * - Reading movies and reviews is public.
 * - Creating movies/reviews requires a logged-in user.
 * - Editing/deleting is allowed to the creator or an admin.
 */
export const buildRouter = (c: Controllers, authService: AuthService) => {
  const router = Router();
  const auth = requireAuth(authService);

  router.post('/auth/register', validate(registerSchema), c.auth.register);
  router.post('/auth/login', validate(loginSchema), c.auth.login);
  router.get('/auth/me', auth, c.auth.me);

  router.get('/movies', validate(movieQuerySchema, 'query'), c.movies.list);
  router.post('/movies', auth, validate(movieCreateSchema), c.movies.create);
  router.get('/movies/:id', c.movies.get);
  router.put('/movies/:id', auth, validate(movieUpdateSchema), c.movies.update);
  router.delete('/movies/:id', auth, c.movies.remove);

  router.get('/movies/:movieId/reviews', validate(paginationSchema, 'query'), c.reviews.listForMovie);
  router.post('/movies/:movieId/reviews', auth, validate(reviewCreateSchema), c.reviews.create);
  router.get('/reviews/:id', c.reviews.get);
  router.put('/reviews/:id', auth, validate(reviewUpdateSchema), c.reviews.update);
  router.delete('/reviews/:id', auth, c.reviews.remove);

  return router;
};

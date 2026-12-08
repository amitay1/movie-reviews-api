import { AppError } from '../errors/AppError';
import { Review, ReviewUpdate } from '../models/types';
import { MovieRepository, ReviewRepository } from '../repositories/interfaces';
import { Actor, assertOwnerOrAdmin } from './permissions';

export class ReviewService {
  constructor(private readonly reviews: ReviewRepository, private readonly movies: MovieRepository) {}

  async create(actor: Actor, movieId: string, data: { rating: number; text: string }): Promise<Review> {
    await this.ensureMovieExists(movieId);
    if (await this.reviews.findByMovieAndUser(movieId, actor.id)) {
      throw AppError.conflict('You have already reviewed this movie. Edit your existing review instead.');
    }
    return this.reviews.create({ movieId, userId: actor.id, rating: data.rating, text: data.text });
  }

  async listForMovie(movieId: string, page: number, limit: number) {
    await this.ensureMovieExists(movieId);
    return this.reviews.listByMovie(movieId, page, limit);
  }

  async getById(id: string): Promise<Review> {
    const review = await this.reviews.findById(id);
    if (!review) throw AppError.notFound('Review not found');
    return review;
  }

  async update(actor: Actor, id: string, data: ReviewUpdate): Promise<Review> {
    const review = await this.getById(id);
    assertOwnerOrAdmin(actor, review.userId);
    return (await this.reviews.update(id, data))!;
  }

  async delete(actor: Actor, id: string): Promise<void> {
    const review = await this.getById(id);
    assertOwnerOrAdmin(actor, review.userId);
    await this.reviews.delete(id);
  }

  private async ensureMovieExists(movieId: string) {
    if (!(await this.movies.findById(movieId))) throw AppError.notFound('Movie not found');
  }
}

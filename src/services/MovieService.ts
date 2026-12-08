import { AppError } from '../errors/AppError';
import { MovieQuery, MovieUpdate, MovieWithStats, NewMovie, Paginated } from '../models/types';
import { MovieRepository, ReviewRepository } from '../repositories/interfaces';
import { Actor, assertOwnerOrAdmin } from './permissions';

export class MovieService {
  constructor(private readonly movies: MovieRepository, private readonly reviews: ReviewRepository) {}

  async create(actor: Actor, data: Omit<NewMovie, 'createdBy'>): Promise<MovieWithStats> {
    const movie = await this.movies.create({ ...data, createdBy: actor.id });
    return { ...movie, reviewCount: 0, averageRating: null };
  }

  async getById(id: string): Promise<MovieWithStats> {
    const movie = await this.movies.findById(id);
    if (!movie) throw AppError.notFound('Movie not found');
    const stats = await this.reviews.statsForMovie(id);
    return { ...movie, ...stats };
  }

  async search(query: MovieQuery): Promise<Paginated<MovieWithStats>> {
    const result = await this.movies.search(query);
    const stats = await this.reviews.statsForMovies(result.items.map((m) => m.id));
    return {
      ...result,
      items: result.items.map((m) => ({ ...m, ...(stats.get(m.id) ?? { reviewCount: 0, averageRating: null }) })),
    };
  }

  async update(actor: Actor, id: string, data: MovieUpdate): Promise<MovieWithStats> {
    const movie = await this.movies.findById(id);
    if (!movie) throw AppError.notFound('Movie not found');
    assertOwnerOrAdmin(actor, movie.createdBy);
    await this.movies.update(id, data);
    return this.getById(id);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    const movie = await this.movies.findById(id);
    if (!movie) throw AppError.notFound('Movie not found');
    assertOwnerOrAdmin(actor, movie.createdBy);
    // Reviews have no meaning without their movie, so they are removed with it.
    await this.reviews.deleteByMovie(id);
    await this.movies.delete(id);
  }
}

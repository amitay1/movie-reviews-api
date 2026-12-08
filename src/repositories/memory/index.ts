import { randomUUID } from 'crypto';
import {
  Movie, MovieQuery, Paginated, RatingStats, Review, User,
} from '../../models/types';
import { round1 } from '../../utils';
import { MovieRepository, Repositories, ReviewRepository, UserRepository } from '../interfaces';

/**
 * In-memory implementations of the repositories.
 * Used by the unit and API tests (fast, no database needed) and documents
 * that the business logic does not depend on MongoDB (Dependency Inversion).
 */
const paginate = <T>(all: T[], page: number, limit: number): Paginated<T> => ({
  items: all.slice((page - 1) * limit, page * limit),
  total: all.length,
  page,
  limit,
});
const includesCI = (hay: string, needle: string) => hay.toLowerCase().includes(needle.toLowerCase());

export class MemoryUserRepository implements UserRepository {
  private users = new Map<string, User>();
  async create(data: Parameters<UserRepository['create']>[0]) {
    const user: User = { ...data, email: data.email.toLowerCase(), id: randomUUID(), createdAt: new Date() };
    this.users.set(user.id, user);
    return { ...user };
  }
  async findById(id: string) {
    const u = this.users.get(id);
    return u ? { ...u } : null;
  }
  async findByEmail(email: string) {
    const u = [...this.users.values()].find((x) => x.email === email.toLowerCase());
    return u ? { ...u } : null;
  }
  async findByUsername(username: string) {
    const u = [...this.users.values()].find((x) => x.username === username);
    return u ? { ...u } : null;
  }
}

export class MemoryMovieRepository implements MovieRepository {
  private movies = new Map<string, Movie>();
  async create(data: Parameters<MovieRepository['create']>[0]) {
    const now = new Date();
    const movie: Movie = { ...data, id: randomUUID(), createdAt: now, updatedAt: now };
    this.movies.set(movie.id, movie);
    return { ...movie };
  }
  async findById(id: string) {
    const m = this.movies.get(id);
    return m ? { ...m } : null;
  }
  async search(q: MovieQuery) {
    const all = [...this.movies.values()]
      .filter((m) => !q.title || includesCI(m.title, q.title))
      .filter((m) => !q.director || includesCI(m.director, q.director))
      .filter((m) => !q.genre || m.genres.some((g) => g.toLowerCase() === q.genre!.toLowerCase()))
      .filter((m) => !q.actor || m.actors.some((a) => includesCI(a, q.actor!)))
      .filter((m) => !q.year || m.releaseYear === q.year)
      .sort((a, b) => a.title.localeCompare(b.title));
    return paginate(all, q.page, q.limit);
  }
  async update(id: string, data: Parameters<MovieRepository['update']>[1]) {
    const m = this.movies.get(id);
    if (!m) return null;
    const updated = { ...m, ...data, updatedAt: new Date() };
    this.movies.set(id, updated);
    return { ...updated };
  }
  async delete(id: string) {
    return this.movies.delete(id);
  }
}

export class MemoryReviewRepository implements ReviewRepository {
  private reviews = new Map<string, Review>();
  async create(data: Parameters<ReviewRepository['create']>[0]) {
    const now = new Date();
    const review: Review = { ...data, id: randomUUID(), createdAt: now, updatedAt: now };
    this.reviews.set(review.id, review);
    return { ...review };
  }
  async findById(id: string) {
    const r = this.reviews.get(id);
    return r ? { ...r } : null;
  }
  async findByMovieAndUser(movieId: string, userId: string) {
    const r = [...this.reviews.values()].find((x) => x.movieId === movieId && x.userId === userId);
    return r ? { ...r } : null;
  }
  async listByMovie(movieId: string, page: number, limit: number) {
    const all = [...this.reviews.values()]
      .filter((r) => r.movieId === movieId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return paginate(all, page, limit);
  }
  async update(id: string, data: Parameters<ReviewRepository['update']>[1]) {
    const r = this.reviews.get(id);
    if (!r) return null;
    const updated = { ...r, ...data, updatedAt: new Date() };
    this.reviews.set(id, updated);
    return { ...updated };
  }
  async delete(id: string) {
    return this.reviews.delete(id);
  }
  async deleteByMovie(movieId: string) {
    let n = 0;
    for (const [id, r] of this.reviews) if (r.movieId === movieId) { this.reviews.delete(id); n += 1; }
    return n;
  }
  async statsForMovie(movieId: string): Promise<RatingStats> {
    return (await this.statsForMovies([movieId])).get(movieId) ?? { reviewCount: 0, averageRating: null };
  }
  async statsForMovies(movieIds: string[]) {
    const map = new Map<string, RatingStats>();
    for (const id of movieIds) {
      const ratings = [...this.reviews.values()].filter((r) => r.movieId === id).map((r) => r.rating);
      if (ratings.length) {
        map.set(id, { reviewCount: ratings.length, averageRating: round1(ratings.reduce((a, b) => a + b, 0) / ratings.length) });
      }
    }
    return map;
  }
}

export const createMemoryRepositories = (): Repositories => ({
  users: new MemoryUserRepository(),
  movies: new MemoryMovieRepository(),
  reviews: new MemoryReviewRepository(),
});

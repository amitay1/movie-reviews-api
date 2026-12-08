import { Types } from 'mongoose';
import { MovieModel, ReviewModel, UserModel } from '../../models/mongoose';
import {
  Movie, MovieQuery, Paginated, RatingStats, Review, User,
} from '../../models/types';
import { escapeRegex, round1 } from '../../utils';
import { MovieRepository, Repositories, ReviewRepository, UserRepository } from '../interfaces';

// Documents are converted with toJSON() so the rest of the app works with plain objects (id instead of _id).
const plain = <T>(doc: { toJSON(): unknown } | null): T | null => {
  if (!doc) return null;
  const obj = doc.toJSON() as Record<string, unknown>;
  for (const key of ['createdBy', 'movieId', 'userId']) {
    if (obj[key] instanceof Types.ObjectId) obj[key] = String(obj[key]);
  }
  return obj as T;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);

export class MongoUserRepository implements UserRepository {
  async create(data: Parameters<UserRepository['create']>[0]) {
    return plain<User>(await UserModel.create(data))!;
  }
  async findById(id: string) {
    if (!isValidId(id)) return null;
    return plain<User>(await UserModel.findById(id));
  }
  async findByEmail(email: string) {
    return plain<User>(await UserModel.findOne({ email: email.toLowerCase() }));
  }
  async findByUsername(username: string) {
    return plain<User>(await UserModel.findOne({ username }));
  }
}

export class MongoMovieRepository implements MovieRepository {
  async create(data: Parameters<MovieRepository['create']>[0]) {
    return plain<Movie>(await MovieModel.create(data))!;
  }
  async findById(id: string) {
    if (!isValidId(id)) return null;
    return plain<Movie>(await MovieModel.findById(id));
  }
  async search(q: MovieQuery): Promise<Paginated<Movie>> {
    const filter: Record<string, unknown> = {};
    if (q.title) filter.title = { $regex: escapeRegex(q.title), $options: 'i' };
    if (q.director) filter.director = { $regex: escapeRegex(q.director), $options: 'i' };
    if (q.genre) filter.genres = { $regex: `^${escapeRegex(q.genre)}$`, $options: 'i' };
    if (q.actor) filter.actors = { $regex: escapeRegex(q.actor), $options: 'i' };
    if (q.year) filter.releaseYear = q.year;
    const [docs, total] = await Promise.all([
      MovieModel.find(filter).sort({ title: 1 }).skip((q.page - 1) * q.limit).limit(q.limit),
      MovieModel.countDocuments(filter),
    ]);
    return { items: docs.map((d) => plain<Movie>(d)!), total, page: q.page, limit: q.limit };
  }
  async update(id: string, data: Parameters<MovieRepository['update']>[1]) {
    if (!isValidId(id)) return null;
    return plain<Movie>(await MovieModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }));
  }
  async delete(id: string) {
    if (!isValidId(id)) return false;
    return (await MovieModel.findByIdAndDelete(id)) !== null;
  }
}

export class MongoReviewRepository implements ReviewRepository {
  async create(data: Parameters<ReviewRepository['create']>[0]) {
    return plain<Review>(await ReviewModel.create(data))!;
  }
  async findById(id: string) {
    if (!isValidId(id)) return null;
    return plain<Review>(await ReviewModel.findById(id));
  }
  async findByMovieAndUser(movieId: string, userId: string) {
    if (!isValidId(movieId) || !isValidId(userId)) return null;
    return plain<Review>(await ReviewModel.findOne({ movieId, userId }));
  }
  async listByMovie(movieId: string, page: number, limit: number): Promise<Paginated<Review>> {
    const [docs, total] = await Promise.all([
      ReviewModel.find({ movieId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      ReviewModel.countDocuments({ movieId }),
    ]);
    return { items: docs.map((d) => plain<Review>(d)!), total, page, limit };
  }
  async update(id: string, data: Parameters<ReviewRepository['update']>[1]) {
    if (!isValidId(id)) return null;
    return plain<Review>(await ReviewModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }));
  }
  async delete(id: string) {
    if (!isValidId(id)) return false;
    return (await ReviewModel.findByIdAndDelete(id)) !== null;
  }
  async deleteByMovie(movieId: string) {
    const res = await ReviewModel.deleteMany({ movieId });
    return res.deletedCount ?? 0;
  }
  async statsForMovie(movieId: string): Promise<RatingStats> {
    return (await this.statsForMovies([movieId])).get(movieId) ?? { reviewCount: 0, averageRating: null };
  }
  async statsForMovies(movieIds: string[]) {
    const ids = movieIds.filter(isValidId).map((id) => new Types.ObjectId(id));
    const rows = await ReviewModel.aggregate<{ _id: Types.ObjectId; count: number; avg: number }>([
      { $match: { movieId: { $in: ids } } },
      { $group: { _id: '$movieId', count: { $sum: 1 }, avg: { $avg: '$rating' } } },
    ]);
    const map = new Map<string, RatingStats>();
    for (const r of rows) map.set(String(r._id), { reviewCount: r.count, averageRating: round1(r.avg) });
    return map;
  }
}

export const createMongoRepositories = (): Repositories => ({
  users: new MongoUserRepository(),
  movies: new MongoMovieRepository(),
  reviews: new MongoReviewRepository(),
});

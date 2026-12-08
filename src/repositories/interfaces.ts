import {
  Movie, MovieQuery, MovieUpdate, NewMovie, NewReview, NewUser, Paginated,
  RatingStats, Review, ReviewUpdate, User,
} from '../models/types';

export interface UserRepository {
  create(data: NewUser): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
}

export interface MovieRepository {
  create(data: NewMovie): Promise<Movie>;
  findById(id: string): Promise<Movie | null>;
  search(query: MovieQuery): Promise<Paginated<Movie>>;
  update(id: string, data: MovieUpdate): Promise<Movie | null>;
  delete(id: string): Promise<boolean>;
}

export interface ReviewRepository {
  create(data: NewReview): Promise<Review>;
  findById(id: string): Promise<Review | null>;
  findByMovieAndUser(movieId: string, userId: string): Promise<Review | null>;
  listByMovie(movieId: string, page: number, limit: number): Promise<Paginated<Review>>;
  update(id: string, data: ReviewUpdate): Promise<Review | null>;
  delete(id: string): Promise<boolean>;
  deleteByMovie(movieId: string): Promise<number>;
  statsForMovie(movieId: string): Promise<RatingStats>;
  statsForMovies(movieIds: string[]): Promise<Map<string, RatingStats>>;
}

export interface Repositories {
  users: UserRepository;
  movies: MovieRepository;
  reviews: ReviewRepository;
}

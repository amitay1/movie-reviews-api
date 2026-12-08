export type Role = 'user' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Movie {
  id: string;
  title: string;
  releaseYear: number;
  genres: string[];
  director: string;
  actors: string[];
  description: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MovieWithStats extends Movie {
  reviewCount: number;
  averageRating: number | null;
}

export interface Review {
  id: string;
  movieId: string;
  userId: string;
  rating: number;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export type NewUser = Pick<User, 'username' | 'email' | 'passwordHash' | 'role'>;
export type NewMovie = Pick<Movie, 'title' | 'releaseYear' | 'genres' | 'director' | 'actors' | 'description' | 'createdBy'>;
export type MovieUpdate = Partial<Omit<NewMovie, 'createdBy'>>;
export type NewReview = Pick<Review, 'movieId' | 'userId' | 'rating' | 'text'>;
export type ReviewUpdate = Partial<Pick<Review, 'rating' | 'text'>>;

export interface MovieQuery {
  title?: string;
  genre?: string;
  director?: string;
  actor?: string;
  year?: number;
  page: number;
  limit: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface RatingStats {
  reviewCount: number;
  averageRating: number | null;
}

import { z } from 'zod';

const currentYear = new Date().getFullYear();
const trimmed = (max: number) => z.string().trim().min(1).max(max);

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Only letters, digits and underscore'),
  email: z.email(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

const movieFields = {
  title: trimmed(200),
  releaseYear: z.number().int().min(1888).max(currentYear + 5),
  genres: z.array(trimmed(50)).max(10),
  director: trimmed(100),
  actors: z.array(trimmed(100)).max(50),
  description: z.string().trim().max(5000),
};

export const movieCreateSchema = z.object({
  ...movieFields,
  genres: movieFields.genres.default([]),
  actors: movieFields.actors.default([]),
  description: movieFields.description.default(''),
});

// No defaults on update: a missing field means "leave unchanged".
export const movieUpdateSchema = z
  .object(movieFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required');

export const movieQuerySchema = z.object({
  title: z.string().trim().min(1).optional(),
  genre: z.string().trim().min(1).optional(),
  director: z.string().trim().min(1).optional(),
  actor: z.string().trim().min(1).optional(),
  year: z.coerce.number().int().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const paginationSchema = movieQuerySchema.pick({ page: true, limit: true });

const reviewFields = {
  rating: z.number().int().min(1).max(10),
  text: z.string().trim().max(5000),
};

export const reviewCreateSchema = z.object({ ...reviewFields, text: reviewFields.text.default('') });

export const reviewUpdateSchema = z
  .object(reviewFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required');

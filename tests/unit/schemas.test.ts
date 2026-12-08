import { movieCreateSchema, movieUpdateSchema, reviewCreateSchema, reviewUpdateSchema } from '../../src/validation/schemas';
import { sampleMovie } from '../helpers/setup';

describe('validation schemas', () => {
  it('accepts a valid movie and fills defaults', () => {
    const parsed = movieCreateSchema.parse({ title: 'X', releaseYear: 2000, director: 'Y' });
    expect(parsed).toMatchObject({ genres: [], actors: [], description: '' });
  });

  it('rejects an impossible release year and an empty title', () => {
    expect(movieCreateSchema.safeParse({ ...sampleMovie, releaseYear: 1500 }).success).toBe(false);
    expect(movieCreateSchema.safeParse({ ...sampleMovie, title: '   ' }).success).toBe(false);
  });

  it('does not invent defaults on partial updates', () => {
    expect(movieUpdateSchema.parse({ title: 'New' })).toEqual({ title: 'New' });
    expect(reviewUpdateSchema.parse({ rating: 4 })).toEqual({ rating: 4 });
  });

  it('rejects an empty update body', () => {
    expect(movieUpdateSchema.safeParse({}).success).toBe(false);
    expect(reviewUpdateSchema.safeParse({}).success).toBe(false);
  });

  it('accepts ratings 1-10 integers only', () => {
    expect(reviewCreateSchema.safeParse({ rating: 10 }).success).toBe(true);
    expect(reviewCreateSchema.safeParse({ rating: 0 }).success).toBe(false);
    expect(reviewCreateSchema.safeParse({ rating: 11 }).success).toBe(false);
    expect(reviewCreateSchema.safeParse({ rating: 7.5 }).success).toBe(false);
  });
});

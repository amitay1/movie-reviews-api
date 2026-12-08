import { MemoryMovieRepository, MemoryReviewRepository } from '../../src/repositories/memory';
import { ReviewService } from '../../src/services/ReviewService';
import { Actor } from '../../src/services/permissions';
import { sampleMovie } from '../helpers/setup';

describe('ReviewService', () => {
  let service: ReviewService;
  let movieId: string;
  const author: Actor = { id: 'author-1', role: 'user' };
  const other: Actor = { id: 'other-1', role: 'user' };
  const admin: Actor = { id: 'admin-1', role: 'admin' };

  beforeEach(async () => {
    const movies = new MemoryMovieRepository();
    service = new ReviewService(new MemoryReviewRepository(), movies);
    movieId = (await movies.create({ ...sampleMovie, createdBy: 'someone' })).id;
  });

  it('creates a review linked to the movie and the author', async () => {
    const review = await service.create(author, movieId, { rating: 9, text: 'Great' });
    expect(review).toMatchObject({ movieId, userId: author.id, rating: 9, text: 'Great' });
  });

  it('refuses a review for a movie that does not exist', async () => {
    await expect(service.create(author, 'nope', { rating: 5, text: '' })).rejects.toMatchObject({ statusCode: 404 });
  });

  it('allows only one review per user per movie', async () => {
    await service.create(author, movieId, { rating: 9, text: '' });
    await expect(service.create(author, movieId, { rating: 3, text: '' })).rejects.toMatchObject({ statusCode: 409 });
  });

  it('lets only the author or an admin edit and delete', async () => {
    const review = await service.create(author, movieId, { rating: 9, text: 'Great' });
    await expect(service.update(other, review.id, { rating: 1 })).rejects.toMatchObject({ statusCode: 403 });
    const updated = await service.update(author, review.id, { rating: 7 });
    expect(updated).toMatchObject({ rating: 7, text: 'Great' });
    await expect(service.delete(other, review.id)).rejects.toMatchObject({ statusCode: 403 });
    await service.delete(admin, review.id);
    await expect(service.getById(review.id)).rejects.toMatchObject({ statusCode: 404 });
  });
});

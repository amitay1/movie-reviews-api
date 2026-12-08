import { MemoryMovieRepository, MemoryReviewRepository } from '../../src/repositories/memory';
import { MovieService } from '../../src/services/MovieService';
import { Actor } from '../../src/services/permissions';
import { sampleMovie } from '../helpers/setup';

describe('MovieService', () => {
  let movies: MemoryMovieRepository;
  let reviews: MemoryReviewRepository;
  let service: MovieService;
  const owner: Actor = { id: 'owner-1', role: 'user' };
  const stranger: Actor = { id: 'stranger-1', role: 'user' };
  const admin: Actor = { id: 'admin-1', role: 'admin' };

  beforeEach(() => {
    movies = new MemoryMovieRepository();
    reviews = new MemoryReviewRepository();
    service = new MovieService(movies, reviews);
  });

  it('stores the creator and starts with no reviews', async () => {
    const movie = await service.create(owner, sampleMovie);
    expect(movie).toMatchObject({ title: 'Inception', createdBy: owner.id, reviewCount: 0, averageRating: null });
  });

  it('returns review count and average rating (rounded to one decimal)', async () => {
    const movie = await service.create(owner, sampleMovie);
    await reviews.create({ movieId: movie.id, userId: 'a', rating: 8, text: '' });
    await reviews.create({ movieId: movie.id, userId: 'b', rating: 9, text: '' });
    await reviews.create({ movieId: movie.id, userId: 'c', rating: 9, text: '' });
    const details = await service.getById(movie.id);
    expect(details.reviewCount).toBe(3);
    expect(details.averageRating).toBe(8.7);
  });

  it('throws 404 for a missing movie', async () => {
    await expect(service.getById('missing')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('lets only the creator or an admin update', async () => {
    const movie = await service.create(owner, sampleMovie);
    await expect(service.update(stranger, movie.id, { title: 'Hacked' })).rejects.toMatchObject({ statusCode: 403 });
    expect((await service.update(owner, movie.id, { title: 'Inception (2010)' })).title).toBe('Inception (2010)');
    expect((await service.update(admin, movie.id, { releaseYear: 2011 })).releaseYear).toBe(2011);
  });

  it('deletes the movie together with its reviews', async () => {
    const movie = await service.create(owner, sampleMovie);
    await reviews.create({ movieId: movie.id, userId: 'a', rating: 7, text: '' });
    await expect(service.delete(stranger, movie.id)).rejects.toMatchObject({ statusCode: 403 });
    await service.delete(owner, movie.id);
    expect(await movies.findById(movie.id)).toBeNull();
    expect((await reviews.listByMovie(movie.id, 1, 10)).total).toBe(0);
  });

  it('searches by title, genre, director, actor and year with pagination', async () => {
    await service.create(owner, sampleMovie);
    await service.create(owner, { ...sampleMovie, title: 'Interstellar', releaseYear: 2014, genres: ['Sci-Fi', 'Drama'], actors: ['Matthew McConaughey'] });
    await service.create(owner, { ...sampleMovie, title: 'Amelie', releaseYear: 2001, genres: ['Comedy'], director: 'Jean-Pierre Jeunet', actors: ['Audrey Tautou'] });
    const base = { page: 1, limit: 20 };
    expect((await service.search({ ...base, title: 'inter' })).items.map((m) => m.title)).toEqual(['Interstellar']);
    expect((await service.search({ ...base, genre: 'sci-fi' })).total).toBe(2);
    expect((await service.search({ ...base, director: 'jeunet' })).items[0].title).toBe('Amelie');
    expect((await service.search({ ...base, actor: 'dicaprio' })).total).toBe(1);
    expect((await service.search({ ...base, year: 2014 })).items[0].title).toBe('Interstellar');
    const page2 = await service.search({ page: 2, limit: 2 });
    expect(page2).toMatchObject({ total: 3, page: 2 });
    expect(page2.items).toHaveLength(1);
  });
});

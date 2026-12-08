import { Request, Response } from 'express';
import { getActor } from '../middleware/auth';
import { ReviewService } from '../services/ReviewService';

export class ReviewController {
  constructor(private readonly reviews: ReviewService) {}

  listForMovie = async (req: Request<{ movieId: string }>, res: Response) => {
    const { page, limit } = res.locals.query;
    res.json(await this.reviews.listForMovie(req.params.movieId, page, limit));
  };

  create = async (req: Request<{ movieId: string }>, res: Response) => {
    res.status(201).json(await this.reviews.create(getActor(res), req.params.movieId, res.locals.body));
  };

  get = async (req: Request<{ id: string }>, res: Response) => {
    res.json(await this.reviews.getById(req.params.id));
  };

  update = async (req: Request<{ id: string }>, res: Response) => {
    res.json(await this.reviews.update(getActor(res), req.params.id, res.locals.body));
  };

  remove = async (req: Request<{ id: string }>, res: Response) => {
    await this.reviews.delete(getActor(res), req.params.id);
    res.status(204).send();
  };
}

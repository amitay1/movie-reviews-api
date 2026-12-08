import { Request, Response } from 'express';
import { getActor } from '../middleware/auth';
import { MovieService } from '../services/MovieService';

export class MovieController {
  constructor(private readonly movies: MovieService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.movies.search(res.locals.query));
  };

  get = async (req: Request<{ id: string }>, res: Response) => {
    res.json(await this.movies.getById(req.params.id));
  };

  create = async (_req: Request, res: Response) => {
    res.status(201).json(await this.movies.create(getActor(res), res.locals.body));
  };

  update = async (req: Request<{ id: string }>, res: Response) => {
    res.json(await this.movies.update(getActor(res), req.params.id, res.locals.body));
  };

  remove = async (req: Request<{ id: string }>, res: Response) => {
    await this.movies.delete(getActor(res), req.params.id);
    res.status(204).send();
  };
}

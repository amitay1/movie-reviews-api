import { Request, Response } from 'express';
import { getActor } from '../middleware/auth';
import { AuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (_req: Request, res: Response) => {
    res.status(201).json(await this.auth.register(res.locals.body));
  };

  login = async (_req: Request, res: Response) => {
    res.json(await this.auth.login(res.locals.body));
  };

  me = async (_req: Request, res: Response) => {
    res.json(await this.auth.getProfile(getActor(res).id));
  };
}

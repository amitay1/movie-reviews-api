import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { AuthService } from '../services/AuthService';
import { Actor } from '../services/permissions';

export const getActor = (res: Response): Actor => res.locals.actor as Actor;

export const requireAuth = (auth: AuthService) => (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(AppError.unauthorized());
  const payload = auth.verifyToken(header.slice('Bearer '.length).trim());
  res.locals.actor = { id: payload.sub, role: payload.role } satisfies Actor;
  next();
};

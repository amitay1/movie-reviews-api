import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

export const notFoundHandler = (_req: Request, _res: Response, next: NextFunction) => {
  next(AppError.notFound('Route not found'));
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details });
  }
  // Malformed JSON body
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  // Duplicate key from MongoDB (race condition on unique indexes)
  if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    return res.status(409).json({ error: 'Duplicate value' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
};

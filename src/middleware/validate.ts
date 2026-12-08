import { NextFunction, Request, Response } from 'express';
import { ZodType, z } from 'zod';
import { AppError } from '../errors/AppError';

type Source = 'body' | 'query';

/** Validates req.body / req.query with a zod schema and stores the parsed value in res.locals. */
export const validate = (schema: ZodType, source: Source = 'body') =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      return next(AppError.badRequest('Validation failed', z.flattenError(result.error)));
    }
    res.locals[source] = result.data;
    next();
  };

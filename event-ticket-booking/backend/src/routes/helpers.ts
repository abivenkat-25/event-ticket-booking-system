import { NextFunction, Request, RequestHandler, Response } from 'express';
import { badRequest } from '../errors';

/** Forwards rejected promises to Express' error handler (Express 4 does not do this itself). */
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw badRequest('id must be a positive whole number');
  return id;
}

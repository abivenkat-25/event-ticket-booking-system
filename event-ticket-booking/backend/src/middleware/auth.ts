import { NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, unauthorized } from '../errors';
import { AuthUser } from '../domain/types';
import { AuthService } from '../services/authService';

/** Requires a valid `Authorization: Bearer <jwt>` header and stores the identity on `res.locals.user`. */
export const authenticate =
  (auth: AuthService): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(unauthorized('Authentication required'));
    try {
      res.locals.user = auth.verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== 'admin') return next(forbidden('Admin access required'));
  next();
};

export const currentUser = (res: Response): AuthUser => res.locals.user as AuthUser;

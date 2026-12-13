import { Router } from 'express';
import { AuthService } from '../services/authService';
import { loginSchema, registerSchema } from '../validation/schemas';
import { asyncHandler } from './helpers';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      res.status(201).json(await auth.register(registerSchema.parse(req.body)));
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      res.json(await auth.login(loginSchema.parse(req.body)));
    }),
  );

  return router;
}

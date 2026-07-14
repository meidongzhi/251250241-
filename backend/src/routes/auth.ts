import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import * as authService from '../services/auth.service';

export const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(authService.registerSchema),
  async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  }
);

authRouter.post(
  '/login',
  validateBody(authService.loginSchema),
  async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    res.json(result);
  }
);

authRouter.get(
  '/me',
  requireAuth,
  async (req: Request, res: Response) => {
    const user = await authService.getCurrentUser(req.user!.userId);
    res.json({ user });
  }
);

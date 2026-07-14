import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import * as reviewService from '../services/review.service';

export const reviewsRouter = Router();

// Create review
reviewsRouter.post(
  '/',
  requireAuth,
  validateBody(reviewService.createReviewSchema),
  async (req: Request, res: Response) => {
    const review = await reviewService.createReview(
      req.user!.userId,
      req.body
    );
    res.status(201).json({ review });
  }
);

// Get product reviews
reviewsRouter.get(
  '/product/:productId',
  async (req: Request, res: Response) => {
    const productId = req.params.productId as string;
    const result = await reviewService.getProductReviews(productId);
    res.json(result);
  }
);

// Get user reviews
reviewsRouter.get(
  '/user/:userId',
  async (req: Request, res: Response) => {
    const userId = req.params.userId as string;
    const result = await reviewService.getUserReviews(userId);
    res.json(result);
  }
);

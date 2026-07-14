import { Router, Request, Response } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import * as productService from '../services/product.service';

export const productsRouter = Router();

// List products - public with optional auth for personalization
productsRouter.get(
  '/',
  optionalAuth,
  validateQuery(productService.queryProductsSchema),
  async (req: Request, res: Response) => {
    const result = await productService.listProducts(
      (req as any).validatedQuery || req.query
    );
    res.json(result);
  }
);

// Get single product
productsRouter.get(
  '/:id',
  optionalAuth,
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const product = await productService.getProductById(id);
    res.json({ product });
  }
);

// Create product
productsRouter.post(
  '/',
  requireAuth,
  validateBody(productService.createProductSchema),
  async (req: Request, res: Response) => {
    const product = await productService.createProduct(
      req.user!.userId,
      req.body
    );
    res.status(201).json({ product });
  }
);

// Update product
productsRouter.put(
  '/:id',
  requireAuth,
  validateBody(productService.updateProductSchema),
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const product = await productService.updateProduct(
      id,
      req.user!.userId,
      req.body
    );
    res.json({ product });
  }
);

// Delete (hide) product
productsRouter.delete(
  '/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    await productService.deleteProduct(id, req.user!.userId);
    res.json({ message: '商品已下架' });
  }
);

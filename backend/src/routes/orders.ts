import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import * as orderService from '../services/order.service';

export const ordersRouter = Router();

// Zod schemas
const createOrderSchema = z.object({
  productId: z.string().min(1, '请指定商品ID'),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'SHIPPED', 'RECEIVED', 'CANCELLED'], {
    errorMap: () => ({ message: '无效的订单状态' }),
  }),
});

// Create order (place a purchase)
ordersRouter.post(
  '/',
  requireAuth,
  validateBody(createOrderSchema),
  async (req: Request, res: Response) => {
    const order = await orderService.createOrder(
      req.user!.userId,
      req.body.productId
    );
    res.status(201).json({ order });
  }
);

// List my orders
ordersRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  const role = (req.query.role === 'seller' ? 'seller' : 'buyer') as 'buyer' | 'seller';
  const status = req.query.status as string | undefined;
  const page = parseInt((req.query.page as string) || '1', 10);
  const size = parseInt((req.query.size as string) || '20', 10);
  const result = await orderService.getOrders(req.user!.userId, role, status, page, size);
  res.json(result);
});

// Get order detail
ordersRouter.get(
  '/:id',
  requireAuth,
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const order = await orderService.getOrderById(id, req.user!.userId);
    res.json({ order });
  }
);

// Update order status
ordersRouter.put(
  '/:id/status',
  requireAuth,
  validateBody(updateOrderStatusSchema),
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const order = await orderService.updateOrderStatus(
      id,
      req.user!.userId,
      req.body.status
    );
    res.json({ order });
  }
);

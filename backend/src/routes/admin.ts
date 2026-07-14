import { Router, Request, Response } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import * as adminService from '../services/admin.service';
import * as productService from '../services/product.service';

export const adminRouter = Router();

// All admin routes require auth + admin role
adminRouter.use(requireAuth, requireAdmin);

// Dashboard stats
adminRouter.get('/dashboard', async (_req: Request, res: Response) => {
  const stats = await adminService.getDashboardStats();
  res.json({ stats });
});

// List users
adminRouter.get('/users', async (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const users = await adminService.listUsers(search);
  res.json({ users });
});

// Update user role
adminRouter.put('/users/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { role } = req.body;
  if (!role) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: '请指定角色' },
    });
    return;
  }
  const user = await adminService.updateUserRole(id, role);
  res.json({ user });
});

// List all products (including hidden/sold)
adminRouter.get('/products', async (req: Request, res: Response) => {
  const status = req.query.status as string | undefined;
  const products = await adminService.listAllProducts(status);
  res.json({ products });
});

// Update product status (admin override)
adminRouter.put(
  '/products/:id/status',
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const { status } = req.body;
    if (!status) {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: '请指定状态' },
      });
      return;
    }
    const product = await productService.updateProductStatus(id, status);
    res.json({ product });
  }
);

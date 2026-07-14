import prisma from '../db/prisma';
import { AppError } from '../utils/errors';

export async function getDashboardStats() {
  const [totalUsers, totalProducts, totalOrders, recentOrders] =
    await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: { select: { id: true, username: true } },
          seller: { select: { id: true, username: true } },
          product: { select: { id: true, title: true } },
        },
      }),
    ]);

  const statusCounts = await prisma.order.groupBy({
    by: ['status'],
    _count: { id: true },
  });

  return {
    totalUsers,
    totalProducts,
    totalOrders,
    statusCounts: statusCounts.map((s) => ({
      status: s.status,
      count: s._count.id,
    })),
    recentOrders,
  };
}

export async function listUsers(search?: string) {
  const where: any = {};
  if (search) {
    where.OR = [
      { username: { contains: search } },
      { email: { contains: search } },
    ];
  }

  return prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      username: true,
      email: true,
      avatar: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          products: true,
          ordersAsBuyer: true,
          ordersAsSeller: true,
        },
      },
    },
  });
}

export async function updateUserRole(userId: string, role: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw AppError.notFound('用户不存在');
  }
  if (role !== 'USER' && role !== 'ADMIN') {
    throw AppError.badRequest('无效的角色类型');
  }

  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function listAllProducts(status?: string) {
  const where: any = {};
  if (status) {
    where.status = status;
  }

  return prisma.product.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      seller: { select: { id: true, username: true } },
    },
  });
}

import { Prisma } from '@prisma/client';
import prisma from '../db/prisma';
import { AppError } from '../utils/errors';

/**
 * Valid order status transitions
 */
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['RECEIVED', 'CANCELLED'],
  RECEIVED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: '待确认',
  CONFIRMED: '已确认',
  SHIPPED: '已发货',
  RECEIVED: '已收货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

// Transaction options with timeout for SQLite concurrency
const TX_OPTIONS = { maxWait: 5000, timeout: 10000 };

export async function createOrder(buyerId: string, productId: string) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      include: { seller: { select: { id: true } } },
    });

    if (!product) {
      throw AppError.notFound('商品不存在');
    }
    if (product.status !== 'ACTIVE') {
      throw AppError.conflict('商品已售出或已下架', 'PRODUCT_UNAVAILABLE');
    }
    if (product.sellerId === buyerId) {
      throw AppError.badRequest('不能购买自己的商品', 'SELF_PURCHASE');
    }

    // Check for existing pending order
    const existingOrder = await tx.order.findFirst({
      where: {
        buyerId,
        productId,
        status: { not: 'CANCELLED' },
      },
    });
    if (existingOrder) {
      throw AppError.conflict('您已下单此商品，请勿重复下单', 'DUPLICATE_ORDER');
    }

    // Create order and mark product as sold atomically
    const order = await tx.order.create({
      data: {
        buyerId,
        sellerId: product.sellerId,
        productId,
        amount: product.price,
        status: 'PENDING',
      },
      include: {
        buyer: { select: { id: true, username: true } },
        seller: { select: { id: true, username: true } },
        product: true,
      },
    });

    // Mark product as SOLD to prevent duplicate purchases
    await tx.product.update({
      where: { id: productId },
      data: { status: 'SOLD' },
    });

    return order;
  }, TX_OPTIONS);
}

export async function updateOrderStatus(
  orderId: string,
  userId: string,
  newStatus: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw AppError.notFound('订单不存在');
    }

    // Validate state transition
    const allowedNext = ALLOWED_TRANSITIONS[order.status];
    if (!allowedNext || !allowedNext.includes(newStatus)) {
      throw AppError.badRequest(
        `订单状态不能从 "${STATUS_LABELS[order.status]}" 变为 "${STATUS_LABELS[newStatus]}"`,
        'INVALID_TRANSITION'
      );
    }

    // Validate permissions
    if (newStatus === 'CONFIRMED' || newStatus === 'SHIPPED') {
      if (order.sellerId !== userId) {
        throw AppError.forbidden('只有卖家可以执行此操作');
      }
    }
    if (newStatus === 'RECEIVED') {
      if (order.buyerId !== userId) {
        throw AppError.forbidden('只有买家可以执行此操作');
      }
    }
    if (newStatus === 'CANCELLED') {
      if (order.buyerId !== userId && order.sellerId !== userId) {
        throw AppError.forbidden('没有权限取消此订单');
      }
      // If cancelled, restore product to ACTIVE
      await tx.product.update({
        where: { id: order.productId },
        data: { status: 'ACTIVE' },
      });
    }

    // Atomic conditional update: ensures no TOCTOU race
    const result = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status: newStatus },
    });

    if (result.count === 0) {
      throw AppError.conflict('订单状态已被其他操作修改，请刷新后重试', 'STATUS_CHANGED');
    }

    // Fetch the updated order
    const updated = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: {
        buyer: { select: { id: true, username: true } },
        seller: { select: { id: true, username: true } },
        product: true,
      },
    });

    return updated;
  }, TX_OPTIONS);
}

export async function getOrders(
  userId: string,
  role: 'buyer' | 'seller',
  status?: string,
  page: number = 1,
  size: number = 20
) {
  const where: Prisma.OrderWhereInput = {};

  if (role === 'buyer') {
    where.buyerId = userId;
  } else {
    where.sellerId = userId;
  }

  if (status) {
    where.status = status;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * size,
      take: size,
      include: {
        buyer: { select: { id: true, username: true, avatar: true } },
        seller: { select: { id: true, username: true, avatar: true } },
        product: true,
        review: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page, size, totalPages: Math.ceil(total / size) };
}

export async function getOrderById(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: { select: { id: true, username: true, avatar: true } },
      seller: { select: { id: true, username: true, avatar: true } },
      product: true,
      review: true,
    },
  });

  if (!order) {
    throw AppError.notFound('订单不存在');
  }

  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw AppError.forbidden('无权查看此订单');
  }

  return order;
}

import prisma from '../db/prisma';
import { AppError } from '../utils/errors';
import { z } from 'zod';

export const createReviewSchema = z.object({
  orderId: z.string().uuid('订单ID格式无效'),
  rating: z.number().int().min(1, '评分最低为1').max(5, '评分最高为5'),
  content: z.string().min(5, '评价内容至少5个字符').max(500, '评价内容最多500个字符'),
});

export async function createReview(
  reviewerId: string,
  data: z.infer<typeof createReviewSchema>
) {
  // Validate and create in transaction
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: data.orderId },
    });

    if (!order) {
      throw AppError.notFound('订单不存在');
    }
    if (order.buyerId !== reviewerId) {
      throw AppError.forbidden('只有买家可以评价');
    }
    if (order.status !== 'RECEIVED' && order.status !== 'COMPLETED') {
      throw AppError.badRequest('只能评价已收货的订单', 'ORDER_NOT_RECEIVABLE');
    }

    // Check for existing review
    const existingReview = await tx.review.findUnique({
      where: { orderId: data.orderId },
    });
    if (existingReview) {
      throw AppError.conflict('该订单已评价', 'ALREADY_REVIEWED');
    }

    const review = await tx.review.create({
      data: {
        orderId: data.orderId,
        reviewerId,
        targetId: order.sellerId,
        productId: order.productId,
        rating: data.rating,
        content: data.content,
      },
      include: {
        reviewer: { select: { id: true, username: true, avatar: true } },
        target: { select: { id: true, username: true, avatar: true } },
      },
    });

    // Update order status to COMPLETED
    await tx.order.update({
      where: { id: data.orderId },
      data: { status: 'COMPLETED' },
    });

    return review;
  });
}

export async function getProductReviews(productId: string) {
  const reviews = await prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: 'desc' },
    include: {
      reviewer: { select: { id: true, username: true, avatar: true } },
    },
  });

  const agg = await prisma.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { id: true },
  });

  return {
    reviews,
    avgRating: agg._avg.rating || 0,
    totalCount: agg._count.id,
  };
}

export async function getUserReviews(userId: string) {
  const reviews = await prisma.review.findMany({
    where: { targetId: userId },
    orderBy: { createdAt: 'desc' },
    include: {
      reviewer: { select: { id: true, username: true, avatar: true } },
      product: { select: { id: true, title: true } },
    },
  });

  const agg = await prisma.review.aggregate({
    where: { targetId: userId },
    _avg: { rating: true },
    _count: { id: true },
  });

  return {
    reviews,
    avgRating: agg._avg.rating || 0,
    totalCount: agg._count.id,
  };
}

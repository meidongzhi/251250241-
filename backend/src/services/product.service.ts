import { Prisma } from '@prisma/client';
import prisma from '../db/prisma';
import { AppError } from '../utils/errors';
import { z } from 'zod';

export const createProductSchema = z.object({
  title: z.string().min(2, '标题至少2个字符').max(100, '标题最多100个字符'),
  description: z.string().min(10, '描述至少10个字符').max(2000, '描述最多2000个字符'),
  price: z.number().positive('价格必须大于0'),
  originalPrice: z.number().positive('原价必须大于0').optional(),
  category: z.string().min(1, '请选择分类'),
  condition: z.enum(['LIKE_NEW', 'GOOD', 'FAIR', 'WORN']).default('GOOD'),
  images: z.array(z.string()).default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const queryProductsSchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  condition: z.enum(['LIKE_NEW', 'GOOD', 'FAIR', 'WORN']).optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  page: z.coerce.number().int().positive().default(1),
  size: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
});

/** Parse images from JSON string back to array for API responses */
function parseImages(product: any): any {
  if (typeof product.images === 'string') {
    try {
      return { ...product, images: JSON.parse(product.images) };
    } catch {
      return { ...product, images: [] };
    }
  }
  return product;
}

export async function listProducts(query: z.infer<typeof queryProductsSchema>) {
  const { search, category, condition, minPrice, maxPrice, page, size, sort } = query;

  const where: Prisma.ProductWhereInput = {
    status: 'ACTIVE',
  };

  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
    ];
  }

  if (category) where.category = category;
  if (condition) where.condition = condition;
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === 'price_asc'
      ? { price: 'asc' }
      : sort === 'price_desc'
        ? { price: 'desc' }
        : { createdAt: 'desc' };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * size,
      take: size,
      include: {
        seller: {
          select: { id: true, username: true, avatar: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    data: products.map(parseImages),
    pagination: {
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    },
  };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      seller: {
        select: { id: true, username: true, avatar: true, createdAt: true },
      },
    },
  });

  if (!product) {
    throw AppError.notFound('商品不存在');
  }

  // Get review count and average rating for this product
  const reviewsAgg = await prisma.review.aggregate({
    where: { productId: id },
    _avg: { rating: true },
    _count: { id: true },
  });

  return {
    ...parseImages(product),
    reviewCount: reviewsAgg._count.id,
    avgRating: reviewsAgg._avg.rating || 0,
  };
}

export async function createProduct(
  sellerId: string,
  data: z.infer<typeof createProductSchema>
) {
  const product = await prisma.product.create({
    data: {
      ...data,
      images: JSON.stringify(data.images),
      sellerId,
    },
    include: {
      seller: {
        select: { id: true, username: true, avatar: true },
      },
    },
  });

  return parseImages(product);
}

export async function updateProduct(
  productId: string,
  userId: string,
  data: z.infer<typeof updateProductSchema>
) {
  const product = await prisma.product.findUnique({ where: { id: productId } });

  if (!product) {
    throw AppError.notFound('商品不存在');
  }
  if (product.sellerId !== userId) {
    throw AppError.forbidden('只能修改自己的商品');
  }
  if (product.status === 'SOLD') {
    throw AppError.badRequest('已售出的商品无法修改', 'PRODUCT_SOLD');
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...data,
      images: data.images ? JSON.stringify(data.images) : undefined,
    },
    include: {
      seller: {
        select: { id: true, username: true, avatar: true },
      },
    },
  });

  return parseImages(updated);
}

export async function deleteProduct(productId: string, userId: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });

  if (!product) {
    throw AppError.notFound('商品不存在');
  }
  if (product.sellerId !== userId) {
    throw AppError.forbidden('只能下架自己的商品');
  }

  // Check for active orders before hiding
  const activeOrders = await prisma.order.count({
    where: {
      productId,
      status: { notIn: ['CANCELLED', 'COMPLETED'] },
    },
  });
  if (activeOrders > 0) {
    throw AppError.badRequest('该商品有进行中的订单，无法下架', 'HAS_ACTIVE_ORDERS');
  }

  await prisma.product.update({
    where: { id: productId },
    data: { status: 'HIDDEN' },
  });
}

/**
 * For admin: update product status.
 * Must only be called from admin-authorized contexts.
 */
export async function updateProductStatus(productId: string, status: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw AppError.notFound('商品不存在');
  }

  return prisma.product.update({
    where: { id: productId },
    data: { status },
  });
}

import prisma from '../db/prisma';

/**
 * Agent service: provides data access for the WorkBuddy AI Agent.
 * These functions can be used by both the backend API and the standalone agent.
 */

export async function searchProductsForAgent(query: string, limit = 5) {
  return prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      OR: [
        { title: { contains: query } },
        { description: { contains: query } },
        { category: { contains: query } },
      ],
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      seller: { select: { id: true, username: true } },
    },
  });
}

export async function getRecommendationsForAgent(userId?: string) {
  // Get latest products for recommendations
  // If userId provided, could implement personalized recommendations
  return prisma.product.findMany({
    where: { status: 'ACTIVE' },
    take: 10,
    orderBy: { createdAt: 'desc' },
    include: {
      seller: { select: { id: true, username: true } },
    },
  });
}

export async function getUserStatsForAgent(userId: string) {
  const [productCount, buyOrderCount, sellOrderCount, avgRating] =
    await Promise.all([
      prisma.product.count({ where: { sellerId: userId } }),
      prisma.order.count({ where: { buyerId: userId } }),
      prisma.order.count({ where: { sellerId: userId } }),
      prisma.review
        .aggregate({
          where: { targetId: userId },
          _avg: { rating: true },
        })
        .then((r) => r._avg.rating || 0),
    ]);

  return { productCount, buyOrderCount, sellOrderCount, avgRating };
}

export async function getPriceSuggestions(category: string) {
  const products = await prisma.product.findMany({
    where: {
      category,
      status: 'ACTIVE',
    },
    select: { price: true, originalPrice: true, condition: true },
    take: 50,
  });

  if (products.length === 0) return { min: 0, max: 0, avg: 0, count: 0 };

  const prices = products.map((p) => p.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
    avg: Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100,
    count: prices.length,
  };
}

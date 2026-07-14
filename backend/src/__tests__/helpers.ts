import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../utils/password';

const prisma = new PrismaClient();

/**
 * Create a test user and return with token
 */
export async function createTestUser(overrides: {
  username?: string;
  email?: string;
  role?: string;
} = {}) {
  const unique = Date.now().toString(36);
  return prisma.user.create({
    data: {
      username: overrides.username || `testuser_${unique}`,
      email: overrides.email || `test_${unique}@campus.com`,
      passwordHash: await hashPassword('Password123'),
      role: overrides.role || 'USER',
    },
  });
}

/**
 * Create a test product
 */
export async function createTestProduct(sellerId: string, overrides: any = {}) {
  return prisma.product.create({
    data: {
      title: overrides.title || '测试商品',
      description: overrides.description || '这是一个测试商品的描述信息',
      price: overrides.price || 100,
      originalPrice: overrides.originalPrice || 200,
      category: overrides.category || '电子产品',
      condition: overrides.condition || 'GOOD',
      images: JSON.stringify(overrides.images || []),
      status: overrides.status || 'ACTIVE',
      sellerId,
    },
  });
}

/**
 * Clean up test data
 */
export async function cleanup() {
  await prisma.review.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
}

export { prisma };

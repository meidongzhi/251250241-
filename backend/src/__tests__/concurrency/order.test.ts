import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as orderService from '../../services/order.service';
import { cleanup, createTestUser, createTestProduct, prisma } from '../helpers';

/**
 * Concurrency tests: verify that race conditions are properly handled.
 */
describe('Concurrency - Order Creation', () => {
  let buyer: any;
  let buyer2: any;
  let seller: any;

  beforeAll(async () => {
    await cleanup();
    buyer = await createTestUser({ email: 'concurrent_buyer@test.com', username: 'cbuyer' });
    buyer2 = await createTestUser({ email: 'concurrent_buyer2@test.com', username: 'cbuyer2' });
    seller = await createTestUser({ email: 'concurrent_seller@test.com', username: 'cseller' });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('should prevent duplicate orders from same buyer (concurrent)', async () => {
    const product = await createTestProduct(seller.id, {
      title: 'Concurrent Product',
      description: 'Testing concurrent order creation',
      price: 100,
    });

    // Simulate concurrent order creation from same buyer
    const results = await Promise.allSettled([
      orderService.createOrder(buyer.id, product.id),
      orderService.createOrder(buyer.id, product.id),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    // Only one order should succeed
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
  });

  it('should prevent two different buyers from buying the same product', async () => {
    const product = await createTestProduct(seller.id, {
      title: 'Rare Product',
      description: 'This product can only be sold once',
      price: 200,
    });

    const results = await Promise.allSettled([
      orderService.createOrder(buyer.id, product.id),
      orderService.createOrder(buyer2.id, product.id),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');

    // Only one buyer should succeed
    expect(fulfilled.length).toBe(1);

    // Verify product status is SOLD
    const p = await prisma.product.findUnique({ where: { id: product.id } });
    expect(p?.status).toBe('SOLD');
  });

  it('should handle concurrent status updates safely', async () => {
    // Create a product and an order
    const product = await createTestProduct(seller.id, {
      title: 'Status Race Product',
      description: 'Testing status update races',
      price: 150,
    });
    const order = await orderService.createOrder(buyer.id, product.id);

    // Try to confirm and cancel simultaneously
    const results = await Promise.allSettled([
      orderService.updateOrderStatus(order.id, seller.id, 'CONFIRMED'),
      orderService.updateOrderStatus(order.id, buyer.id, 'CANCELLED'),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');

    // At least one transition should succeed
    expect(fulfilled.length).toBeGreaterThanOrEqual(1);

    // The order should be in a valid terminal or next state
    const finalOrder = await prisma.order.findUnique({
      where: { id: order.id },
    });
    expect(['CONFIRMED', 'CANCELLED']).toContain(finalOrder?.status);
  });

  it('should prevent duplicate reviews for the same order', async () => {
    // Complete a full transaction
    const product = await createTestProduct(seller.id, {
      title: 'Review Race Product',
      description: 'Testing review concurrency',
      price: 50,
    });
    const order = await orderService.createOrder(buyer.id, product.id);
    await orderService.updateOrderStatus(order.id, seller.id, 'CONFIRMED');
    await orderService.updateOrderStatus(order.id, seller.id, 'SHIPPED');
    await orderService.updateOrderStatus(order.id, buyer.id, 'RECEIVED');

    // Now try to create two reviews concurrently
    const { createReview } = await import('../../services/review.service');
    const results = await Promise.allSettled([
      createReview(buyer.id, {
        orderId: order.id,
        rating: 5,
        content: 'Great product, very satisfied!',
      }),
      createReview(buyer.id, {
        orderId: order.id,
        rating: 3,
        content: 'Its okay, could be better I guess',
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');

    // Only one review should be created
    expect(fulfilled.length).toBe(1);

    // Verify only one review exists
    const reviewCount = await prisma.review.count({
      where: { orderId: order.id },
    });
    expect(reviewCount).toBe(1);
  });
});

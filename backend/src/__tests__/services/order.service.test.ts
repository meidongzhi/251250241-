import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as orderService from '../../services/order.service';
import { cleanup, createTestUser, createTestProduct, prisma } from '../helpers';

describe('Order Service', () => {
  let buyer: any;
  let seller: any;
  let product: any;

  beforeAll(async () => {
    await cleanup();
    buyer = await createTestUser({ email: 'buyer@test.com', username: 'buyer' });
    seller = await createTestUser({ email: 'seller@test.com', username: 'seller' });
    product = await createTestProduct(seller.id, { price: 150 });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  describe('createOrder', () => {
    it('should create an order successfully', async () => {
      // Need an ACTIVE product, so create a fresh one
      const freshProduct = await createTestProduct(seller.id, {
        title: 'Fresh Product',
        price: 200,
      });

      const order = await orderService.createOrder(buyer.id, freshProduct.id);

      expect(order.status).toBe('PENDING');
      expect(order.amount).toBe(200);
      expect(order.buyerId).toBe(buyer.id);
      expect(order.sellerId).toBe(seller.id);

      // Product should be marked as SOLD
      const updatedProduct = await prisma.product.findUnique({
        where: { id: freshProduct.id },
      });
      expect(updatedProduct?.status).toBe('SOLD');
    });

    it('should reject self-purchase', async () => {
      const p = await createTestProduct(seller.id, { title: 'Self Test' });
      await expect(
        orderService.createOrder(seller.id, p.id)
      ).rejects.toThrow('不能购买自己的商品');
    });

    it('should reject ordering sold product', async () => {
      // product already has an order, so it's SOLD
      // Create a new product that's already SOLD
      const soldProduct = await prisma.product.create({
        data: {
          title: 'Already Sold',
          description: 'This product is already sold',
          price: 50,
          category: '书籍',
          condition: 'GOOD',
          images: '[]',
          status: 'SOLD',
          sellerId: seller.id,
        },
      });

      await expect(
        orderService.createOrder(buyer.id, soldProduct.id)
      ).rejects.toThrow('商品已售出或已下架');
    });

    it('should reject duplicate order for same buyer+product', async () => {
      const p = await createTestProduct(seller.id, { title: 'Dup Test' });
      await orderService.createOrder(buyer.id, p.id);

      // Second attempt should fail - either because of duplicate or product already sold
      await expect(
        orderService.createOrder(buyer.id, p.id)
      ).rejects.toThrow();
    });
  });

  describe('updateOrderStatus', () => {
    it('should follow valid status transitions', async () => {
      const p = await createTestProduct(seller.id, { title: 'Status Test' });
      const order = await orderService.createOrder(buyer.id, p.id);

      // PENDING -> CONFIRMED (seller)
      const confirmed = await orderService.updateOrderStatus(
        order.id,
        seller.id,
        'CONFIRMED'
      );
      expect(confirmed.status).toBe('CONFIRMED');

      // CONFIRMED -> SHIPPED (seller)
      const shipped = await orderService.updateOrderStatus(
        order.id,
        seller.id,
        'SHIPPED'
      );
      expect(shipped.status).toBe('SHIPPED');

      // SHIPPED -> RECEIVED (buyer)
      const received = await orderService.updateOrderStatus(
        order.id,
        buyer.id,
        'RECEIVED'
      );
      expect(received.status).toBe('RECEIVED');
    });

    it('should reject invalid status transitions', async () => {
      const p = await createTestProduct(seller.id, { title: 'Invalid Trans' });
      const order = await orderService.createOrder(buyer.id, p.id);

      // PENDING -> SHIPPED is not allowed (skip CONFIRMED)
      await expect(
        orderService.updateOrderStatus(order.id, seller.id, 'SHIPPED')
      ).rejects.toThrow('状态不能');
    });

    it('should reject unauthorized status changes', async () => {
      const p = await createTestProduct(seller.id, { title: 'Auth Test' });
      const order = await orderService.createOrder(buyer.id, p.id);

      // Buyer cannot CONFIRM
      await expect(
        orderService.updateOrderStatus(order.id, buyer.id, 'CONFIRMED')
      ).rejects.toThrow('只有卖家');
    });

    it('should restore product to ACTIVE when cancelled', async () => {
      const p = await createTestProduct(seller.id, { title: 'Cancel Test' });
      const order = await orderService.createOrder(buyer.id, p.id);

      // PENDING -> CANCELLED
      await orderService.updateOrderStatus(order.id, buyer.id, 'CANCELLED');

      const product = await prisma.product.findUnique({ where: { id: p.id } });
      expect(product?.status).toBe('ACTIVE');
    });
  });
});

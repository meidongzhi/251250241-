import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as productService from '../../services/product.service';
import { cleanup, createTestUser, prisma } from '../helpers';

describe('Product Service', () => {
  let seller: any;
  let otherUser: any;

  beforeAll(async () => {
    await cleanup();
    seller = await createTestUser({ email: 'seller@test.com', username: 'seller' });
    otherUser = await createTestUser({ email: 'other@test.com', username: 'other' });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  describe('createProduct', () => {
    it('should create a product', async () => {
      const product = await productService.createProduct(seller.id, {
        title: '二手 MacBook',
        description: '2023款 MacBook Pro，使用一年，成色良好',
        price: 8000,
        originalPrice: 14999,
        category: '电子产品',
        condition: 'GOOD',
        images: [],
      });

      expect(product.title).toBe('二手 MacBook');
      expect(product.price).toBe(8000);
      expect(product.status).toBe('ACTIVE');
      expect(product.sellerId).toBe(seller.id);
    });

    it('should reject empty title', () => {
      const result = productService.createProductSchema.safeParse({
        title: '',
        description: 'Valid description text here',
        price: 100,
        category: '电子产品',
      });
      expect(result.success).toBe(false);
    });

    it('should reject negative price', () => {
      const result = productService.createProductSchema.safeParse({
        title: 'Test',
        description: 'Valid description text here',
        price: -10,
        category: '电子产品',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('listProducts', () => {
    it('should list active products with pagination', async () => {
      // Create a few products
      for (let i = 0; i < 3; i++) {
        await productService.createProduct(seller.id, {
          title: `Test Product ${i}`,
          description: `Description for product ${i}`,
          price: 50 + i * 10,
          category: '电子产品',
          condition: 'GOOD',
          images: [],
        });
      }

      const result = await productService.listProducts({
        page: 1,
        size: 10,
        sort: 'newest',
      });

      expect(result.data.length).toBeGreaterThanOrEqual(3);
      expect(result.pagination.total).toBeGreaterThanOrEqual(3);
    });

    it('should filter by category', async () => {
      await productService.createProduct(seller.id, {
        title: 'Book Product',
        description: 'A test book description here',
        price: 30,
        category: '书籍',
        condition: 'GOOD',
        images: [],
      });

      const result = await productService.listProducts({
        category: '书籍',
        page: 1,
        size: 10,
        sort: 'newest',
      });

      result.data.forEach((p) => {
        expect(p.category).toBe('书籍');
      });
    });

    it('should search by keyword', async () => {
      await productService.createProduct(seller.id, {
        title: '独特的笔记本电脑',
        description: '这是一台特别的笔记本电脑',
        price: 5000,
        category: '电子产品',
        condition: 'GOOD',
        images: [],
      });

      const result = await productService.listProducts({
        search: '笔记本电脑',
        page: 1,
        size: 10,
        sort: 'newest',
      });

      expect(result.data.some((p) => p.title.includes('笔记本电脑'))).toBe(true);
    });
  });

  describe('updateProduct & deleteProduct', () => {
    it('should update own product', async () => {
      const product = await productService.createProduct(seller.id, {
        title: 'Original Title',
        description: 'Original description goes here',
        price: 100,
        category: '生活用品',
        condition: 'GOOD',
        images: [],
      });

      const updated = await productService.updateProduct(
        product.id,
        seller.id,
        { title: 'Updated Title' }
      );

      expect(updated.title).toBe('Updated Title');
    });

    it('should reject update by non-owner', async () => {
      const product = await productService.createProduct(seller.id, {
        title: 'Owner Product',
        description: 'This belongs to the seller only',
        price: 100,
        category: '生活用品',
        condition: 'GOOD',
        images: [],
      });

      await expect(
        productService.updateProduct(product.id, otherUser.id, {
          title: 'Hacked Title',
        })
      ).rejects.toThrow('只能修改自己的商品');
    });

    it('should hide product (soft delete)', async () => {
      const product = await productService.createProduct(seller.id, {
        title: 'To Delete',
        description: 'This product will be hidden',
        price: 50,
        category: '其他',
        condition: 'WORN',
        images: [],
      });

      await productService.deleteProduct(product.id, seller.id);

      const hidden = await prisma.product.findUnique({
        where: { id: product.id },
      });
      expect(hidden?.status).toBe('HIDDEN');
    });
  });
});

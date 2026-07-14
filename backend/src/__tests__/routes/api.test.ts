import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../app';
import { cleanup, createTestUser, createTestProduct, prisma } from '../helpers';

describe('API Integration Tests', () => {
  let buyerToken: string;
  let sellerToken: string;
  let adminToken: string;
  let buyer: any;
  let seller: any;
  let admin: any;
  let publishedProduct: any;

  beforeAll(async () => {
    await cleanup();

    // Create users
    buyer = await createTestUser({
      username: 'apibuyer',
      email: 'apibuyer@test.com',
    });
    seller = await createTestUser({
      username: 'apiseller',
      email: 'apiseller@test.com',
    });
    admin = await createTestUser({
      username: 'apiadmin',
      email: 'apiadmin@test.com',
      role: 'ADMIN',
    });

    // Get tokens
    const buyerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'apibuyer@test.com', password: 'Password123' });
    buyerToken = buyerLogin.body.token;

    const sellerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'apiseller@test.com', password: 'Password123' });
    sellerToken = sellerLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'apiadmin@test.com', password: 'Password123' });
    adminToken = adminLogin.body.token;

    // Create a product for testing
    publishedProduct = await createTestProduct(seller.id, {
      title: 'API Test Product',
      description: 'Product for API integration testing',
      price: 299,
      category: '电子产品',
    });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  // ========== Auth ==========
  describe('Auth API', () => {
    it('POST /api/auth/register - should register', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'registertest',
        email: 'register@test.com',
        password: 'Password123',
      });
      expect(res.status).toBe(201);
      expect(res.body.user.username).toBe('registertest');
      expect(res.body.token).toBeDefined();
    });

    it('POST /api/auth/login - should login', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'apibuyer@test.com',
        password: 'Password123',
      });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });

    it('GET /api/auth/me - should return current user', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('apibuyer@test.com');
    });

    it('GET /api/auth/me - should reject without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });

  // ========== Products ==========
  describe('Products API', () => {
    it('GET /api/products - should list products', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.pagination).toBeDefined();
    });

    it('GET /api/products/:id - should get product detail', async () => {
      const res = await request(app).get(
        `/api/products/${publishedProduct.id}`
      );
      expect(res.status).toBe(200);
      expect(res.body.product.title).toBe('API Test Product');
    });

    it('POST /api/products - should create product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: 'New Product via API',
          description: 'Created through API test - with enough chars',
          price: 199,
          category: '生活用品',
          condition: 'GOOD',
        });
      expect(res.status).toBe(201);
      expect(res.body.product.title).toBe('New Product via API');
    });

    it('POST /api/products - should reject without auth', async () => {
      const res = await request(app).post('/api/products').send({
        title: 'Unauthorized',
        description: 'Should fail auth check',
        price: 100,
        category: '书籍',
      });
      expect(res.status).toBe(401);
    });

    it('DELETE /api/products/:id - should hide product', async () => {
      const p = await createTestProduct(seller.id, {
        title: 'To Delete via API',
        description: 'Will be hidden via API',
        price: 50,
        category: '其他',
      });
      const res = await request(app)
        .delete(`/api/products/${p.id}`)
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(res.status).toBe(200);
    });
  });

  // ========== Orders ==========
  describe('Orders API', () => {
    let orderId: string;

    it('POST /api/orders - should create order', async () => {
      const freshProduct = await createTestProduct(seller.id, {
        title: 'Order Test Product',
        description: 'For order API testing - enough description chars',
        price: 399,
      });

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ productId: freshProduct.id });

      expect(res.status).toBe(201);
      expect(res.body.order.status).toBe('PENDING');
      expect(res.body.order.amount).toBe(399);
      orderId = res.body.order.id;
    });

    it('GET /api/orders - should list orders', async () => {
      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.orders.length).toBeGreaterThan(0);
    });

    it('PUT /api/orders/:id/status - should update status', async () => {
      const res = await request(app)
        .put(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ status: 'CONFIRMED' });

      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe('CONFIRMED');
    });
  });

  // ========== Admin ==========
  describe('Admin API', () => {
    it('GET /api/admin/dashboard - admin can access', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.stats).toBeDefined();
    });

    it('GET /api/admin/dashboard - non-admin rejected', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(res.status).toBe(403);
    });

    it('GET /api/admin/users - should list users', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.users.length).toBeGreaterThan(0);
    });
  });

  // ========== Agent ==========
  describe('Agent API', () => {
    it('POST /api/agent/chat - should respond', async () => {
      const res = await request(app)
        .post('/api/agent/chat')
        .send({ message: '推荐商品' });
      expect(res.status).toBe(200);
      expect(res.body.reply).toBeDefined();
    });

    it('GET /api/agent/recommendations - should return products', async () => {
      const res = await request(app).get('/api/agent/recommendations');
      expect(res.status).toBe(200);
      expect(res.body.products).toBeDefined();
    });
  });

  // ========== Health ==========
  describe('Health Check', () => {
    it('GET /api/health - should return ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });
});

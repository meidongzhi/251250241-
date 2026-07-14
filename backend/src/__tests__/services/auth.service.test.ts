import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as authService from '../../services/auth.service';
import { cleanup, createTestUser, prisma } from '../helpers';

describe('Auth Service', () => {
  beforeAll(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const result = await authService.register({
        username: 'newuser',
        email: 'newuser@test.com',
        password: 'Password123',
      });

      expect(result.user).toBeDefined();
      expect(result.user.username).toBe('newuser');
      expect(result.user.email).toBe('newuser@test.com');
      expect(result.user.role).toBe('USER');
      expect(result.token).toBeDefined();
      // Password hash should not be exposed
      expect((result.user as any).passwordHash).toBeUndefined();
    });

    it('should reject duplicate email', async () => {
      await expect(
        authService.register({
          username: 'another',
          email: 'newuser@test.com',
          password: 'Password123',
        })
      ).rejects.toThrow('该邮箱已被注册');
    });

    it('should reject duplicate username', async () => {
      await expect(
        authService.register({
          username: 'newuser',
          email: 'different@test.com',
          password: 'Password123',
        })
      ).rejects.toThrow('该用户名已被占用');
    });

    it('should reject invalid email format', () => {
      const result = authService.registerSchema.safeParse({
        username: 'test',
        email: 'not-an-email',
        password: 'Password123',
      });
      expect(result.success).toBe(false);
    });

    it('should reject short password', () => {
      const result = authService.registerSchema.safeParse({
        username: 'test',
        email: 'test@test.com',
        password: '12345',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('login', () => {
    it('should login with correct credentials', async () => {
      const result = await authService.login({
        email: 'newuser@test.com',
        password: 'Password123',
      });

      expect(result.user.email).toBe('newuser@test.com');
      expect(result.token).toBeDefined();
    });

    it('should reject wrong password', async () => {
      await expect(
        authService.login({
          email: 'newuser@test.com',
          password: 'wrongpassword',
        })
      ).rejects.toThrow('邮箱或密码错误');
    });

    it('should reject non-existent email', async () => {
      await expect(
        authService.login({
          email: 'nobody@test.com',
          password: 'Password123',
        })
      ).rejects.toThrow('邮箱或密码错误');
    });
  });

  describe('getCurrentUser', () => {
    it('should return user by id', async () => {
      const user = await createTestUser({ email: 'current@test.com', username: 'current' });
      const result = await authService.getCurrentUser(user.id);
      expect(result.email).toBe('current@test.com');
    });

    it('should throw for non-existent user', async () => {
      await expect(
        authService.getCurrentUser('non-existent-id')
      ).rejects.toThrow('用户不存在');
    });
  });
});

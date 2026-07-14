import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { AppError } from '../utils/errors';
import prisma from '../db/prisma';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * 必须登录 - 验证 JWT token
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(AppError.unauthorized('请先登录'));
  }

  const token = authHeader.split(' ')[1];
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    return next(AppError.unauthorized('Token 无效或已过期'));
  }
}

/**
 * 可选登录 - 如果提供了 token 则解析，不提供也放行
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = verifyToken(token);
    } catch {
      // Ignore invalid tokens in optional auth
    }
  }
  next();
}

/**
 * 管理员权限检查 - 需在 requireAuth 之后使用
 * 重新查询数据库验证角色，而非单纯信任 JWT 中的声明
 */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(AppError.forbidden('需要管理员权限'));
  }

  // Re-query the database to get the current role (not the cached JWT claim)
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { role: true },
    });

    if (!user || user.role !== 'ADMIN') {
      return next(AppError.forbidden('需要管理员权限'));
    }

    // Update the JWT payload role to match current DB state
    req.user.role = user.role;
    next();
  } catch {
    return next(AppError.forbidden('需要管理员权限'));
  }
}

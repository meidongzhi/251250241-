import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from '../utils/errors';

/**
 * 请求体验证中间件工厂
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const messages = err.errors.map(
          (e) => `${e.path.join('.')}: ${e.message}`
        );
        throw AppError.badRequest(`参数验证失败: ${messages.join('; ')}`, 'VALIDATION_ERROR');
      }
      throw err;
    }
  };
}

/**
 * 请求查询参数验证中间件工厂
 * Note: Express 5 makes req.query read-only, so we store validated data in req.validatedQuery
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req.query);
      // Store validated query on a custom property instead of overwriting req.query
      (req as any).validatedQuery = validated;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const messages = err.errors.map(
          (e) => `${e.path.join('.')}: ${e.message}`
        );
        throw AppError.badRequest(`查询参数验证失败: ${messages.join('; ')}`, 'VALIDATION_ERROR');
      }
      throw err;
    }
  };
}

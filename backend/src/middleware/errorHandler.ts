import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // Handle Prisma unique constraint errors
  if (
    err.message?.includes('Unique constraint') ||
    err.message?.includes('UNIQUE constraint')
  ) {
    res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: '数据已存在，请勿重复操作',
      },
    });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: '服务器内部错误',
    },
  });
}

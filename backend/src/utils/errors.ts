export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, message: string, code: string = 'ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, code?: string) {
    return new AppError(400, message, code || 'BAD_REQUEST');
  }

  static unauthorized(message: string = '未登录或登录已过期') {
    return new AppError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message: string = '没有权限执行此操作') {
    return new AppError(403, message, 'FORBIDDEN');
  }

  static notFound(message: string = '资源不存在') {
    return new AppError(404, message, 'NOT_FOUND');
  }

  static conflict(message: string, code?: string) {
    return new AppError(409, message, code || 'CONFLICT');
  }
}

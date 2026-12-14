import type { Request, Response, NextFunction, RequestHandler } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors?: Array<{ field: string; message: string }>;

  constructor(
    statusCode: number,
    message: string,
    fieldErrors?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    if (fieldErrors) {
      this.fieldErrors = fieldErrors;
    }
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

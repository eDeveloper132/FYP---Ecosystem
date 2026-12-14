import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../helpers/api-error.helper.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: err.statusCode,
      error: err.message,
      message: err.message,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors = Object.entries(err.errors).map(([field, detail]) => ({
      field,
      message: detail.message
    }));
    res.status(400).json({
      status: 400,
      error: 'Validation failed',
      message: fieldErrors.map((f) => `${f.field}: ${f.message}`).join('; '),
      fieldErrors,
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      status: 400,
      error: 'Invalid identifier',
      message: `Invalid ${err.path}: ${String(err.value)}`,
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000) {
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue;
    const dupFields = keyValue ? Object.keys(keyValue).join(', ') : 'field';
    res.status(409).json({
      status: 409,
      error: 'Duplicate resource',
      message: `A record with the same ${dupFields} already exists`,
      timestamp: new Date().toISOString()
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('Unhandled API error:', err);
  res.status(500).json({
    status: 500,
    error: 'Internal Server Error',
    message,
    timestamp: new Date().toISOString()
  });
}

import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../common/app-error.js';
import { env } from '../config/env.js';

export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(new AppError(`Route ${request.method} ${request.path} was not found`, 404, 'NOT_FOUND'));
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Request validation failed', details: error.flatten() } });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    response.status(400).json({ success: false, error: { code: 'INVALID_ID', message: `Invalid identifier: ${error.value}` } });
    return;
  }

  if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
    response.status(409).json({ success: false, error: { code: 'DUPLICATE_RESOURCE', message: 'A resource with these details already exists' } });
    return;
  }

  const appError = error instanceof AppError ? error : new AppError('An unexpected error occurred');
  response.status(appError.statusCode).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details ? { details: appError.details } : {}),
      ...(env.NODE_ENV === 'development' && error instanceof Error ? { stack: error.stack } : {}),
    },
  });
};

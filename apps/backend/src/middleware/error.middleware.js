import mongoose from 'mongoose';
import { ErrorCode, createApiError } from '@ao/shared';

export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) => new HttpError(400, ErrorCode.VALIDATION_ERROR, message, details);
export const notFound = (what = 'Resource') => new HttpError(404, ErrorCode.NOT_FOUND, `${what} not found`);

export function notFoundHandler(req, res) {
  res.status(404).json(createApiError(ErrorCode.NOT_FOUND, `No route for ${req.method} ${req.path}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json(createApiError(err.code, err.message, err.details));
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json(createApiError(ErrorCode.VALIDATION_ERROR, 'Malformed JSON body'));
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(404).json(createApiError(ErrorCode.NOT_FOUND, `Invalid ${err.path}`));
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json(createApiError(ErrorCode.VALIDATION_ERROR, 'Validation failed', details));
  }
  if (err?.code === 11000) {
    return res.status(409).json(createApiError(ErrorCode.CONFLICT, 'Duplicate record', err.keyValue));
  }
  if (process.env.NODE_ENV !== 'test') console.error('[api] unhandled error', err);
  return res.status(500).json(createApiError(ErrorCode.INTERNAL_ERROR, 'Internal server error'));
}

import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../constants/errorCodes.js';

export class ApiError extends Error {
  constructor(statusCode, message, code = ERROR_CODES.INTERNAL_SERVER_ERROR) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const sendError = (res, statusCode, message, code) =>
  res.status(statusCode).json({
    success: false,
    message,
    code,
  });

const formatZodMessage = (error) => {
  const first = error.issues?.[0];
  if (!first) return 'Invalid request data';
  const fieldPath = first.path.filter((part) => part !== 'body' && part !== 'query' && part !== 'params');
  if (fieldPath.length === 0) return first.message;
  return `${fieldPath.join('.')}: ${first.message}`;
};

export const notFoundHandler = (req, res) => {
  sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}`,
    ERROR_CODES.NOT_FOUND
  );
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  if (res.headersSent) return;

  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.message, err.code);
  }

  if (err instanceof ZodError) {
    return sendError(res, 400, formatZodMessage(err), ERROR_CODES.VALIDATION_ERROR);
  }

  if (err?.type === 'entity.parse.failed' && err instanceof SyntaxError) {
    return sendError(res, 400, 'Malformed JSON request body', ERROR_CODES.VALIDATION_ERROR);
  }

  if (err?.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Authentication token has expired', ERROR_CODES.TOKEN_EXPIRED);
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
    return sendError(res, 401, 'Invalid authentication token', ERROR_CODES.UNAUTHORIZED);
  }

  if (err?.name === 'CastError') {
    return sendError(
      res,
      400,
      `Invalid value for field '${err.path}'`,
      ERROR_CODES.INVALID_ID
    );
  }

  if (err?.name === 'ValidationError' && err.errors) {
    const firstErr = Object.values(err.errors)[0];
    return sendError(
      res,
      400,
      firstErr?.message || 'Database validation failed',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    if (fields.includes('email')) {
      return sendError(
        res,
        409,
        'An account with this email already exists',
        ERROR_CODES.EMAIL_ALREADY_EXISTS
      );
    }
    if (fields.includes('phone')) {
      return sendError(
        res,
        409,
        'An account with this phone number already exists',
        ERROR_CODES.PHONE_ALREADY_EXISTS
      );
    }
    return sendError(
      res,
      409,
      'A record with this unique value already exists',
      ERROR_CODES.DUPLICATE_RESOURCE
    );
  }

  if (err?.message === 'Not allowed by CORS') {
    return sendError(res, 403, 'Origin is not permitted by CORS policy', ERROR_CODES.CORS_FORBIDDEN);
  }

  console.error('[error]', env.isDevelopment ? err : err?.message || err);

  return sendError(
    res,
    500,
    env.isProduction ? 'An unexpected server error occurred' : err?.message || 'Internal server error',
    ERROR_CODES.INTERNAL_SERVER_ERROR
  );
};

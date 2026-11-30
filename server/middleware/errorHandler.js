// server/middleware/errorHandler.js
// Unit II: Centralized Error Handling Middleware and HTTP Status Codes

class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;

  // 1. Prisma Unique Constraint Violation (e.g. unique email or username)
  if (err.code === 'P2002') {
    statusCode = 409;
    const target = err.meta?.target ? ` (${err.meta.target})` : '';
    message = `Duplicate field value entered${target}. Please use a unique value.`;
  }

  // 2. Prisma Record Not Found
  if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Requested record was not found in database.';
  }

  // 3. Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Validation failed on document input fields.';
    details = Object.values(err.errors).map((e) => e.message);
  }

  // 4. JWT Malformed / Signature Error
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token signature.';
  }

  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    console.error('[UNHANDLED SERVER ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    error: message,
    details,
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
}

module.exports = {
  AppError,
  errorHandler
};


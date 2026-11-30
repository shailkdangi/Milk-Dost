const { sendError } = require('../utils/apiResponse');
const { getEnv } = require('../config/env');

function notFound(req, res) {
  return sendError(res, 404, 'Route not found');
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'CastError') {
    return sendError(res, 400, 'Invalid id');
  }

  if (err.code === 11000) {
    return sendError(res, 409, 'This record already exists');
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return sendError(res, 400, 'Validation failed', errors);
  }

  const status = err.statusCode || 500;
  const message =
    status === 500 && getEnv().nodeEnv === 'production'
      ? 'Something went wrong'
      : err.message || 'Something went wrong';

  if (status === 500) {
    console.error(err);
  }

  return sendError(res, status, message);
}

module.exports = { notFound, errorHandler };

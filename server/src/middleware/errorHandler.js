const ApiError = require('../utils/ApiError');

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let apiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((error) => error.message);
    apiError = ApiError.badRequest('Validation failed', errors);
  } else if (err.name === 'CastError') {
    apiError = ApiError.badRequest(`Invalid ${err.path || 'resource ID'}`);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    apiError = ApiError.conflict(field ? `${field} already exists` : 'Duplicate value');
  } else {
    console.error('ERROR:', err);
    apiError = ApiError.internal();
  }

  const response = {
    success: false,
    message: apiError.message,
  };

  if (apiError.errors) {
    response.errors = apiError.errors;
  }

  res.status(apiError.statusCode).json(response);
};

module.exports = errorHandler;
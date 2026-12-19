const ApiError = require('../utils/ApiError');

/**
 * Joi validation middleware factory
 * @param {Object} schema - Joi schema object with optional keys: body, query, params
 * @returns {Function} Express middleware
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(
    { body: req.body, query: req.query, params: req.params },
    { abortEarly: false, stripUnknown: true }
  );

  if (error) {
    const errors = error.details.map(detail => detail.message);
    return next(ApiError.badRequest('Validation failed', errors));
  }

  // Replace req.body, req.query, req.params with validated values
  if (value.body !== undefined) req.body = value.body;
  if (value.query !== undefined) req.query = value.query;
  if (value.params !== undefined) req.params = value.params;

  next();
};

module.exports = validate;
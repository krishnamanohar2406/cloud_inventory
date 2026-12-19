const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false });

  if (error) {
    const errors = error.details.map((detail) => ({
      field: detail.path.length ? detail.path.join('.') : 'body',
      message: detail.message,
    }));
    return next(ApiError.badRequest('Validation failed', errors));
  }

  req.body = value;
  return next();
};

module.exports = validate;
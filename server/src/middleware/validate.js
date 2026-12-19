const ApiError = require('../utils/ApiError');

const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false });

  if (error) {
    const errors = error.details.map((detail) => ({
      field: detail.path.length ? detail.path.join('.') : 'body',
      message: detail.message,
    }));
    return next(ApiError.badRequest('Validation failed', errors));
  }

  if (source === 'query') {
    req.validatedQuery = value;
  } else {
    req.body = value;
  }
  return next();
};

module.exports = validate;
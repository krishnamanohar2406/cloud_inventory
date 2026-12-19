const { timingSafeEqual } = require('crypto');
const ApiError = require('../utils/ApiError');

const requireApiToken = (req, res, next) => {
  const expectedToken = process.env.API_BEARER_TOKEN;
  if (!expectedToken) {
    return next(ApiError.internal());
  }

  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  if (!match) {
    return next(ApiError.unauthorized('Invalid or missing bearer token'));
  }

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(expectedToken);
  const valid = provided.length === expected.length && timingSafeEqual(provided, expected);

  if (!valid) {
    return next(ApiError.unauthorized('Invalid or missing bearer token'));
  }

  return next();
};

module.exports = requireApiToken;

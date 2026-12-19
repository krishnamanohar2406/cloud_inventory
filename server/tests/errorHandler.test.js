const mongoose = require('mongoose');
const ApiError = require('../src/utils/ApiError');
const errorHandler = require('../src/middleware/errorHandler');

const createResponse = () => ({
  headersSent: false,
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
});

describe('errorHandler', () => {
  it('uses the status and message from an ApiError', () => {
    const response = createResponse();

    errorHandler(ApiError.badRequest('Invalid input'), {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid input',
    });
  });

  it('maps Mongoose validation errors to 400', () => {
    const response = createResponse();
    const error = new mongoose.Error.ValidationError();
    error.addError('name', new mongoose.Error.ValidatorError({
      path: 'name',
      message: 'Name is required',
    }));

    errorHandler(error, {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      message: 'Validation failed',
      errors: ['Name is required'],
    });
  });

  it('maps Mongoose cast errors to 400', () => {
    const response = createResponse();
    const error = new mongoose.Error.CastError('ObjectId', 'invalid-id', '_id');

    errorHandler(error, {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid _id',
    });
  });

  it('maps duplicate key errors to 409', () => {
    const response = createResponse();
    const error = Object.assign(new Error('Duplicate key'), {
      code: 11000,
      keyValue: { name: 'duplicate' },
    });

    errorHandler(error, {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      message: 'name already exists',
    });
  });

  it('maps unknown errors to a generic 500 response', () => {
    const response = createResponse();
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    errorHandler(new Error('Internal detail'), {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
    });
    consoleError.mockRestore();
  });
});

const validate = require('../src/middleware/validate');
const { createResourceSchema } = require('../src/validators/resource.validator');

describe('validate middleware', () => {
  it('passes Joi field errors to the centralized error handler', () => {
    const req = {
      body: {
        name: 'Cloud VM',
        type: 'VM',
        environment: 'dev',
        provider: 'AWS',
        monthlyCost: -1,
      },
    };
    const next = jest.fn();

    validate(createResourceSchema)(req, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 400,
      message: 'Validation failed',
      errors: [
        {
          field: 'monthlyCost',
          message: 'Monthly cost must be greater than or equal to 0',
        },
      ],
    }));
  });

  it('replaces the request body with the validated and normalized value', () => {
    const req = {
      body: {
        name: '  Cloud VM  ',
        type: 'VM',
        environment: 'dev',
        provider: 'AWS',
        monthlyCost: 25,
      },
    };
    const next = jest.fn();

    validate(createResourceSchema)(req, {}, next);

    expect(req.body.name).toBe('Cloud VM');
    expect(req.body.status).toBe('running');
    expect(next).toHaveBeenCalledWith();
  });
});

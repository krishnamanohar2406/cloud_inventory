const Joi = require('joi');
const {
  RESOURCE_TYPES,
  ENVIRONMENTS,
  PROVIDERS,
  STATUSES,
  SORTABLE_FIELDS,
} = require('../constants/resource.constants');

const name = Joi.string()
  .trim()
  .min(1)
  .max(100)
  .messages({
    'string.empty': 'Name is required',
    'string.min': 'Name cannot be empty',
    'string.max': 'Name cannot exceed 100 characters',
    'any.required': 'Name is required',
  });

const resourceType = Joi.string()
  .valid(...RESOURCE_TYPES)
  .messages({
    'any.only': `Type must be one of: ${RESOURCE_TYPES.join(', ')}`,
    'any.required': 'Type is required',
  });

const environment = Joi.string()
  .valid(...ENVIRONMENTS)
  .messages({
    'any.only': `Environment must be one of: ${ENVIRONMENTS.join(', ')}`,
    'any.required': 'Environment is required',
  });

const provider = Joi.string()
  .valid(...PROVIDERS)
  .messages({
    'any.only': `Provider must be one of: ${PROVIDERS.join(', ')}`,
    'any.required': 'Provider is required',
  });

const status = Joi.string()
  .valid(...STATUSES)
  .messages({
    'any.only': `Status must be one of: ${STATUSES.join(', ')}`,
    'any.required': 'Status is required',
  });

const region = Joi.string()
  .trim()
  .max(50)
  .messages({ 'string.max': 'Region cannot exceed 50 characters' });

const owner = Joi.string()
  .trim()
  .max(100)
  .messages({ 'string.max': 'Owner cannot exceed 100 characters' });

const monthlyCost = Joi.number()
  .min(0)
  .messages({
    'number.base': 'Monthly cost must be a number',
    'number.min': 'Monthly cost must be greater than or equal to 0',
    'any.required': 'Monthly cost is required',
  });

const tags = Joi.array()
  .items(Joi.string().trim().max(50).messages({
    'string.max': 'Tag cannot exceed 50 characters',
  }))
  .max(50)
  .messages({
    'array.max': 'Tags cannot exceed 50 entries',
  });

const createResourceSchema = Joi.object({
  name: name.required(),
  type: resourceType.required(),
  environment: environment.required(),
  provider: provider.required(),
  region,
  status: status.default('running'),
  monthlyCost: monthlyCost.required(),
  owner,
  tags,
});

const updateResourceSchema = Joi.object({
  name,
  type: resourceType,
  environment,
  provider,
  region,
  status: Joi.forbidden().messages({
    'any.unknown': 'Status must be changed through the status endpoint',
  }),
  monthlyCost,
  owner,
  tags,
}).min(1);

const changeResourceStatusSchema = Joi.object({
  status: status.required(),
});

const listResourcesQuerySchema = Joi.object({
  environment,
  status,
  provider,
  search: Joi.string().trim().max(100).messages({
    'string.max': 'Search cannot exceed 100 characters',
  }),
  sort: Joi.string()
    .valid(...SORTABLE_FIELDS, ...SORTABLE_FIELDS.map((field) => `-${field}`))
    .default('-createdAt')
    .messages({
      'any.only': `Sort must be a sortable field, optionally prefixed with '-': ${SORTABLE_FIELDS.join(', ')}`,
    }),
  page: Joi.number().integer().min(1).default(1).messages({
    'number.base': 'Page must be a number',
    'number.integer': 'Page must be an integer',
    'number.min': 'Page must be at least 1',
  }),
  limit: Joi.number().integer().min(1).max(50).default(10).messages({
    'number.base': 'Limit must be a number',
    'number.integer': 'Limit must be an integer',
    'number.min': 'Limit must be at least 1',
    'number.max': 'Limit cannot exceed 50',
  }),
}).messages({
  'object.unknown': 'Unsupported query parameter',
});

module.exports = {
  createResourceSchema,
  updateResourceSchema,
  changeResourceStatusSchema,
  listResourcesQuerySchema,
};

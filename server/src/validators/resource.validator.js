const Joi = require('joi');

const resourceTypes = ['VM', 'Database', 'Storage', 'Container', 'LoadBalancer'];
const environments = ['dev', 'staging', 'production'];
const providers = ['AWS', 'Azure', 'GCP', 'Other'];
const statuses = ['running', 'stopped', 'maintenance', 'decommissioned'];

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
  .valid(...resourceTypes)
  .messages({
    'any.only': `Type must be one of: ${resourceTypes.join(', ')}`,
    'any.required': 'Type is required',
  });

const environment = Joi.string()
  .valid(...environments)
  .messages({
    'any.only': `Environment must be one of: ${environments.join(', ')}`,
    'any.required': 'Environment is required',
  });

const provider = Joi.string()
  .valid(...providers)
  .messages({
    'any.only': `Provider must be one of: ${providers.join(', ')}`,
    'any.required': 'Provider is required',
  });

const status = Joi.string()
  .valid(...statuses)
  .messages({
    'any.only': `Status must be one of: ${statuses.join(', ')}`,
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

const tags = Joi.array().items(Joi.string().trim());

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

module.exports = {
  createResourceSchema,
  updateResourceSchema,
  changeResourceStatusSchema,
};

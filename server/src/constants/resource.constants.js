const RESOURCE_TYPES = Object.freeze([
  'VM',
  'Database',
  'Storage',
  'Container',
  'LoadBalancer',
]);

const ENVIRONMENTS = Object.freeze(['dev', 'staging', 'production']);
const PROVIDERS = Object.freeze(['AWS', 'Azure', 'GCP', 'Other']);
const STATUSES = Object.freeze(['running', 'stopped', 'maintenance', 'decommissioned']);
const SORTABLE_FIELDS = Object.freeze([
  'name',
  'type',
  'environment',
  'provider',
  'region',
  'status',
  'monthlyCost',
  'owner',
  'createdAt',
  'updatedAt',
]);

module.exports = {
  RESOURCE_TYPES,
  ENVIRONMENTS,
  PROVIDERS,
  STATUSES,
  SORTABLE_FIELDS,
};

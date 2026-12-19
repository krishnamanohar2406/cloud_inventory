const Resource = require('../models/Resource');
const ApiError = require('../utils/ApiError');
const { SORTABLE_FIELDS } = require('../constants/resource.constants');
const sortableFields = new Set(SORTABLE_FIELDS);

const SUMMARY_PIPELINE = [
  // Compute dashboard facets in one aggregation pass.
  {
    $facet: {
      totalResources: [
        // Count every resource, including decommissioned resources.
        { $count: 'count' },
      ],
      totalCost: [
        // Exclude decommissioned resources from all cost calculations.
        { $match: { status: { $ne: 'decommissioned' } } },
        // Sum the monthly cost of the remaining resources.
        { $group: { _id: null, totalMonthlyCost: { $sum: '$monthlyCost' } } },
      ],
      costByEnvironment: [
        // Exclude decommissioned resources before grouping costs.
        { $match: { status: { $ne: 'decommissioned' } } },
        // Sum monthly costs for each environment.
        { $group: { _id: '$environment', monthlyCost: { $sum: '$monthlyCost' } } },
        // Return the environment name as a regular response field.
        { $project: { _id: 0, environment: '$_id', monthlyCost: 1 } },
        // Keep the output order stable for dashboard rendering.
        { $sort: { environment: 1 } },
      ],
      costByProvider: [
        // Exclude decommissioned resources before grouping costs.
        { $match: { status: { $ne: 'decommissioned' } } },
        // Sum monthly costs for each provider.
        { $group: { _id: '$provider', monthlyCost: { $sum: '$monthlyCost' } } },
        // Return the provider name as a regular response field.
        { $project: { _id: 0, provider: '$_id', monthlyCost: 1 } },
        // Keep the output order stable for dashboard rendering.
        { $sort: { provider: 1 } },
      ],
      countByStatus: [
        // Count every resource so decommissioned counts remain visible.
        { $group: { _id: '$status', count: { $sum: 1 } } },
        // Return each status as a regular response field.
        { $project: { _id: 0, status: '$_id', count: 1 } },
        // Keep the output order stable for dashboard rendering.
        { $sort: { status: 1 } },
      ],
      top5MostExpensive: [
        // Exclude decommissioned resources from the cost ranking.
        { $match: { status: { $ne: 'decommissioned' } } },
        // Rank costs high-to-low and break ties by name.
        { $sort: { monthlyCost: -1, name: 1 } },
        // Return only the five most expensive active resources.
        { $limit: 5 },
        // Select only the resource details used in the dashboard.
        {
          $project: {
            _id: 1,
            name: 1,
            type: 1,
            environment: 1,
            provider: 1,
            status: 1,
            monthlyCost: 1,
          },
        },
      ],
    },
  },
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createResource = async (req, res) => {
  const resource = await Resource.create(req.body);
  res.status(201).json({ success: true, data: resource });
};

const listResources = async (req, res) => {
  const {
    environment,
    status,
    provider,
    search,
    sort = '-createdAt',
    page = 1,
    limit = 10,
  } = req.validatedQuery;
  const filter = {};

  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (provider) filter.provider = provider;
  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: searchRegex },
      { owner: searchRegex },
      { tags: searchRegex },
    ];
  }

  const sortField = sort.startsWith('-') ? sort.slice(1) : sort;
  if (!sortableFields.has(sortField)) {
    throw ApiError.badRequest(`Cannot sort by '${sortField}'`);
  }
  const sortOrder = sort.startsWith('-') ? -1 : 1;
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Resource.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Resource.countDocuments(filter),
  ]);

  res.json({
    data,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
};

const getResource = async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    throw ApiError.notFound('Resource not found');
  }

  res.json({ success: true, data: resource });
};

const updateResource = async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );
  if (!resource) {
    throw ApiError.notFound('Resource not found');
  }

  res.json({ success: true, data: resource });
};

const changeResourceStatus = async (req, res) => {
  const { status } = req.body;
  const resource = await Resource.findOneAndUpdate(
    { _id: req.params.id, status: { $ne: status } },
    {
      $set: { status },
      $push: { statusHistory: { status, changedAt: new Date() } },
    },
    { new: true, runValidators: true }
  );

  if (resource) {
    return res.json({ success: true, data: resource });
  }

  const existingResource = await Resource.findById(req.params.id);
  if (!existingResource) {
    throw ApiError.notFound('Resource not found');
  }

  return res.json({ success: true, data: existingResource });
};

const deleteResource = async (req, res) => {
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) {
    throw ApiError.notFound('Resource not found');
  }

  res.status(204).end();
};

const getSummary = async (req, res) => {
  const [facets = {}] = await Resource.aggregate(SUMMARY_PIPELINE);

  res.json({
    totalResources: facets.totalResources?.[0]?.count || 0,
    totalMonthlyCost: facets.totalCost?.[0]?.totalMonthlyCost || 0,
    costByEnvironment: facets.costByEnvironment || [],
    costByProvider: facets.costByProvider || [],
    countByStatus: facets.countByStatus || [],
    top5MostExpensive: facets.top5MostExpensive || [],
  });
};

module.exports = {
  createResource,
  listResources,
  getResource,
  updateResource,
  changeResourceStatus,
  deleteResource,
  getSummary,
};

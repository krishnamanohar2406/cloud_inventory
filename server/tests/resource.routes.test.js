const request = require('supertest');
const API_TOKEN = 'resource-route-test-token';
process.env.API_BEARER_TOKEN = API_TOKEN;
const app = require('../src/app');
const Resource = require('../src/models/Resource');

const apiRequest = (method, path) => request(app)[method](path)
  .set('Authorization', `Bearer ${API_TOKEN}`);

const makeResource = (overrides = {}) => ({
  _id: '507f1f77bcf86cd799439011',
  name: 'Cloud VM',
  type: 'VM',
  environment: 'dev',
  provider: 'AWS',
  status: 'running',
  monthlyCost: 25,
  statusHistory: [{ status: 'running', changedAt: new Date('2026-01-01T00:00:00Z') }],
  ...overrides,
});

const makeFindQuery = (result) => {
  const query = {
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(result),
  };
  return query;
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('/api/resources endpoints', () => {
  it('creates a resource', async () => {
    const resource = makeResource();
    jest.spyOn(Resource, 'create').mockResolvedValue(resource);

    const response = await apiRequest('post', '/api/resources')
      .send({
        name: resource.name,
        type: resource.type,
        environment: resource.environment,
        provider: resource.provider,
        monthlyCost: resource.monthlyCost,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe(resource.name);
    expect(Resource.create).toHaveBeenCalledWith(expect.objectContaining({
      status: 'running',
    }));
  });

  it('lists resources with filters, escaped search, sorting, and pagination', async () => {
    const query = makeFindQuery([makeResource()]);
    jest.spyOn(Resource, 'find').mockReturnValue(query);
    jest.spyOn(Resource, 'countDocuments').mockResolvedValue(3);

    const response = await apiRequest('get', '/api/resources')
      .query({
        environment: 'dev',
        status: 'running',
        provider: 'AWS',
        search: 'vm.*',
        sort: '-monthlyCost',
        page: '2',
        limit: '2',
      });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      page: 2,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    const filter = Resource.find.mock.calls[0][0];
    expect(filter).toMatchObject({
      environment: 'dev',
      status: 'running',
      provider: 'AWS',
    });
    expect(filter.$or.map((condition) => [
      Object.keys(condition)[0],
      Object.values(condition)[0].source,
    ])).toEqual([
      ['name', 'vm\\.\\*'],
      ['owner', 'vm\\.\\*'],
      ['tags', 'vm\\.\\*'],
    ]);
    expect(query.sort).toHaveBeenCalledWith({ monthlyCost: -1 });
    expect(query.skip).toHaveBeenCalledWith(2);
    expect(query.limit).toHaveBeenCalledWith(2);
  });

  it('rejects list limits greater than 50', async () => {
    const response = await apiRequest('get', '/api/resources?limit=51');

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'limit' }),
    ]));
  });

  it('rejects operator objects passed as filter query parameters', async () => {
    const response = await apiRequest('get', '/api/resources?status[$ne]=running');

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'status' }),
    ]));
  });

  it('returns faceted summary data and excludes decommissioned resources from costs', async () => {
    const aggregateResult = {
      totalResources: [{ count: 3 }],
      totalCost: [{ totalMonthlyCost: 45 }],
      costByEnvironment: [{ environment: 'dev', monthlyCost: 25 }],
      costByProvider: [{ provider: 'AWS', monthlyCost: 45 }],
      countByStatus: [
        { status: 'decommissioned', count: 1 },
        { status: 'running', count: 2 },
      ],
      top5MostExpensive: [{ name: 'Cloud VM', monthlyCost: 25 }],
    };
    const aggregate = jest.spyOn(Resource, 'aggregate').mockResolvedValue([aggregateResult]);

    const response = await apiRequest('get', '/api/resources/summary');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalResources: 3,
      totalMonthlyCost: 45,
      costByEnvironment: [{ environment: 'dev', monthlyCost: 25 }],
      costByProvider: [{ provider: 'AWS', monthlyCost: 45 }],
      countByStatus: [
        { status: 'decommissioned', count: 1 },
        { status: 'running', count: 2 },
      ],
      top5MostExpensive: [{ name: 'Cloud VM', monthlyCost: 25 }],
    });
    const facets = aggregate.mock.calls[0][0][0].$facet;
    expect(facets.totalResources).toEqual([{ $count: 'count' }]);
    expect(facets.countByStatus[0]).toEqual({
      $group: { _id: '$status', count: { $sum: 1 } },
    });
    expect(facets.totalCost[0]).toEqual({
      $match: { status: { $ne: 'decommissioned' } },
    });
    expect(facets.costByEnvironment[0]).toEqual(facets.totalCost[0]);
    expect(facets.costByProvider[0]).toEqual(facets.totalCost[0]);
    expect(facets.top5MostExpensive[0]).toEqual(facets.totalCost[0]);
  });

  it('returns zero totals and empty arrays for an empty collection', async () => {
    jest.spyOn(Resource, 'aggregate').mockResolvedValue([{
      totalResources: [],
      totalCost: [],
      costByEnvironment: [],
      costByProvider: [],
      countByStatus: [],
      top5MostExpensive: [],
    }]);

    const response = await apiRequest('get', '/api/resources/summary');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalResources: 0,
      totalMonthlyCost: 0,
      costByEnvironment: [],
      costByProvider: [],
      countByStatus: [],
      top5MostExpensive: [],
    });
  });

  it('handles an empty aggregation result', async () => {
    jest.spyOn(Resource, 'aggregate').mockResolvedValue([]);

    const response = await apiRequest('get', '/api/resources/summary');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalResources: 0,
      totalMonthlyCost: 0,
      costByEnvironment: [],
      costByProvider: [],
      countByStatus: [],
      top5MostExpensive: [],
    });
  });

  it('gets a resource by ID and returns 404 when it does not exist', async () => {
    jest.spyOn(Resource, 'findById')
      .mockResolvedValueOnce(makeResource())
      .mockResolvedValueOnce(null);

    const found = await apiRequest('get', '/api/resources/507f1f77bcf86cd799439011');
    const missing = await apiRequest('get', '/api/resources/507f1f77bcf86cd799439012');

    expect(found.status).toBe(200);
    expect(found.body.data.name).toBe('Cloud VM');
    expect(missing.status).toBe(404);
  });

  it('updates a resource with Mongoose validators enabled', async () => {
    const updated = makeResource({ monthlyCost: 40 });
    const findByIdAndUpdate = jest.spyOn(Resource, 'findByIdAndUpdate').mockResolvedValue(updated);

    const response = await apiRequest('put', '/api/resources/507f1f77bcf86cd799439011')
      .send({ monthlyCost: 40 });

    expect(response.status).toBe(200);
    expect(response.body.data.monthlyCost).toBe(40);
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      { monthlyCost: 40 },
      { new: true, runValidators: true }
    );
  });

  it('changes status once and does not append history for a repeated status', async () => {
    const changed = makeResource({
      status: 'stopped',
      statusHistory: [
        { status: 'running', changedAt: new Date('2026-01-01T00:00:00Z') },
        { status: 'stopped', changedAt: new Date('2026-01-02T00:00:00Z') },
      ],
    });
    jest.spyOn(Resource, 'findOneAndUpdate').mockResolvedValueOnce(changed).mockResolvedValueOnce(null);
    jest.spyOn(Resource, 'findById').mockResolvedValue(changed);

    const changedResponse = await apiRequest('patch', '/api/resources/507f1f77bcf86cd799439011/status')
      .send({ status: 'stopped' });
    const repeatedResponse = await apiRequest('patch', '/api/resources/507f1f77bcf86cd799439011/status')
      .send({ status: 'stopped' });

    expect(changedResponse.status).toBe(200);
    expect(changedResponse.body.data.statusHistory).toHaveLength(2);
    expect(repeatedResponse.status).toBe(200);
    expect(Resource.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(Resource.findOneAndUpdate.mock.calls[0][0]).toEqual({
      _id: '507f1f77bcf86cd799439011',
      status: { $ne: 'stopped' },
    });
    expect(Resource.findOneAndUpdate.mock.calls[0][1].$push.statusHistory.status).toBe('stopped');
  });

  it('deletes a resource and returns 404 when it does not exist', async () => {
    jest.spyOn(Resource, 'findByIdAndDelete')
      .mockResolvedValueOnce(makeResource())
      .mockResolvedValueOnce(null);

    const deleted = await apiRequest('delete', '/api/resources/507f1f77bcf86cd799439011');
    const missing = await apiRequest('delete', '/api/resources/507f1f77bcf86cd799439012');

    expect(deleted.status).toBe(204);
    expect(missing.status).toBe(404);
  });
});

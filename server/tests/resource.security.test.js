const request = require('supertest');
const API_TOKEN = 'resource-security-test-token';
process.env.API_BEARER_TOKEN = API_TOKEN;
const app = require('../src/app');
const Resource = require('../src/models/Resource');

afterEach(() => {
  jest.restoreAllMocks();
});

describe('resource API security', () => {
  it('rejects missing and invalid bearer tokens', async () => {
    const missing = await request(app).get('/api/resources/summary');
    const invalid = await request(app)
      .get('/api/resources/summary')
      .set('Authorization', 'Bearer invalid-token');

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(missing.body.message).toBe('Invalid or missing bearer token');
  });

  it('allows the configured bearer token', async () => {
    jest.spyOn(Resource, 'aggregate').mockResolvedValue([{
      totalResources: [],
      totalCost: [],
      costByEnvironment: [],
      costByProvider: [],
      countByStatus: [],
      top5MostExpensive: [],
    }]);

    const response = await request(app)
      .get('/api/resources/summary')
      .set('Authorization', `Bearer ${API_TOKEN}`);

    expect(response.status).toBe(200);
  });

  it('fails closed when the server token is not configured', async () => {
    const configuredToken = process.env.API_BEARER_TOKEN;
    delete process.env.API_BEARER_TOKEN;

    try {
      const response = await request(app)
        .get('/api/resources/summary')
        .set('Authorization', `Bearer ${API_TOKEN}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe('Internal server error');
    } finally {
      process.env.API_BEARER_TOKEN = configuredToken;
    }
  });

  it('keeps health public and rejects untrusted CORS origins', async () => {
    const health = await request(app).get('/api/health');
    const allowedOrigin = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    const blockedOrigin = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');

    expect(health.status).toBe(200);
    expect(allowedOrigin.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(blockedOrigin.status).toBe(403);
  });
});

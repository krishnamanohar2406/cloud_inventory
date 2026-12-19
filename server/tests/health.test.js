const request = require('supertest');
const app = require('../src/app');

describe('GET /api/health', () => {
  it('returns a successful health response', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'CloudInventory API is healthy',
    });
  });

  it('returns the standard not-found error shape for unknown routes', async () => {
    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      message: 'Route /api/unknown not found',
    });
  });
});

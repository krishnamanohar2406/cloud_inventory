const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoClient } = require('mongodb');
const Resource = require('../src/models/Resource');
const { createResourceSchema } = require('../src/validators/resource.validator');

const validResource = (overrides = {}) => ({
  name: 'Cloud VM',
  type: 'VM',
  environment: 'dev',
  provider: 'AWS',
  monthlyCost: 25,
  ...overrides,
});

describe('Resource persistence', () => {
  let mongoServer;
  let mongoClient;
  let collection;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    mongoClient = new MongoClient(mongoServer.getUri());
    await mongoClient.connect();
    collection = mongoClient.db('cloud_inventory_test').collection('resources');
    const [nameFields, nameIndexOptions] = Resource.schema.indexes().find(
      ([fields, options]) => fields.name === 1 && options.unique
    );
    await collection.createIndex(nameFields, nameIndexOptions);
  }, 60000);

  afterEach(async () => {
    await collection.deleteMany({});
  });

  afterAll(async () => {
    if (mongoClient) {
      await mongoClient.close();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('records the initial status when a resource is created', async () => {
    const insertOne = jest.spyOn(Resource.collection, 'insertOne')
      .mockImplementation(async (document) => ({
        acknowledged: true,
        insertedId: document._id,
      }));

    try {
      const resource = await Resource.create(validResource({ status: 'stopped' }));

      expect(resource.statusHistory).toHaveLength(1);
      expect(resource.statusHistory[0].status).toBe('stopped');
      expect(resource.statusHistory[0].changedAt).toBeInstanceOf(Date);
    } finally {
      insertOne.mockRestore();
    }
  });

  it('rejects duplicate names regardless of case', async () => {
    await collection.insertOne({ name: 'Cloud VM' });

    await expect(
      collection.insertOne({ name: 'cloud vm' })
    ).rejects.toMatchObject({ code: 11000 });
  });
});

describe('Resource model validation', () => {
  it('rejects a negative monthly cost with a model validation error', async () => {
    const resource = new Resource(validResource({ monthlyCost: -1 }));

    await expect(resource.validate()).rejects.toThrow(
      'Monthly cost must be greater than or equal to 0'
    );
  });

  it('rejects tags exceeding the entry and value limits', async () => {
    const tooManyTags = new Resource(validResource({
      tags: Array.from({ length: 51 }, (_, index) => `tag-${index}`),
    }));
    const longTag = new Resource(validResource({ tags: ['x'.repeat(51)] }));

    await expect(tooManyTags.validate()).rejects.toThrow('Tags cannot exceed 50 entries');
    await expect(longTag.validate()).rejects.toThrow('Tag cannot exceed 50 characters');
  });
});

describe('createResourceSchema', () => {
  it('rejects a negative monthly cost', () => {
    const { error } = createResourceSchema.validate(validResource({ monthlyCost: -1 }));

    expect(error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['monthlyCost'],
          message: 'Monthly cost must be greater than or equal to 0',
        }),
      ])
    );
  });

  it('rejects oversized tags before database operations', () => {
    const tooManyTags = createResourceSchema.validate(validResource({
      tags: Array.from({ length: 51 }, (_, index) => `tag-${index}`),
    }));
    const longTag = createResourceSchema.validate(validResource({ tags: ['x'.repeat(51)] }));

    expect(tooManyTags.error.details[0].message).toBe('Tags cannot exceed 50 entries');
    expect(longTag.error.details[0].message).toBe('Tag cannot exceed 50 characters');
  });
});

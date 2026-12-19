const mongoose = require('mongoose');
const {
  RESOURCE_TYPES,
  ENVIRONMENTS,
  PROVIDERS,
  STATUSES,
} = require('../constants/resource.constants');

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: {
      values: STATUSES,
      message: `Status must be one of: ${STATUSES.join(', ')}`,
    },
    required: [true, 'Status is required'],
  },
  changedAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const resourceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
    minlength: [1, 'Name cannot be empty'],
  },
  type: {
    type: String,
    required: [true, 'Type is required'],
    enum: {
      values: RESOURCE_TYPES,
      message: `Type must be one of: ${RESOURCE_TYPES.join(', ')}`,
    },
  },
  environment: {
    type: String,
    required: [true, 'Environment is required'],
    enum: {
      values: ENVIRONMENTS,
      message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}`,
    },
  },
  provider: {
    type: String,
    required: [true, 'Provider is required'],
    enum: {
      values: PROVIDERS,
      message: `Provider must be one of: ${PROVIDERS.join(', ')}`,
    },
  },
  region: {
    type: String,
    trim: true,
    maxlength: [50, 'Region cannot exceed 50 characters'],
  },
  status: {
    type: String,
    required: [true, 'Status is required'],
    enum: {
      values: STATUSES,
      message: `Status must be one of: ${STATUSES.join(', ')}`,
    },
    default: 'running',
  },
  monthlyCost: {
    type: Number,
    required: [true, 'Monthly cost is required'],
    min: [0, 'Monthly cost must be greater than or equal to 0'],
  },
  owner: {
    type: String,
    trim: true,
    maxlength: [100, 'Owner cannot exceed 100 characters'],
  },
  tags: {
    type: [{
      type: String,
      trim: true,
      maxlength: [50, 'Tag cannot exceed 50 characters'],
    }],
    default: [],
    validate: {
      validator: (tags) => Array.isArray(tags) && tags.length <= 50,
      message: 'Tags cannot exceed 50 entries',
    },
  },
  statusHistory: {
    type: [statusHistorySchema],
    default: [],
  },
}, {
  timestamps: true,
});

resourceSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

resourceSchema.index({ environment: 1 });
resourceSchema.index({ status: 1 });
resourceSchema.index({ provider: 1 });
resourceSchema.index({ type: 1 });
resourceSchema.index({ createdAt: -1 });

resourceSchema.pre('save', function addInitialStatusToHistory() {
  if (this.isNew) {
    this.statusHistory.push({ status: this.status });
  }
});

module.exports = mongoose.model('Resource', resourceSchema);
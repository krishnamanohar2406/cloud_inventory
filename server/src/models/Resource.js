const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['running', 'stopped', 'maintenance', 'decommissioned'],
    required: true,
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
  },
  type: {
    type: String,
    required: [true, 'Type is required'],
    enum: {
      values: ['VM', 'Database', 'Storage', 'Container', 'LoadBalancer'],
      message: 'Type must be one of: VM, Database, Storage, Container, LoadBalancer',
    },
  },
  environment: {
    type: String,
    required: [true, 'Environment is required'],
    enum: {
      values: ['dev', 'staging', 'production'],
      message: 'Environment must be one of: dev, staging, production',
    },
  },
  provider: {
    type: String,
    required: [true, 'Provider is required'],
    enum: {
      values: ['AWS', 'Azure', 'GCP', 'Other'],
      message: 'Provider must be one of: AWS, Azure, GCP, Other',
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
      values: ['running', 'stopped', 'maintenance', 'decommissioned'],
      message: 'Status must be one of: running, stopped, maintenance, decommissioned',
    },
    default: 'running',
  },
  monthlyCost: {
    type: Number,
    required: [true, 'Monthly cost is required'],
    min: [0, 'Monthly cost must be >= 0'],
  },
  owner: {
    type: String,
    trim: true,
    maxlength: [100, 'Owner cannot exceed 100 characters'],
  },
  tags: {
    type: [String],
    default: [],
  },
  statusHistory: {
    type: [statusHistorySchema],
    default: [],
  },
}, {
  timestamps: true,
});

// Case-insensitive unique index on name
resourceSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

// Indexes for common queries
resourceSchema.index({ environment: 1 });
resourceSchema.index({ status: 1 });
resourceSchema.index({ provider: 1 });
resourceSchema.index({ type: 1 });
resourceSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Resource', resourceSchema);
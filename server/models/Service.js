const mongoose = require('mongoose');
const { ENVIRONMENTS, SERVICE_STATUSES } = require('../config/constants');

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Service name is required'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    environment: {
      type: String,
      enum: { values: ENVIRONMENTS, message: 'Environment must be one of: ' + ENVIRONMENTS.join(', ') },
      required: [true, 'Environment is required'],
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Owner is required'] },
    // Derived from open incidents (see services/healthService.js), not set by users.
    status: { type: String, enum: SERVICE_STATUSES, default: 'operational' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Alert ingestion credential. Only a SHA-256 hash is stored; the real key is shown once.
    // No default on purpose: a sparse unique index ignores services that have no key.
    ingestKeyHash: { type: String, select: false, unique: true, sparse: true },
    ingestKeyCreatedAt: { type: Date },
  },
  { timestamps: true }
);

// The same service name may exist once per environment (e.g. "api" in staging and production).
serviceSchema.index({ name: 1, environment: 1 }, { unique: true });
serviceSchema.index({ status: 1 });

serviceSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Service', serviceSchema);

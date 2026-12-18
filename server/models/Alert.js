const mongoose = require('mongoose');
const { SEVERITIES } = require('../config/constants');

const alertSchema = new mongoose.Schema(
  {
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    message: { type: String, required: [true, 'Alert message is required'], trim: true, maxlength: 1000 },
    severity: { type: String, enum: SEVERITIES, required: true },
    source: { type: String, trim: true, maxlength: 80, default: 'api' },
    fingerprint: { type: String, required: true },
    incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', default: null },
    receivedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

alertSchema.index({ serviceId: 1, receivedAt: -1 });
alertSchema.index({ incidentId: 1 });
alertSchema.index({ fingerprint: 1 });

module.exports = mongoose.model('Alert', alertSchema);

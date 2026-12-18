const mongoose = require('mongoose');
const { SEVERITIES, INCIDENT_STATUSES } = require('../config/constants');

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: [true, 'Service is required'] },
    severity: {
      type: String,
      enum: { values: SEVERITIES, message: 'Severity must be one of: ' + SEVERITIES.join(', ') },
      required: [true, 'Severity is required'],
    },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'open' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = created by an alert
    // Used for duplicate detection (filled by alert ingestion in Phase 4).
    fingerprint: { type: String, default: null },
    occurrenceCount: { type: Number, default: 1, min: 1 },
    firstOccurrence: { type: Date, default: Date.now },
    lastOccurrence: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Indexes for the queries the app runs most often.
incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ serviceId: 1, status: 1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ fingerprint: 1, serviceId: 1, status: 1 }); // duplicate lookup
incidentSchema.index({ createdAt: -1 });

incidentSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Incident', incidentSchema);

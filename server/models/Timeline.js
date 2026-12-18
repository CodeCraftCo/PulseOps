const mongoose = require('mongoose');
const { TIMELINE_ACTIONS, TIMELINE_SOURCES } = require('../config/constants');

const timelineSchema = new mongoose.Schema(
  {
    incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true },
    action: { type: String, enum: TIMELINE_ACTIONS, required: true },
    details: { type: String, trim: true, maxlength: 2000, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null for system/alert
    source: { type: String, enum: TIMELINE_SOURCES, default: 'user' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

timelineSchema.index({ incidentId: 1, createdAt: 1 });

module.exports = mongoose.model('Timeline', timelineSchema);

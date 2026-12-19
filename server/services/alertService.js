const config = require('../config/env');
const Alert = require('../models/Alert');
const Incident = require('../models/Incident');
const { createFingerprint } = require('../utils/fingerprint');
const { classifySeverity, maxSeverity, severityFloorForOccurrences } = require('./severityService');
const { addTimelineEntries } = require('./timelineService');
const { recalculateServiceStatus } = require('./healthService');

const makeTitle = (message) => {
  const firstLine = message.split('\n')[0].trim();
  return firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
};

// Core of the platform: turns one incoming alert into either
//   (a) a new incident, or
//   (b) one more occurrence of an existing, still-active incident (duplicate grouping).
const ingestAlert = async (service, { message, severity, source = 'api' }) => {
  const now = new Date();
  const fingerprint = createFingerprint(service._id, message);
  const classified = classifySeverity(message, severity);
  const windowStart = new Date(now.getTime() - config.dedupeWindowMinutes * 60 * 1000);

  // Step 1: is there an unresolved incident with this fingerprint seen inside the time window?
  // findOneAndUpdate does "find + increment" as ONE atomic database operation, so two alerts
  // arriving at the same moment cannot both read the same old counter value.
  let incident = await Incident.findOneAndUpdate(
    { serviceId: service._id, fingerprint, status: { $ne: 'resolved' }, lastOccurrence: { $gte: windowStart } },
    { $inc: { occurrenceCount: 1 }, $set: { lastOccurrence: now } },
    { new: true }
  );
  const deduplicated = Boolean(incident);
  const entries = [];

  if (deduplicated) {
    // Step 2a: grouped - record the alert and raise severity if the evidence says so.
    entries.push({
      incidentId: incident._id,
      action: 'alert_received',
      details: `Repeated alert from ${source} (occurrence #${incident.occurrenceCount})`,
      source: 'alert',
    });

    const target = maxSeverity(incident.severity, classified, severityFloorForOccurrences(incident.occurrenceCount));
    if (target !== incident.severity) {
      entries.push({
        incidentId: incident._id,
        action: 'severity_updated',
        details: `Severity raised from ${incident.severity} to ${target} automatically`,
        source: 'system',
      });
      incident.severity = target;
      await incident.save();
    }
  } else {
    // Step 2b: no match - open a new incident.
    incident = await Incident.create({
      title: makeTitle(message),
      description: message,
      serviceId: service._id,
      severity: classified,
      status: 'open',
      createdBy: null, // created by the system, not a person
      fingerprint,
      occurrenceCount: 1,
      firstOccurrence: now,
      lastOccurrence: now,
    });
    entries.push(
      {
        incidentId: incident._id,
        action: 'incident_created',
        details: `Incident created automatically from an alert (severity "${classified}")`,
        source: 'alert',
      },
      {
        incidentId: incident._id,
        action: 'alert_received',
        details: `Alert received from ${source}`,
        source: 'alert',
      }
    );
  }

  const alert = await Alert.create({
    serviceId: service._id,
    message,
    severity: classified,
    source,
    fingerprint,
    incidentId: incident._id,
    receivedAt: now,
  });

  await addTimelineEntries(entries);
  await recalculateServiceStatus(service._id);

  return { incident, alert, deduplicated };
};

module.exports = { ingestAlert };

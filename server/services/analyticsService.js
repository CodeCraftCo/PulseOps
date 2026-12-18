const Incident = require('../models/Incident');
const Service = require('../models/Service');
const { SEVERITIES, INCIDENT_STATUSES, SERVICE_STATUSES } = require('../config/constants');

// Turns [{_id:'high',count:2}] into {low:0, medium:0, high:2, critical:0}.
const toCountMap = (rows, keys) => {
  const map = Object.fromEntries(keys.map((k) => [k, 0]));
  rows.forEach((r) => {
    if (r._id in map) map[r._id] = r.count;
  });
  return map;
};

const groupCount = (model, field) => model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

// All numbers come from MongoDB. "Open" here means unresolved (open + investigating).
const getDashboardStats = async () => {
  const [totalServices, totalIncidents, criticalOpen, bySeverityRows, byStatusRows, healthRows, services] =
    await Promise.all([
      Service.countDocuments(),
      Incident.countDocuments(),
      Incident.countDocuments({ severity: 'critical', status: { $ne: 'resolved' } }),
      groupCount(Incident, 'severity'),
      groupCount(Incident, 'status'),
      groupCount(Service, 'status'),
      Service.find().select('name environment status').sort({ name: 1 }).limit(12),
    ]);

  const byStatus = toCountMap(byStatusRows, INCIDENT_STATUSES);

  return {
    totals: {
      services: totalServices,
      incidents: totalIncidents,
      open: byStatus.open + byStatus.investigating,
      critical: criticalOpen,
      resolved: byStatus.resolved,
    },
    bySeverity: toCountMap(bySeverityRows, SEVERITIES),
    byStatus,
    serviceHealth: toCountMap(healthRows, SERVICE_STATUSES),
    services,
  };
};

const getRecentIncidents = (limit = 5) =>
  Incident.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('serviceId', 'name environment')
    .populate('assignedTo', 'name');

module.exports = { getDashboardStats, getRecentIncidents };

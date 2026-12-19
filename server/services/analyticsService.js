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

// ---------- Analytics page (admin) ----------
const Alert = require('../models/Alert');

const dayKey = (date) => date.toISOString().slice(0, 10);

// Fills days that have no data with 0 so charts show a continuous line.
const fillDays = (rows, days) => {
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  const result = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const key = dayKey(d);
    result.push({ date: key, count: counts[key] || 0 });
  }
  return result;
};

const perDay = (model, field, since) =>
  model.aggregate([
    { $match: { [field]: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: `$${field}` } }, count: { $sum: 1 } } },
  ]);

const getAnalytics = async (days = 14) => {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - (days - 1));
  since.setUTCHours(0, 0, 0, 0);

  const [incidentRows, alertRows, mttrRows, topServices, dupRows, totalAlerts] = await Promise.all([
    perDay(Incident, 'createdAt', since),
    perDay(Alert, 'receivedAt', since),
    Incident.aggregate([
      { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
      { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } }, count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $group: { _id: '$serviceId', incidents: { $sum: 1 } } },
      { $sort: { incidents: -1 } },
      { $limit: 5 },
      { $lookup: { from: Service.collection.name, localField: '_id', foreignField: '_id', as: 'service' } },
      { $unwind: '$service' },
      { $project: { _id: 0, name: '$service.name', environment: '$service.environment', incidents: 1 } },
    ]),
    Incident.aggregate([{ $group: { _id: null, total: { $sum: { $subtract: ['$occurrenceCount', 1] } } } }]),
    Alert.countDocuments(),
  ]);

  return {
    days,
    incidentsPerDay: fillDays(incidentRows, days),
    alertsPerDay: fillDays(alertRows, days),
    meanTimeToResolveMinutes: mttrRows.length ? Math.round(mttrRows[0].avgMs / 60000) : null,
    resolvedCount: mttrRows.length ? mttrRows[0].count : 0,
    topServices,
    totalAlerts,
    duplicatesGrouped: dupRows.length ? dupRows[0].total : 0,
  };
};

module.exports.getAnalytics = getAnalytics;

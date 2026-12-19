const Alert = require('../models/Alert');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { ingestAlert } = require('../services/alertService');

const populateAlert = (query) =>
  query.populate('serviceId', 'name environment').populate('incidentId', 'title status severity occurrenceCount');

// POST /api/alerts/ingest  (x-api-key header; used by external applications)
const ingest = asyncHandler(async (req, res) => {
  const { serviceId, message, severity, source } = req.body;
  if (serviceId && serviceId !== req.service._id.toString()) {
    throw new AppError('This API key does not belong to the given service', 403);
  }

  const { incident, alert, deduplicated } = await ingestAlert(req.service, { message, severity, source });

  res.status(deduplicated ? 200 : 201).json({
    success: true,
    message: deduplicated ? 'Alert grouped into an existing incident' : 'Incident created from alert',
    data: {
      alertId: alert._id,
      incidentId: incident._id,
      deduplicated,
      occurrenceCount: incident.occurrenceCount,
      severity: incident.severity,
    },
  });
});

// GET /api/alerts - ?serviceId=&severity=&incidentId=&search=&page=&limit=
const listAlerts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.serviceId) filter.serviceId = req.query.serviceId;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.incidentId) filter.incidentId = req.query.incidentId;
  if (req.query.search) filter.message = new RegExp(escapeRegex(req.query.search), 'i');

  const [alerts, total] = await Promise.all([
    populateAlert(Alert.find(filter).sort({ receivedAt: -1 }).skip(skip).limit(limit)),
    Alert.countDocuments(filter),
  ]);
  res.json({ success: true, data: alerts, pagination: buildPaginationMeta(total, page, limit) });
});

// GET /api/alerts/:id
const getAlert = asyncHandler(async (req, res) => {
  const alert = await populateAlert(Alert.findById(req.params.id));
  if (!alert) throw new AppError('Alert not found', 404);
  res.json({ success: true, data: { alert } });
});

module.exports = { ingest, listAlerts, getAlert };

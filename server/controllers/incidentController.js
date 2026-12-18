const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const incidentService = require('../services/incidentService');

// GET /api/incidents - ?status=&severity=&serviceId=&assignedTo=(me|id)&search=&sort=&page=&limit=
const listIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.serviceId) filter.serviceId = req.query.serviceId;
  if (req.query.assignedTo) {
    filter.assignedTo = req.query.assignedTo === 'me' ? req.user._id : req.query.assignedTo;
  }
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  const sortKey = req.query.sort || '-createdAt';
  const sort = { [sortKey.replace('-', '')]: sortKey.startsWith('-') ? -1 : 1 };

  const [incidents, total] = await Promise.all([
    incidentService.populateIncident(Incident.find(filter).sort(sort).skip(skip).limit(limit)),
    Incident.countDocuments(filter),
  ]);
  res.json({ success: true, data: incidents, pagination: buildPaginationMeta(total, page, limit) });
});

// GET /api/incidents/:id
const getIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.populateIncident(Incident.findById(req.params.id));
  if (!incident) throw new AppError('Incident not found', 404);
  res.json({ success: true, data: { incident } });
});

// POST /api/incidents
const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user);
  res.status(201).json({ success: true, message: 'Incident created', data: { incident } });
});

// PATCH /api/incidents/:id
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
  res.json({ success: true, message: 'Incident updated', data: { incident } });
});

// DELETE /api/incidents/:id (admin)
const deleteIncident = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident(req.params.id);
  res.json({ success: true, message: 'Incident deleted' });
});

module.exports = { listIncidents, getIncident, createIncident, updateIncident, deleteIncident };

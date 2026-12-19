const Service = require('../models/Service');
const Incident = require('../models/Incident');
const Timeline = require('../models/Timeline');
const Alert = require('../models/Alert');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { generateIngestKey } = require('../utils/ingestKey');

const ensureActiveOwner = async (ownerId) => {
  const owner = await User.findById(ownerId);
  if (!owner || !owner.isActive) throw new AppError('Owner must be an existing, active user', 400);
};

// GET /api/services - ?search=&environment=&status=&page=&limit=
const listServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.environment) filter.environment = req.query.environment;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.name = new RegExp(escapeRegex(req.query.search), 'i');

  const [services, total] = await Promise.all([
    Service.find(filter).populate('owner', 'name email').sort({ name: 1 }).skip(skip).limit(limit),
    Service.countDocuments(filter),
  ]);
  res.json({ success: true, data: services, pagination: buildPaginationMeta(total, page, limit) });
});

// GET /api/services/:id
const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate('owner', 'name email');
  if (!service) throw new AppError('Service not found', 404);
  res.json({ success: true, data: { service } });
});

// POST /api/services (admin)
const createService = asyncHandler(async (req, res) => {
  const { name, description, environment, owner } = req.body;
  await ensureActiveOwner(owner);

  const service = await Service.create({ name, description, environment, owner, createdBy: req.user._id });
  await service.populate('owner', 'name email');
  res.status(201).json({ success: true, message: 'Service created', data: { service } });
});

// PATCH /api/services/:id (admin). Status is derived from incidents, so it is not editable here.
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);

  const { name, description, environment, owner } = req.body;
  if (owner !== undefined) {
    await ensureActiveOwner(owner);
    service.owner = owner;
  }
  if (name !== undefined) service.name = name;
  if (description !== undefined) service.description = description;
  if (environment !== undefined) service.environment = environment;

  await service.save();
  await service.populate('owner', 'name email');
  res.json({ success: true, message: 'Service updated', data: { service } });
});

// DELETE /api/services/:id (admin). Blocked while unresolved incidents exist.
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);

  const unresolved = await Incident.countDocuments({ serviceId: service._id, status: { $ne: 'resolved' } });
  if (unresolved > 0) {
    throw new AppError(`Cannot delete: ${unresolved} unresolved incident(s) exist for this service`, 409);
  }

  // Remove resolved history that belongs to this service.
  const incidentIds = await Incident.find({ serviceId: service._id }).distinct('_id');
  await Promise.all([
    Timeline.deleteMany({ incidentId: { $in: incidentIds } }),
    Alert.deleteMany({ serviceId: service._id }),
    Incident.deleteMany({ serviceId: service._id }),
  ]);
  await service.deleteOne();

  res.json({ success: true, message: 'Service deleted' });
});

// POST /api/services/:id/ingest-key (admin) - creates or rotates the key. The plain key is returned ONCE.
const createIngestKey = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);

  const { key, hash } = generateIngestKey();
  service.ingestKeyHash = hash;
  service.ingestKeyCreatedAt = new Date();
  await service.save();

  res.status(201).json({
    success: true,
    message: 'Ingest key created. Copy it now - it will not be shown again.',
    data: { ingestKey: key, createdAt: service.ingestKeyCreatedAt },
  });
});

// DELETE /api/services/:id/ingest-key (admin) - revokes the key.
const revokeIngestKey = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found', 404);

  service.ingestKeyHash = undefined;
  service.ingestKeyCreatedAt = undefined;
  await service.save();
  res.json({ success: true, message: 'Ingest key revoked' });
});

module.exports = { listServices, getService, createService, updateService, deleteService, createIngestKey, revokeIngestKey };

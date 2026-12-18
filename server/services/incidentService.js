const Incident = require('../models/Incident');
const Service = require('../models/Service');
const User = require('../models/User');
const Timeline = require('../models/Timeline');
const Alert = require('../models/Alert');
const AppError = require('../utils/AppError');
const { ROLES, DEVELOPER_ALLOWED_STATUSES } = require('../config/constants');
const { addTimelineEntries } = require('./timelineService');
const { recalculateServiceStatus } = require('./healthService');

const populateIncident = (query) =>
  query
    .populate('serviceId', 'name environment status')
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name email');

const getActiveUserOrFail = async (userId) => {
  const user = await User.findById(userId);
  if (!user || !user.isActive) throw new AppError('Assigned user must exist and be active', 400);
  return user;
};

// ---- CREATE ----
const createIncident = async (data, user) => {
  const isAdmin = user.role === ROLES.ADMIN;
  const { title, description, serviceId, severity, status, assignedTo } = data;

  if (!(await Service.exists({ _id: serviceId }))) throw new AppError('Service not found', 404);
  if (status === 'resolved') throw new AppError('A new incident cannot be created as resolved', 400);

  let assignee = null;
  if (assignedTo) {
    if (!isAdmin) throw new AppError('Only an admin can assign incidents', 403);
    assignee = await getActiveUserOrFail(assignedTo);
  }

  const incident = await Incident.create({
    title,
    description,
    serviceId,
    severity,
    status: status || 'open',
    assignedTo: assignee ? assignee._id : null,
    createdBy: user._id,
  });

  const entries = [
    {
      incidentId: incident._id,
      action: 'incident_created',
      details: `Incident created with severity "${severity}"`,
      performedBy: user._id,
      source: 'user',
    },
  ];
  if (assignee) {
    entries.push({
      incidentId: incident._id,
      action: 'developer_assigned',
      details: `Assigned to ${assignee.name}`,
      performedBy: user._id,
      source: 'user',
    });
  }
  await addTimelineEntries(entries);
  await recalculateServiceStatus(serviceId);

  return populateIncident(Incident.findById(incident._id));
};

// ---- UPDATE ----
// Admin: may change everything. Developer: only incidents assigned to them, and only
// title/description and status (investigating/resolved). Every change writes a timeline entry.
const updateIncident = async (id, changes, user) => {
  const incident = await Incident.findById(id);
  if (!incident) throw new AppError('Incident not found', 404);

  const isAdmin = user.role === ROLES.ADMIN;
  const isAssignee = incident.assignedTo && incident.assignedTo.equals(user._id);
  if (!isAdmin && !isAssignee) {
    throw new AppError('Only the assigned developer or an admin can update this incident', 403);
  }

  const { title, description, severity, status, assignedTo } = changes;

  if (!isAdmin) {
    if (severity !== undefined) throw new AppError('Only an admin can change severity', 403);
    if (assignedTo !== undefined) throw new AppError('Only an admin can assign incidents', 403);
    if (status !== undefined && status !== incident.status) {
      if (incident.status === 'resolved') throw new AppError('Only an admin can reopen a resolved incident', 403);
      if (!DEVELOPER_ALLOWED_STATUSES.includes(status)) {
        throw new AppError(`Developers can only set status to: ${DEVELOPER_ALLOWED_STATUSES.join(', ')}`, 403);
      }
    }
  }

  const base = { incidentId: incident._id, performedBy: user._id, source: 'user' };
  const entries = [];
  let healthChanged = false;

  // title / description
  const changedFields = [];
  if (title !== undefined && title !== incident.title) {
    incident.title = title;
    changedFields.push('title');
  }
  if (description !== undefined && description !== incident.description) {
    incident.description = description;
    changedFields.push('description');
  }
  if (changedFields.length) {
    entries.push({ ...base, action: 'details_updated', details: `Updated ${changedFields.join(' and ')}` });
  }

  // severity
  if (severity !== undefined && severity !== incident.severity) {
    entries.push({
      ...base,
      action: 'severity_updated',
      details: `Severity changed from ${incident.severity} to ${severity}`,
    });
    incident.severity = severity;
    healthChanged = true;
  }

  // status
  if (status !== undefined && status !== incident.status) {
    const previous = incident.status;
    if (status === 'resolved') {
      incident.resolvedAt = new Date();
      entries.push({ ...base, action: 'incident_resolved', details: `Incident resolved (was ${previous})` });
    } else if (previous === 'resolved') {
      incident.resolvedAt = null;
      entries.push({ ...base, action: 'incident_reopened', details: `Incident reopened as ${status}` });
    } else {
      entries.push({ ...base, action: 'status_changed', details: `Status changed from ${previous} to ${status}` });
    }
    incident.status = status;
    healthChanged = true;
  }

  // assignment (null = unassign)
  if (assignedTo !== undefined) {
    const currentId = incident.assignedTo ? incident.assignedTo.toString() : null;
    const nextId = assignedTo ? String(assignedTo) : null;
    if (currentId !== nextId) {
      let details = 'Unassigned';
      if (nextId) {
        const assignee = await getActiveUserOrFail(nextId);
        details = `Assigned to ${assignee.name}`;
      }
      incident.assignedTo = nextId;
      entries.push({ ...base, action: 'developer_assigned', details });
    }
  }

  await incident.save();
  await addTimelineEntries(entries);
  if (healthChanged) await recalculateServiceStatus(incident.serviceId);

  return populateIncident(Incident.findById(incident._id));
};

// ---- DELETE (admin only; route enforces) ----
const deleteIncident = async (id) => {
  const incident = await Incident.findById(id);
  if (!incident) throw new AppError('Incident not found', 404);

  await Promise.all([
    Timeline.deleteMany({ incidentId: incident._id }),
    Alert.deleteMany({ incidentId: incident._id }),
  ]);
  await incident.deleteOne();
  await recalculateServiceStatus(incident.serviceId);
};

module.exports = { createIncident, updateIncident, deleteIncident, populateIncident };

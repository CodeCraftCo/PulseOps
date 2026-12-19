const { body, query } = require('express-validator');
const { SEVERITIES, INCIDENT_STATUSES } = require('../config/constants');
const { idParam, paginationQuery } = require('./common');

const createIncidentRules = [
  body('title').isString().withMessage('Title is required').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
  body('description').optional().isString().trim().isLength({ max: 2000 }).withMessage('Description max 2000 characters'),
  body('serviceId').isMongoId().withMessage('serviceId must be a valid id'),
  body('severity').isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  body('status').optional().isIn(INCIDENT_STATUSES).withMessage(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}`),
  body('assignedTo').optional({ nullable: true }).isMongoId().withMessage('assignedTo must be a valid user id'),
];

const updateIncidentRules = [
  idParam,
  body('title').optional().isString().trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
  body('description').optional().isString().trim().isLength({ max: 2000 }).withMessage('Description max 2000 characters'),
  body('severity').optional().isIn(SEVERITIES).withMessage(`Severity must be one of: ${SEVERITIES.join(', ')}`),
  body('status').optional().isIn(INCIDENT_STATUSES).withMessage(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}`),
  body('assignedTo').optional({ nullable: true }).isMongoId().withMessage('assignedTo must be a valid user id'),
];

const listIncidentRules = [
  ...paginationQuery,
  query('status').optional().isIn(INCIDENT_STATUSES).withMessage('Invalid status'),
  query('severity').optional().isIn(SEVERITIES).withMessage('Invalid severity'),
  query('serviceId').optional().isMongoId().withMessage('Invalid serviceId'),
  query('assignedTo').optional().custom((v) => v === 'me' || /^[a-f\d]{24}$/i.test(v)).withMessage('assignedTo must be "me" or a user id'),
  query('sort').optional().isIn(['createdAt', '-createdAt', 'lastOccurrence', '-lastOccurrence']).withMessage('Invalid sort'),
];

const addNoteRules = [
  idParam,
  body('note').isString().withMessage('Note is required').trim().isLength({ min: 1, max: 2000 }).withMessage('Note must be 1-2000 characters'),
];

module.exports = { addNoteRules, createIncidentRules, updateIncidentRules, listIncidentRules, idRule: [idParam] };

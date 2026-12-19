const { body, query } = require('express-validator');
const { SEVERITIES } = require('../config/constants');
const { idParam, paginationQuery } = require('./common');

const ingestRules = [
  body('message').isString().withMessage('message is required').trim().isLength({ min: 3, max: 1000 }).withMessage('message must be 3-1000 characters'),
  body('severity').optional().isIn(SEVERITIES).withMessage(`severity must be one of: ${SEVERITIES.join(', ')}`),
  body('source').optional().isString().trim().isLength({ min: 1, max: 80 }).withMessage('source must be 1-80 characters'),
  body('serviceId').optional().isMongoId().withMessage('serviceId must be a valid id'),
];

const listAlertRules = [
  ...paginationQuery,
  query('severity').optional().isIn(SEVERITIES).withMessage('Invalid severity'),
  query('serviceId').optional().isMongoId().withMessage('Invalid serviceId'),
  query('incidentId').optional().isMongoId().withMessage('Invalid incidentId'),
];

module.exports = { ingestRules, listAlertRules, idRule: [idParam] };

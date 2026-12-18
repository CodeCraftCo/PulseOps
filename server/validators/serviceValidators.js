const { body, query } = require('express-validator');
const { ENVIRONMENTS, SERVICE_STATUSES } = require('../config/constants');
const { idParam, paginationQuery } = require('./common');

const createServiceRules = [
  body('name').isString().withMessage('Service name is required').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description max 500 characters'),
  body('environment').isIn(ENVIRONMENTS).withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}`),
  body('owner').isMongoId().withMessage('Owner must be a valid user id'),
];

const updateServiceRules = [
  idParam,
  body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description max 500 characters'),
  body('environment').optional().isIn(ENVIRONMENTS).withMessage(`Environment must be one of: ${ENVIRONMENTS.join(', ')}`),
  body('owner').optional().isMongoId().withMessage('Owner must be a valid user id'),
];

const listServiceRules = [
  ...paginationQuery,
  query('environment').optional().isIn(ENVIRONMENTS).withMessage('Invalid environment'),
  query('status').optional().isIn(SERVICE_STATUSES).withMessage('Invalid status'),
];

module.exports = { createServiceRules, updateServiceRules, listServiceRules, idRule: [idParam] };

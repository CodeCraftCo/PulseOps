const { body, query } = require('express-validator');
const { ROLES } = require('../config/constants');
const { idParam, paginationQuery } = require('./common');

const listUsersRules = [
  ...paginationQuery,
  query('role').optional().isIn(Object.values(ROLES)).withMessage('Invalid role'),
  query('isActive').optional().isIn(['true', 'false']).withMessage('isActive must be true or false'),
];

const updateUserRules = [
  idParam,
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('role').optional().isIn(Object.values(ROLES)).withMessage('Invalid role'),
  body('isActive').optional().isBoolean({ strict: true }).withMessage('isActive must be true or false'),
  body('currentPassword').optional().isString().withMessage('currentPassword must be text'),
  body('password')
    .optional()
    .isString().withMessage('Password must be text')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number'),
];

module.exports = { listUsersRules, updateUserRules, idRule: [idParam] };

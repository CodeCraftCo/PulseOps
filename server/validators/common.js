const { param, query } = require('express-validator');

const idParam = param('id').isMongoId().withMessage('Invalid id');

const paginationQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  query('search').optional().isString().trim().isLength({ max: 100 }).withMessage('search is too long'),
];

module.exports = { idParam, paginationQuery };

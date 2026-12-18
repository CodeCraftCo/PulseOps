const express = require('express');
const { query } = require('express-validator');
const controller = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect);

router.get('/stats', controller.getStats);
router.get(
  '/recent-incidents',
  query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('limit must be between 1 and 20'),
  validate,
  controller.getRecent
);

module.exports = router;

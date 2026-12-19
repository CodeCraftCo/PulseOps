const express = require('express');
const rateLimit = require('express-rate-limit');
const { getPublicStatus } = require('../controllers/statusController');

const router = express.Router();

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});

router.get('/', publicLimiter, getPublicStatus);

module.exports = router;

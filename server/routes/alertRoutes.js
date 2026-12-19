const express = require('express');
const controller = require('../controllers/alertController');
const { protect } = require('../middleware/auth');
const apiKeyAuth = require('../middleware/apiKeyAuth');
const validate = require('../middleware/validate');
const { ingestLimiter } = require('../middleware/rateLimiter');
const { ingestRules, listAlertRules, idRule } = require('../validators/alertValidators');

const router = express.Router();

// Public to the internet but protected by a per-service API key + rate limit.
router.post('/ingest', ingestLimiter, apiKeyAuth, ingestRules, validate, controller.ingest);

// Everything below is for logged-in users.
router.get('/', protect, listAlertRules, validate, controller.listAlerts);
router.get('/:id', protect, idRule, validate, controller.getAlert);

module.exports = router;

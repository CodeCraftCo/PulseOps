const express = require('express');
const controller = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createServiceRules, updateServiceRules, listServiceRules, idRule } = require('../validators/serviceValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();
router.use(protect);

router.get('/', listServiceRules, validate, controller.listServices);
router.get('/:id', idRule, validate, controller.getService);
router.post('/', authorize(ROLES.ADMIN), createServiceRules, validate, controller.createService);
router.patch('/:id', authorize(ROLES.ADMIN), updateServiceRules, validate, controller.updateService);
router.delete('/:id', authorize(ROLES.ADMIN), idRule, validate, controller.deleteService);

module.exports = router;

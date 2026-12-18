const express = require('express');
const controller = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listUsersRules, updateUserRules, idRule } = require('../validators/userValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();
router.use(protect);

router.get('/', authorize(ROLES.ADMIN), listUsersRules, validate, controller.listUsers);
router.get('/:id', idRule, validate, controller.getUser);
router.patch('/:id', updateUserRules, validate, controller.updateUser);
router.delete('/:id', authorize(ROLES.ADMIN), idRule, validate, controller.deactivateUser);

module.exports = router;

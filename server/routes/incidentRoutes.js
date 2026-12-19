const express = require('express');
const controller = require('../controllers/incidentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { addNoteRules, createIncidentRules, updateIncidentRules, listIncidentRules, idRule } = require('../validators/incidentValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();
router.use(protect);

router.get('/', listIncidentRules, validate, controller.listIncidents);
router.get('/:id', idRule, validate, controller.getIncident);
router.post('/', createIncidentRules, validate, controller.createIncident);
router.patch('/:id', updateIncidentRules, validate, controller.updateIncident); // admin or assignee (checked in service)
router.get('/:id/timeline', idRule, validate, controller.getTimeline);
router.post('/:id/notes', addNoteRules, validate, controller.addNote);
router.delete('/:id', authorize(ROLES.ADMIN), idRule, validate, controller.deleteIncident);

module.exports = router;

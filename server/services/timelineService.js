const Timeline = require('../models/Timeline');

// entries: [{ incidentId, action, details, performedBy, source }]
const addTimelineEntries = (entries) => (entries.length ? Timeline.insertMany(entries) : []);

const addTimelineEntry = (entry) => Timeline.create(entry);

module.exports = { addTimelineEntries, addTimelineEntry };

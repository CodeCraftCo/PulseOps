const Incident = require('../models/Incident');
const Service = require('../models/Service');

// A service's health is derived from its unresolved incidents:
//   any critical        -> down
//   any high / medium   -> degraded
//   otherwise           -> operational
const recalculateServiceStatus = async (serviceId) => {
  const unresolved = await Incident.find({ serviceId, status: { $ne: 'resolved' } }).select('severity');

  let status = 'operational';
  if (unresolved.some((i) => i.severity === 'critical')) status = 'down';
  else if (unresolved.some((i) => i.severity === 'high' || i.severity === 'medium')) status = 'degraded';

  await Service.findByIdAndUpdate(serviceId, { status });
  return status;
};

module.exports = { recalculateServiceStatus };

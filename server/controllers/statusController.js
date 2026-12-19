const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/status - PUBLIC. Exposes only name, environment and health. No incident details, owners or ids.
const getPublicStatus = asyncHandler(async (req, res) => {
  const services = await Service.find().select('name environment status').sort({ name: 1 }).limit(200);

  const down = services.filter((s) => s.status === 'down').length;
  const degraded = services.filter((s) => s.status === 'degraded').length;
  const operational = services.length - down - degraded;

  let overall = 'operational';
  if (down > 0) overall = 'major_outage';
  else if (degraded > 0) overall = 'degraded';

  res.set('Cache-Control', 'public, max-age=15');
  res.json({
    success: true,
    data: {
      overall,
      availability: services.length ? Math.round((operational / services.length) * 1000) / 10 : null,
      services: services.map((s) => ({ name: s.name, environment: s.environment, status: s.status })),
      updatedAt: new Date().toISOString(),
    },
  });
});

module.exports = { getPublicStatus };

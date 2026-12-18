const asyncHandler = require('../utils/asyncHandler');
const analytics = require('../services/analyticsService');

// GET /api/dashboard/stats
const getStats = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await analytics.getDashboardStats() });
});

// GET /api/dashboard/recent-incidents?limit=5
const getRecent = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
  res.json({ success: true, data: await analytics.getRecentIncidents(limit) });
});

module.exports = { getStats, getRecent };

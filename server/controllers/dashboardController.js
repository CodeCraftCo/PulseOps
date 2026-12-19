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

// GET /api/dashboard/analytics?days=14 (admin)
const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 14, 7), 90);
  res.json({ success: true, data: await analytics.getAnalytics(days) });
});

module.exports = { getStats, getRecent, getAnalytics };

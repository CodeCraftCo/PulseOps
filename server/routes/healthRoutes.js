const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

// GET /api/health - quick check that the API (and database) are up.
router.get('/', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    status: 'ok',
    database: states[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

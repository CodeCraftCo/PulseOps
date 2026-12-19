const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { hashKey } = require('../utils/ingestKey');

// Authenticates an external application by its per-service key (x-api-key header).
// The key identifies which service the alert belongs to. Sets req.service.
module.exports = asyncHandler(async (req, res, next) => {
  const key = req.get('x-api-key');
  if (!key) throw new AppError('API key required. Send it in the x-api-key header.', 401);

  const service = await Service.findOne({ ingestKeyHash: hashKey(key) });
  if (!service) throw new AppError('Invalid API key', 401);

  req.service = service;
  next();
});

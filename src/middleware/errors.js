const log = require('../utils/log');
exports.asyncHandler = f => (req, res, next) => f(req, res, next).catch(next);
exports.notFound = (req, res) => res.status(404).json({ error: 'not found' });
exports.errorHandler = (e, req, res, next) => { log('Error:', e.message); res.status(500).json({ error: 'server error' }); };

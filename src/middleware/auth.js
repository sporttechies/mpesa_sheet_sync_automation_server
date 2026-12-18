const User = require('../models/user.model');
const { verifySession } = require('../services/token.service');
module.exports = async (req, res, next) => {
  try {
    const p = verifySession((req.get('authorization') || '').replace('Bearer ', ''));
    const user = await User.findById(p.uid);
    if (!user || user.device_id !== p.did) return res.status(401).json({ error: 'signed in on another device' });
    req.user = user; next();
  } catch { res.status(401).json({ error: 'sign in again' }); }
};

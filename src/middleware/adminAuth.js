const AdminUser = require('../models/adminUser.model');
const { verifyAdminToken } = require('../services/token.service');
// Also checks the admin still exists, so deleting an admin row revokes access.
module.exports = async (req, res, next) => {
  try {
    const p = verifyAdminToken((req.get('authorization') || '').replace('Bearer ', ''));
    if (!(await AdminUser.findById(p.aid))) throw new Error('gone');
    next();
  } catch { res.status(401).json({ error: 'admin sign in required' }); }
};

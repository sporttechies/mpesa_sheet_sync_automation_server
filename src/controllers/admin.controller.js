const bcrypt = require('bcryptjs');
const Admin = require('../models/admin.model');
const AdminUser = require('../models/adminUser.model');
const User = require('../models/user.model');
const Transaction = require('../models/transaction.model');
const google = require('../services/google.service');
const { signAdmin } = require('../services/token.service');
const log = require('../utils/log');

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10); // keeps timing similar when the email is unknown
const ok = res => res.json({ ok: true });

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  const admin = await AdminUser.findByEmail(String(email));
  const valid = await bcrypt.compare(String(password), admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !valid) return res.status(401).json({ error: 'Wrong email or password' });
  log('Admin signed in:', admin.email);
  res.json({ token: signAdmin(admin.id) });
};
exports.stats = async (req, res) => res.json(await Admin.stats());
exports.users = async (req, res) => res.json(await Admin.users(String(req.query.search || '')));
exports.transactions = async (req, res) => res.json(await Admin.transactions(req.query.status ? String(req.query.status) : null));
exports.unparsed = async (req, res) => res.json(await Admin.unparsed());
exports.signOutUser = async (req, res) => { await Admin.signOutUser(req.params.id); log('Admin signed out user', req.params.id); ok(res); };
exports.disconnectGoogle = async (req, res) => { await Admin.disconnectGoogle(req.params.id); log('Admin disconnected Google for', req.params.id); ok(res); };
exports.deleteUser = async (req, res) => { await Admin.deleteUser(req.params.id); log('Admin deleted user', req.params.id); ok(res); };
exports.deleteUnparsed = async (req, res) => { await Admin.deleteUnparsed(req.params.id); ok(res); };

exports.retry = async (req, res) => {
  const t = await Admin.transaction(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  if (t.status === 'synced') return res.status(409).json({ error: 'already synced' });
  const user = await User.findById(t.user_id);
  if (!user?.google_token_enc) return res.status(409).json({ error: 'User has not connected Google' });
  try {
    await google.appendRow(user, [t.code, t.tx_date, t.tx_time, t.amount, t.name, t.phone]);
    await Transaction.setStatus(user.id, t.code, 'synced');
    res.json({ status: 'synced' });
  } catch (e) {
    await Transaction.setStatus(user.id, t.code, 'failed');
    log('Retry failed:', e.message);
    res.status(502).json({ error: 'Could not write to the sheet' });
  }
};

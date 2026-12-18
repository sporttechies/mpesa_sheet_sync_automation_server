const Transaction = require('../models/transaction.model');
const { parse } = require('../services/parser.service');
const google = require('../services/google.service');
const log = require('../utils/log');

exports.create = async (req, res) => {
  const user = req.user, sms = req.body?.sms;
  if (typeof sms !== 'string') return res.status(400).json({ error: 'sms required' });
  const t = parse(sms);
  if (!t) { await Transaction.saveUnparsed(user.id, sms); return res.json({ status: 'unparsed' }); }
  if (!user.google_token_enc) return res.status(409).json({ error: 'Google not connected' }); // app keeps retrying
  const { status, fresh } = await Transaction.upsert(user.id, t);
  if (!fresh && status === 'synced') return res.json({ status: 'duplicate' });
  if (!fresh && status === 'pending') return res.status(409).json({ error: 'in progress' });
  try {
    await google.appendRow(user, [t.code, t.date, t.time, t.amount, t.name, t.phone]);
    await Transaction.setStatus(user.id, t.code, 'synced');
    log('synced', t.code);
    res.json({ status: 'recorded' });
  } catch (e) {
    await Transaction.setStatus(user.id, t.code, 'failed');
    log('Sheets error:', e.message);
    res.status(502).json({ error: 'could not write to sheet' });
  }
};

exports.list = async (req, res) => res.json(await Transaction.listForUser(req.user.id));

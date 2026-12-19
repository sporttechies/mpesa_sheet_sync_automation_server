const env = require('../config/env');
const User = require('../models/user.model');
const Transaction = require('../models/transaction.model');
const exporter = require('../services/export.service');
const { signExport, verifyExport } = require('../services/token.service');

const TYPES = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const day = d => (/^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d) : null);

// The app asks for a link (optionally with a date range), then opens it in the phone's browser to download.
exports.link = (req, res) => {
  const f = String(req.query.format), from = day(req.query.from), to = day(req.query.to);
  if (!TYPES[f]) return res.status(400).json({ error: 'format must be pdf or xlsx' });
  if ((req.query.from || req.query.to) && (!from || !to || from > to)) return res.status(400).json({ error: 'invalid date range' });
  res.json({ url: `${env.publicUrl}/exports/download?t=${signExport(req.user.id, f, from, to)}` });
};

exports.download = async (req, res) => {
  let p;
  try { p = verifyExport(String(req.query.t)); }
  catch { return res.status(401).send('This download link has expired. Request a new one from the app.'); }
  const user = await User.findById(p.uid);
  if (!user) return res.status(404).send('Not found');
  const rows = await Transaction.listAll(user.id, p.from, p.to);
  const range = p.from ? `${p.from} to ${p.to}` : 'All time';
  res.setHeader('Content-Disposition', `attachment; filename="transactions-${p.from ? `${p.from}_to_${p.to}` : 'all'}.${p.f}"`);
  res.type(TYPES[p.f]);
  if (p.f === 'pdf') exporter.pdf(rows, `${env.appName} transactions - ${user.email}`, res, range);
  else await exporter.xlsx(rows, res);
};

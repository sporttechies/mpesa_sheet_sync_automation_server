const env = require('../config/env');
const User = require('../models/user.model');
const Transaction = require('../models/transaction.model');
const exporter = require('../services/export.service');
const { signExport, verifyExport } = require('../services/token.service');

const TYPES = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

// The app asks for a link, then opens it in the phone's browser, which downloads the file.
exports.link = (req, res) => {
  const f = String(req.query.format);
  if (!TYPES[f]) return res.status(400).json({ error: 'format must be pdf or xlsx' });
  res.json({ url: `${env.publicUrl}/exports/download?t=${signExport(req.user.id, f)}` });
};

exports.download = async (req, res) => {
  let p;
  try { p = verifyExport(String(req.query.t)); }
  catch { return res.status(401).send('This download link has expired. Request a new one from the app.'); }
  const user = await User.findById(p.uid);
  if (!user) return res.status(404).send('Not found');
  const rows = await Transaction.listAll(user.id);
  res.setHeader('Content-Disposition', `attachment; filename="transactions-${new Date().toISOString().slice(0, 10)}.${p.f}"`);
  res.type(TYPES[p.f]);
  if (p.f === 'pdf') exporter.pdf(rows, `${env.appName} transactions - ${user.email}`, res);
  else await exporter.xlsx(rows, res);
};

require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const { google } = require('googleapis');
const { parse } = require('./parser');

const { SHEET_ID, API_KEY, PORT = 3000 } = process.env;
const log = (...a) => console.log(new Date().toISOString(), ...a);

const missing = ['SHEET_ID', 'API_KEY', 'GOOGLE_APPLICATION_CREDENTIALS'].filter(k => !process.env[k]);
if (missing.length) {
  console.error(`Missing settings: ${missing.join(', ')}. Add them to .env`);
  process.exit(1);
}

const auth = new google.auth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
const sheets = google.sheets({ version: 'v4', auth });
const append = (tab, row) => sheets.spreadsheets.values.append({
  spreadsheetId: SHEET_ID, range: `${tab}!A1`, valueInputOption: 'RAW', requestBody: { values: [row] } });

let queue = Promise.resolve(); // one write at a time, so duplicates cannot race
async function record(sms) {
  const t = parse(sms);
  if (!t) {
    await append('Unparsed', [new Date().toISOString(), sms]);
    return { status: 'unparsed' };
  }
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: 'Transactions!A:A' });
  if ((res.data.values || []).some(r => r[0] === t.code)) return { status: 'duplicate', code: t.code };
  await append('Transactions', [t.code, t.date, t.time, t.amount, t.name, t.phone]);
  return { status: 'recorded', code: t.code };
}

const hash = s => crypto.createHash('sha256').update(s).digest();
const authorised = key => crypto.timingSafeEqual(hash(key), hash(API_KEY));

const app = express();
app.get('/', (req, res) => res.json({ status: 'ok' }));
app.post('/transactions', express.json({ limit: '5kb' }), async (req, res) => {
  if (!authorised(req.get('x-api-key') || '')) {
    log('Rejected: wrong API key');
    return res.status(401).json({ error: 'wrong API key' });
  }
  if (typeof req.body?.sms !== 'string') return res.status(400).json({ error: 'sms is required' });
  const job = queue.then(() => record(req.body.sms));
  queue = job.catch(() => {});
  try {
    const result = await job;
    log(result.status, result.code || '');
    res.json(result);
  } catch (e) {
    log('Sheets error:', e.message);
    res.status(502).json({ error: 'could not write to the sheet' });
  }
});

const server = app.listen(PORT, () => log(`Server running on port ${PORT}`));
server.on('error', e => { console.error('Could not start:', e.message); process.exit(1); });

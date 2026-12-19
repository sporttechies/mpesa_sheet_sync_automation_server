const { google } = require('googleapis');
const env = require('../config/env');
const { unseal } = require('./crypto.service');
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const client = () => new google.auth.OAuth2(env.google.clientId, env.google.clientSecret, env.google.redirectUri);

exports.authUrl = state => client().generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: [SCOPE], state });

// Exchanges the Google code, then creates the user's spreadsheet with a header row.
exports.connectAccount = async code => {
  const c = client(); const { tokens } = await c.getToken(code);
  if (!tokens.refresh_token) return null;
  c.setCredentials(tokens);
  const sheets = google.sheets({ version: 'v4', auth: c });
  const created = await sheets.spreadsheets.create({ requestBody: {
    properties: { title: `${env.appName} Transactions` }, sheets: [{ properties: { title: 'Transactions' } }] } });
  const sheetId = created.data.spreadsheetId;
  await sheets.spreadsheets.values.append({ spreadsheetId: sheetId, range: 'Transactions!A1', valueInputOption: 'RAW',
    requestBody: { values: [['Code', 'Date', 'Time', 'Amount', 'Name', 'Phone']] } });
  return { refreshToken: tokens.refresh_token, sheetId };
};

exports.appendRow = (user, row) => {
  const c = client(); c.setCredentials({ refresh_token: unseal(user.google_token_enc) });
  return google.sheets({ version: 'v4', auth: c }).spreadsheets.values.append({ spreadsheetId: user.sheet_id,
    range: 'Transactions!A1', valueInputOption: 'RAW', requestBody: { values: [row] } });
};

exports.verifyIdToken = idToken => client().verifyIdToken({ idToken, audience: env.google.clientId });

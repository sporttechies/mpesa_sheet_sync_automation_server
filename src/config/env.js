require('dotenv').config();
const E = process.env;
const missing = ['DATABASE_URL', 'JWT_SECRET', 'ENCRYPTION_KEY', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'PUBLIC_URL'].filter(k => !E[k]);
if (missing.length) { console.error('Missing settings:', missing.join(', ')); process.exit(1); }
const encryptionKey = Buffer.from(E.ENCRYPTION_KEY, 'hex');
if (encryptionKey.length !== 32) { console.error('ENCRYPTION_KEY must be 64 hex characters'); process.exit(1); }
module.exports = {
  port: E.PORT || 3000, databaseUrl: E.DATABASE_URL, jwtSecret: E.JWT_SECRET, encryptionKey,
  resend: { apiKey: E.RESEND_API_KEY, from: E.MAIL_FROM || 'SheetSync <sysc@sporttechies.com>' },
  publicUrl: E.PUBLIC_URL,
  appName: E.APP_NAME || 'M-Pesa',
  google: { clientId: E.GOOGLE_CLIENT_ID, clientSecret: E.GOOGLE_CLIENT_SECRET, redirectUri: `${E.PUBLIC_URL}/google/callback` },
};

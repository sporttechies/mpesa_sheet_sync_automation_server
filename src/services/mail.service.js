const { resend, appName } = require('../config/env');
const log = require('../utils/log');

if (!resend.apiKey) log('RESEND_API_KEY not set: verification codes will be printed here instead of emailed');

exports.sendCode = async (to, code) => {
  if (!resend.apiKey) return log(`[mail disabled] verification code for ${to}: ${code}`);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resend.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: resend.from, to: [to], subject: `${code} is your ${appName} verification code`,
      text: `Your ${appName} verification code is ${code}.\nIt expires in 15 minutes. If you did not sign up, ignore this email.`,
      html: `<div style="font-family:sans-serif;max-width:420px"><h2>${appName}</h2><p>Your verification code is</p>
        <p style="font-size:32px;font-weight:700;letter-spacing:8px">${code}</p>
        <p style="color:#666">It expires in 15 minutes. If you did not sign up, ignore this email.</p></div>`,
    }),
  });
  if (!r.ok) throw new Error(`Resend error ${r.status}: ${await r.text()}`);
};

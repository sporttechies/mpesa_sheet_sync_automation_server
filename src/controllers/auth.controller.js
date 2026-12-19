const crypto = require('crypto'), bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/user.model');
const mail = require('../services/mail.service');
const googleService = require('../services/google.service');
const { signSession } = require('../services/token.service');

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);
const COOLDOWN_MS = 60 * 1000, CODE_TTL_MS = 15 * 60 * 1000, MAX_ATTEMPTS = 5;
const hashCode = c => crypto.createHmac('sha256', env.jwtSecret).update(String(c)).digest('hex');
const startSession = async user => ({ token: signSession(await User.setDevice(user.id, crypto.randomUUID())) });

// Sends a fresh 6-digit code, unless one was sent less than a minute ago.
async function sendCode(user) {
  if (user.verify_sent_at && Date.now() - new Date(user.verify_sent_at) < COOLDOWN_MS) return;
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await mail.sendCode(user.email, code);
  await User.setVerification(user.id, hashCode(code), new Date(Date.now() + CODE_TTL_MS));
}

exports.register = async (req, res) => {
  const { email, password } = req.body || {};
  if (!/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 8)
    return res.status(400).json({ error: 'Valid email and 8+ character password required' });
  const hash = await bcrypt.hash(password, 10);
  let user = await User.findByEmail(email);
  if (user?.email_verified) return res.status(409).json({ error: 'Email already registered' });
  // An unverified account may belong to someone who never owned the email: the newest password wins.
  if (user) await User.setPassword(user.id, hash);
  else user = (await User.create(email, hash, crypto.randomUUID(), false)) || (await User.findByEmail(email));
  await sendCode(user);
  res.json({ verify: true, email: user.email });
};

exports.verify = async (req, res) => {
  const { email, code } = req.body || {};
  const user = await User.findByEmail(String(email));
  const bad = msg => res.status(400).json({ error: msg || 'Invalid or expired code' });
  if (!user || user.email_verified || !user.verify_code_hash || new Date(user.verify_expires) < new Date()) return bad();
  if (user.verify_attempts >= MAX_ATTEMPTS) return bad('Too many attempts. Request a new code.');
  const given = Buffer.from(hashCode(code)), real = Buffer.from(user.verify_code_hash);
  if (given.length !== real.length || !crypto.timingSafeEqual(given, real)) { await User.addAttempt(user.id); return bad(); }
  await User.markVerified(user.id);
  res.json(await startSession(user));
};

exports.resend = async (req, res) => {
  const user = await User.findByEmail(String(req.body?.email));
  if (user && !user.email_verified) await sendCode(user);
  res.json({ ok: true }); // same answer for every email, so this cannot be used to find accounts
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findByEmail(String(email));
  const valid = await bcrypt.compare(String(password), user?.password_hash || DUMMY_HASH);
  if (!user || !user.password_hash || !valid) return res.status(401).json({ error: 'Wrong email or password' });
  if (!user.email_verified) {
    await sendCode(user);
    return res.status(403).json({ error: 'Verify your email to continue', needsVerification: true, email: user.email });
  }
  res.json(await startSession(user));
};

// Phone sign-in with Google: the app sends a Google ID token, which is verified here.
exports.google = async (req, res) => {
  const idToken = req.body?.idToken;
  if (typeof idToken !== 'string') return res.status(400).json({ error: 'idToken required' });
  let p;
  try { p = (await googleService.verifyIdToken(idToken)).getPayload(); }
  catch { return res.status(401).json({ error: 'Google sign-in failed' }); }
  if (!p?.email || !p.email_verified) return res.status(401).json({ error: 'Google email is not verified' });
  let user = await User.findByEmail(p.email);
  if (!user) user = (await User.create(p.email, null, crypto.randomUUID(), true)) || (await User.findByEmail(p.email));
  else if (!user.email_verified) await User.verifyViaGoogle(user.id);
  res.json(await startSession(user));
};

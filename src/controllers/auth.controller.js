const crypto = require('crypto'), bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const { signSession } = require('../services/token.service');
const googleService = require('../services/google.service');
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

exports.register = async (req, res) => {
  const { email, password } = req.body || {};
  if (!/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 8)
    return res.status(400).json({ error: 'Valid email and 8+ character password required' });
  const user = await User.create(email, await bcrypt.hash(password, 10), crypto.randomUUID());
  if (!user) return res.status(409).json({ error: 'Email already registered' });
  res.json({ token: signSession(user) });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findByEmail(String(email));
  const valid = await bcrypt.compare(String(password), user?.password_hash || DUMMY_HASH);
  if (!user || !user.password_hash || !valid)
    return res.status(401).json({ error: 'Wrong email or password' });
  // signing in makes this phone the one active device
  res.json({ token: signSession(await User.setDevice(user.id, crypto.randomUUID())) });
};

// Phone sign-in with Google: the app sends a Google ID token, which is verified here.
exports.google = async (req, res) => {
  const idToken = req.body?.idToken;
  if (typeof idToken !== 'string') return res.status(400).json({ error: 'idToken required' });
  let p;
  try { p = (await googleService.verifyIdToken(idToken)).getPayload(); }
  catch { return res.status(401).json({ error: 'Google sign-in failed' }); }
  if (!p?.email || !p.email_verified) return res.status(401).json({ error: 'Google email is not verified' });
  const user = (await User.findByEmail(p.email)) || (await User.create(p.email, null, crypto.randomUUID())) || (await User.findByEmail(p.email));
  res.json({ token: signSession(await User.setDevice(user.id, crypto.randomUUID())) });
};

const crypto = require('crypto'), bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const { signSession } = require('../services/token.service');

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
  if (!user || !(await bcrypt.compare(String(password), user.password_hash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  // signing in makes this phone the one active device
  res.json({ token: signSession(await User.setDevice(user.id, crypto.randomUUID())) });
};

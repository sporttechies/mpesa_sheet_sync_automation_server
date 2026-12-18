const User = require('../models/user.model');
const google = require('../services/google.service');
const { signState, verifyState } = require('../services/token.service');
const { seal } = require('../services/crypto.service');
const view = require('../views/googleConnected');

exports.connect = (req, res) => res.json({ url: google.authUrl(signState(req.user.id)) });

exports.callback = async (req, res) => {
  const uid = verifyState(String(req.query.state));
  const result = await google.connectAccount(String(req.query.code));
  if (!result) return res.status(400).send(view.noRefresh);
  await User.saveGoogle(uid, seal(result.refreshToken), result.sheetId);
  res.send(view.success);
};

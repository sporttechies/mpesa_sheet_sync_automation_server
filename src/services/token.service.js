const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
exports.signSession = u => jwt.sign({ uid: u.id, did: u.device_id }, jwtSecret, { expiresIn: '365d' });
exports.verifySession = t => jwt.verify(t, jwtSecret);
exports.signState = uid => jwt.sign({ uid }, jwtSecret, { expiresIn: '10m' });
exports.verifyState = s => jwt.verify(s, jwtSecret).uid;

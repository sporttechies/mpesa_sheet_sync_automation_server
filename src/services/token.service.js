const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
exports.signSession = u => jwt.sign({ uid: u.id, did: u.device_id }, jwtSecret, { expiresIn: '365d' });
exports.verifySession = t => jwt.verify(t, jwtSecret);
exports.signState = uid => jwt.sign({ uid }, jwtSecret, { expiresIn: '10m' });
exports.verifyState = s => jwt.verify(s, jwtSecret).uid;
exports.signAdmin = id => jwt.sign({ role: 'admin', aid: id }, jwtSecret, { expiresIn: '12h' });
exports.verifyAdminToken = t => { const p = jwt.verify(t, jwtSecret); if (p.role !== 'admin' || !p.aid) throw new Error('not admin'); return p; };
// Short-lived, single-purpose link for downloading an export in the phone's browser
exports.signExport = (uid, f, from, to) => jwt.sign({ uid, f, from, to, kind: 'export' }, jwtSecret, { expiresIn: '5m' });
exports.verifyExport = t => { const p = jwt.verify(t, jwtSecret); if (p.kind !== 'export') throw new Error('bad token'); return p; };

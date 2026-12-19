const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errors');
const auth = require('../middleware/auth');
const A = require('../controllers/auth.controller'), M = require('../controllers/me.controller');
const G = require('../controllers/google.controller'), T = require('../controllers/transaction.controller');

router.get('/', (req, res) => res.json({ status: 'ok' }));
router.post('/auth/register', h(A.register));
router.post('/auth/login', h(A.login));
router.get('/me', auth, M.show);
router.get('/google/connect', auth, G.connect);
router.get('/google/callback', h(G.callback));
router.post('/transactions', auth, h(T.create));
router.get('/transactions', auth, h(T.list));
router.use('/admin', require('./admin.routes'));
module.exports = router;

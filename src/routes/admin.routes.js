const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errors');
const adminAuth = require('../middleware/adminAuth');
const C = require('../controllers/admin.controller');

router.post('/login', C.login);
router.use(adminAuth); // everything below needs an admin token
router.get('/stats', h(C.stats));
router.get('/users', h(C.users));
router.post('/users/:id/sign-out', h(C.signOutUser));
router.post('/users/:id/disconnect-google', h(C.disconnectGoogle));
router.delete('/users/:id', h(C.deleteUser));
router.get('/transactions', h(C.transactions));
router.post('/transactions/:id/retry', h(C.retry));
router.get('/unparsed', h(C.unparsed));
router.delete('/unparsed/:id', h(C.deleteUnparsed));
module.exports = router;

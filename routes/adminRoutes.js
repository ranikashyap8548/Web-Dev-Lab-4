const express = require('express');
const { listUsers, stats } = require('../controllers/adminController');
const { verifyToken, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, authorize('admin')); // RBAC: admins only

router.get('/users', listUsers);
router.get('/stats', stats);

module.exports = router;

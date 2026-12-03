const express = require('express');
const ctrl = require('../controllers/noteController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken); // every notes route is protected

router.route('/').get(ctrl.getNotes).post(ctrl.createNote);
router.route('/:id').get(ctrl.getNote).put(ctrl.updateNote).delete(ctrl.deleteNote);

module.exports = router;

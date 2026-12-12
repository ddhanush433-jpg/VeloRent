const express = require('express');
const { getAllUsers, updateUserByAdmin } = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/', getAllUsers);
router.patch('/:id', updateUserByAdmin);

module.exports = router;

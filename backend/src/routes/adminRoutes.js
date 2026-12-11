const express = require('express');
const {
  getStats,
  getUsers,
  updateUser,
  deleteUser,
  getBookings,
  updateBookingStatus,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/bookings', getBookings);
router.patch('/bookings/:id', updateBookingStatus);

module.exports = router;

const express = require('express');
const {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  respondToBooking,
  completeBooking,
  cancelBooking,
  downloadInvoice,
  getAllBookings,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect, adminOnly, ownerOrAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').post(protect, createBooking).get(protect, adminOnly, getAllBookings);
router.get('/my', protect, getMyBookings);
router.get('/owner', protect, ownerOrAdmin, getOwnerBookings);
router.get('/:id/invoice', protect, downloadInvoice);
router.patch('/:id/respond', protect, ownerOrAdmin, respondToBooking);
router.patch('/:id/complete', protect, ownerOrAdmin, completeBooking);
router.patch('/:id/cancel', protect, cancelBooking);
router.patch('/:id/status', protect, adminOnly, updateBookingStatus);

module.exports = router;

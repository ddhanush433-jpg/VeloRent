const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const asyncHandler = require('../utils/asyncHandler');
const normalizeStatuses = require('../utils/bookingStatus');
const { parseDateOnly, rentalDays, todayUTC, toDateString } = require('../utils/dates');

const populateBooking = (query) =>
  query
    .populate('vehicle', 'name brand type images pricePerDay location')
    .populate('user', 'name email phone college usn');

/**
 * POST /api/bookings
 * Calculates the price on the server and rejects overlapping rentals.
 */
const createBooking = asyncHandler(async (req, res) => {
  const { vehicleId, pickupDate, returnDate, pickupLocation, dropLocation, notes } = req.body;

  if (!vehicleId || !mongoose.Types.ObjectId.isValid(vehicleId)) {
    res.status(400);
    throw new Error('Please select a valid vehicle.');
  }

  const pickup = parseDateOnly(pickupDate);
  const returnDay = parseDateOnly(returnDate);

  if (!pickup || !returnDay) {
    res.status(400);
    throw new Error('Please choose valid pickup and return dates.');
  }

  if (pickup < todayUTC()) {
    res.status(400);
    throw new Error('The pickup date cannot be in the past.');
  }

  if (rentalDays(pickup, returnDay) < 1) {
    res.status(400);
    throw new Error('The return date must be after the pickup date.');
  }

  if (!pickupLocation || !dropLocation) {
    res.status(400);
    throw new Error('Pickup and drop locations are required.');
  }

  if (notes && String(notes).length > 400) {
    res.status(400);
    throw new Error('Special requests cannot exceed 400 characters.');
  }

  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle) {
    res.status(404);
    throw new Error('Vehicle not found.');
  }

  if (!vehicle.available) {
    res.status(409);
    throw new Error('This vehicle is currently unavailable for booking.');
  }

  // Overlap check: [pickup, return) ranges must not intersect any live booking.
  const conflict = await Booking.findOne({
    vehicle: vehicle._id,
    status: { $in: ['confirmed', 'active'] },
    pickupDate: { $lt: returnDay },
    returnDate: { $gt: pickup },
  });

  if (conflict) {
    res.status(409);
    throw new Error(
      `This vehicle is already reserved from ${toDateString(conflict.pickupDate)} to ${toDateString(conflict.returnDate)}. Please choose different dates.`
    );
  }

  const totalDays = rentalDays(pickup, returnDay);

  const booking = await Booking.create({
    bookingRef: Booking.makeReference(),
    user: req.user._id,
    vehicle: vehicle._id,
    pickupDate: pickup,
    returnDate: returnDay,
    pickupLocation: String(pickupLocation).trim(),
    dropLocation: String(dropLocation).trim(),
    totalDays,
    pricePerDay: vehicle.pricePerDay,
    totalAmount: totalDays * vehicle.pricePerDay,
    status: 'confirmed',
    notes: notes ? String(notes).trim() : '',
  });

  const populated = await populateBooking(Booking.findById(booking._id));

  res.status(201).json({
    message: 'Booking confirmed. You will receive the pickup details by email.',
    booking: populated,
  });
});

/**
 * GET /api/bookings/my
 */
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await populateBooking(
    Booking.find({ user: req.user._id }).sort({ pickupDate: -1 })
  );

  await normalizeStatuses(bookings);

  res.json({ bookings });
});

/**
 * GET /api/bookings/:id
 */
const getBookingById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid booking ID.');
  }

  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found.');
  }

  const ownerId = booking.user?._id?.toString() || booking.user?.toString();
  if (ownerId !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You are not authorised to view this booking.');
  }

  await normalizeStatuses([booking]);
  res.json({ booking });
});

/**
 * PATCH /api/bookings/:id/cancel
 * Users may cancel confirmed bookings before pickup. Admins can also
 * cancel a rental that is already active.
 */
const cancelBooking = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid booking ID.');
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found.');
  }

  const ownerId = booking.user.toString();
  const isOwner = ownerId === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    res.status(403);
    throw new Error('You are not authorised to cancel this booking.');
  }

  await normalizeStatuses([booking]);

  if (booking.status === 'cancelled') {
    res.status(400);
    throw new Error('This booking has already been cancelled.');
  }
  if (booking.status === 'completed') {
    res.status(400);
    throw new Error('Completed bookings cannot be cancelled.');
  }
  if (booking.status === 'active' && !isAdmin) {
    res.status(400);
    throw new Error('This rental is already active. Please contact support to cancel it.');
  }

  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancelReason = req.body.reason ? String(req.body.reason).slice(0, 200) : 'Cancelled by user';
  await booking.save();

  res.json({ message: 'Booking cancelled successfully.', booking });
});

module.exports = { createBooking, getMyBookings, getBookingById, cancelBooking };

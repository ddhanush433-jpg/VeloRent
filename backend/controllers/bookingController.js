const fs = require('fs');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const { generateInvoiceNumber, generateInvoicePdf } = require('../utils/invoiceGenerator');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const toUtcDate = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const getTodayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const populateBookingQuery = (query) =>
  query
    .populate('vehicle', 'name brand modelYear category image pricePerDay location fuelType transmission registrationNumber')
    .populate('user', 'name email phone collegeName usn')
    .populate('owner', 'name email phone city licenseNumber');

// Helper to confirm booking & auto-generate PDF invoice
const confirmBookingAndGenerateInvoice = async (booking) => {
  booking.status = 'confirmed';
  booking.confirmedAt = booking.confirmedAt || new Date();
  booking.rejectionReason = '';
  if (!booking.invoiceNumber) {
    booking.invoiceNumber = generateInvoiceNumber(booking._id);
  }
  await booking.save();

  const populated = await populateBookingQuery(Booking.findById(booking._id));
  const pdfResult = await generateInvoicePdf(populated);

  booking.invoiceGenerated = true;
  booking.invoicePath = pdfResult.filePath;
  await booking.save();

  return populateBookingQuery(Booking.findById(booking._id));
};

// @desc    Create a new booking request (starts as 'pending' for Owner confirmation)
// @route   POST /api/bookings
// @access  Private (Customer / User)
const createBooking = async (req, res, next) => {
  try {
    const { vehicleId, pickupDate, returnDate, pickupLocation, notes } = req.body;

    if (!vehicleId || !pickupDate || !returnDate) {
      return res.status(400).json({ message: 'Vehicle, pickup date, and return date are required' });
    }

    const pickupD = toUtcDate(pickupDate);
    const returnD = toUtcDate(returnDate);
    const todayUtc = getTodayUtc();

    if (!pickupD || !returnD) {
      return res.status(400).json({ message: 'Invalid pickup or return date format' });
    }

    if (pickupD < todayUtc) {
      return res.status(400).json({ message: 'Pickup date cannot be in the past' });
    }

    if (returnD <= pickupD) {
      return res.status(400).json({ message: 'Return date must be at least 1 day after pickup date' });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ message: 'Selected vehicle was not found' });
    }

    if (vehicle.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'You cannot book your own listed vehicle',
      });
    }

    if (!vehicle.isAvailable) {
      return res.status(400).json({
        message: 'This vehicle is currently marked unavailable by its owner',
      });
    }

    const conflictingBooking = await Booking.findOne({
      vehicle: vehicle._id,
      status: { $in: ['pending', 'confirmed'] },
      pickupDate: { $lt: returnD },
      returnDate: { $gt: pickupD },
    });

    if (conflictingBooking) {
      return res.status(409).json({
        message:
          'This vehicle already has a pending or confirmed reservation during your selected dates.',
      });
    }

    const totalDays = Math.round((returnD - pickupD) / MS_PER_DAY);
    const totalPrice = totalDays * vehicle.pricePerDay;

    const booking = await Booking.create({
      user: req.user._id,
      vehicle: vehicle._id,
      owner: vehicle.owner,
      pickupDate: pickupD,
      returnDate: returnD,
      totalDays,
      pricePerDay: vehicle.pricePerDay,
      totalPrice,
      pickupLocation: (pickupLocation && pickupLocation.trim()) || vehicle.location,
      notes: notes ? notes.trim() : '',
      status: 'pending',
    });

    const populatedBooking = await populateBookingQuery(Booking.findById(booking._id));

    res.status(201).json({
      message: 'Booking request submitted! Waiting for owner confirmation.',
      booking: populatedBooking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current customer's bookings
// @route   GET /api/bookings/my
// @access  Private
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await populateBookingQuery(
      Booking.find({ user: req.user._id })
    ).sort({ createdAt: -1 });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

// @desc    Get booking requests for vehicles owned by logged-in Driver/Owner
// @route   GET /api/bookings/owner
// @access  Owner / Admin
const getOwnerBookings = async (req, res, next) => {
  try {
    const bookings = await populateBookingQuery(
      Booking.find({ owner: req.user._id })
    ).sort({ createdAt: -1 });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

// @desc    Owner accepts or rejects a pending booking (auto-generates PDF invoice on accept)
// @route   PATCH /api/bookings/:id/respond
// @access  Owner / Admin
const respondToBooking = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body;
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be "accept" or "reject"' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.owner.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Not authorized to respond to another owner\'s booking' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({
        message: `Only pending bookings can be accepted or rejected (current status: ${booking.status})`,
      });
    }

    if (action === 'accept') {
      const conflict = await Booking.findOne({
        _id: { $ne: booking._id },
        vehicle: booking.vehicle,
        status: 'confirmed',
        pickupDate: { $lt: booking.returnDate },
        returnDate: { $gt: booking.pickupDate },
      });

      if (conflict) {
        return res.status(409).json({
          message: 'Another confirmed booking overlaps these dates.',
        });
      }

      const confirmedBooking = await confirmBookingAndGenerateInvoice(booking);
      return res.json({
        message: `Booking confirmed! Invoice ${confirmedBooking.invoiceNumber} generated.`,
        booking: confirmedBooking,
      });
    }

    booking.status = 'rejected';
    booking.rejectionReason =
      (rejectionReason && rejectionReason.trim()) || 'Declined by vehicle owner';
    await booking.save();

    const updated = await populateBookingQuery(Booking.findById(booking._id));
    res.json({
      message: 'Booking request rejected.',
      booking: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark confirmed booking as completed
// @route   PATCH /api/bookings/:id/complete
// @access  Owner / Admin
const completeBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.owner.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ message: 'Only confirmed bookings can be marked completed' });
    }

    booking.status = 'completed';
    await booking.save();

    const updated = await populateBookingQuery(Booking.findById(booking._id));
    res.json({ message: 'Trip marked as completed', booking: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel user's booking
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isCustomer = booking.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });
    }

    if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${booking.status} booking` });
    }

    booking.status = 'cancelled';
    await booking.save();

    const updated = await populateBookingQuery(Booking.findById(booking._id));

    res.json({
      message: 'Booking cancelled successfully',
      booking: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download PDF invoice for a confirmed/completed booking
// @route   GET /api/bookings/:id/invoice
// @access  Private (Customer, Vehicle Owner, or Admin)
const downloadInvoice = async (req, res, next) => {
  try {
    const booking = await populateBookingQuery(Booking.findById(req.params.id));
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const userId = req.user._id.toString();
    const isCustomer = booking.user && booking.user._id.toString() === userId;
    const isOwner = booking.owner && booking.owner._id.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to download this invoice' });
    }

    if (!['confirmed', 'completed'].includes(booking.status)) {
      return res.status(400).json({
        message: 'Invoice is only available after the booking is confirmed by the owner',
      });
    }

    let filePath = booking.invoicePath;
    if (!filePath || !fs.existsSync(filePath)) {
      if (!booking.invoiceNumber) {
        booking.invoiceNumber = generateInvoiceNumber(booking._id);
      }
      booking.confirmedAt = booking.confirmedAt || new Date();
      const generated = await generateInvoicePdf(booking);
      booking.invoiceGenerated = true;
      booking.invoicePath = generated.filePath;
      await booking.save();
      filePath = generated.filePath;
    }

    const downloadName = `MetroDrive-Invoice-${booking.invoiceNumber}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    return res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings (Admin)
// @route   GET /api/bookings
// @access  Admin
const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await populateBookingQuery(Booking.find()).sort({ createdAt: -1 });
    res.json({ count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update booking status (Admin)
// @route   PATCH /api/bookings/:id/status
// @access  Admin
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'confirmed', 'rejected', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (status === 'confirmed') {
      const conflict = await Booking.findOne({
        _id: { $ne: booking._id },
        vehicle: booking.vehicle,
        status: { $in: ['confirmed'] },
        pickupDate: { $lt: booking.returnDate },
        returnDate: { $gt: booking.pickupDate },
      });

      if (conflict) {
        return res.status(409).json({
          message: 'Cannot confirm booking because another confirmed booking overlaps these dates',
        });
      }

      const confirmedBooking = await confirmBookingAndGenerateInvoice(booking);
      return res.json({
        message: `Booking confirmed & invoice ${confirmedBooking.invoiceNumber} generated`,
        booking: confirmedBooking,
      });
    }

    booking.status = status;
    await booking.save();

    const updated = await populateBookingQuery(Booking.findById(booking._id));
    res.json({
      message: `Booking marked as ${status}`,
      booking: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  respondToBooking,
  completeBooking,
  cancelBooking,
  downloadInvoice,
  getAllBookings,
  updateBookingStatus,
};

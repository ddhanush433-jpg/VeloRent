const mongoose = require('mongoose');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const asyncHandler = require('../utils/asyncHandler');
const normalizeStatuses = require('../utils/bookingStatus');
const { todayUTC, toDateString, DAY_MS } = require('../utils/dates');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/admin/stats
 * Dashboard KPIs, 7-day booking trend and top vehicles.
 */
const getStats = asyncHandler(async (req, res) => {
  const today = todayUTC();
  const weekStart = new Date(today.getTime() - 6 * DAY_MS);

  const [vehicleCount, userCount, totalBookings, revenueResult, activeRentals, recentBookings, weekBookings, topVehicles] =
    await Promise.all([
      Vehicle.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Booking.countDocuments(),
      Booking.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Booking.countDocuments({ status: 'active' }),
      Booking.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('user', 'name email')
        .populate('vehicle', 'name type images'),
      Booking.find({ createdAt: { $gte: weekStart } }).select('createdAt'),
      Booking.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: '$vehicle', bookings: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
        { $sort: { bookings: -1 } },
        { $limit: 4 },
        {
          $lookup: {
            from: 'vehicles',
            localField: '_id',
            foreignField: '_id',
            as: 'vehicle',
          },
        },
        { $unwind: '$vehicle' },
        {
          $project: {
            _id: 0,
            id: '$vehicle._id',
            name: '$vehicle.name',
            type: '$vehicle.type',
            images: '$vehicle.images',
            bookings: 1,
            revenue: 1,
          },
        },
      ]),
    ]);

  const trendMap = {};
  weekBookings.forEach((booking) => {
    const key = toDateString(booking.createdAt);
    trendMap[key] = (trendMap[key] || 0) + 1;
  });

  const weeklyBookings = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(weekStart.getTime() + index * DAY_MS);
    const key = toDateString(date);
    return {
      date: key,
      label: date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
      count: trendMap[key] || 0,
    };
  });

  const availableVehicles = await Vehicle.countDocuments({ available: true });

  res.json({
    stats: {
      vehicleCount,
      availableVehicles,
      userCount,
      totalBookings,
      activeRentals,
      revenue: revenueResult[0]?.total || 0,
    },
    weeklyBookings,
    recentBookings,
    topVehicles,
  });
});

/**
 * GET /api/admin/users
 */
const getUsers = asyncHandler(async (req, res) => {
  const { q = '', role = 'all' } = req.query;
  const filter = {};

  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { college: regex }, { usn: regex }];
  }
  if (['user', 'admin'].includes(role)) filter.role = role;

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  const withCounts = await Promise.all(
    users.map(async (user) => ({
      ...user.toSafeJSON(),
      bookingCount: await Booking.countDocuments({ user: user._id }),
    }))
  );

  res.json({ users: withCounts, total: withCounts.length });
});

/**
 * PATCH /api/admin/users/:id
 * Toggle activation or change the role. Admins cannot lock themselves out.
 */
const updateUser = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid user ID.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const isSelf = user._id.toString() === req.user._id.toString();

  if (req.body.isActive !== undefined) {
    if (isSelf && req.body.isActive === false) {
      res.status(400);
      throw new Error('You cannot deactivate your own admin account.');
    }
    user.isActive = Boolean(req.body.isActive);
  }

  if (req.body.role !== undefined) {
    if (!['user', 'admin'].includes(req.body.role)) {
      res.status(400);
      throw new Error('Role must be either user or admin.');
    }
    if (isSelf && req.body.role !== 'admin') {
      res.status(400);
      throw new Error('You cannot remove your own admin access.');
    }
    user.role = req.body.role;
  }

  await user.save();
  res.json({ message: 'User updated successfully.', user: user.toSafeJSON() });
});

/**
 * DELETE /api/admin/users/:id
 * Users with booking history are kept for records; deactivate them instead.
 */
const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid user ID.');
  }

  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot delete your own account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const bookingCount = await Booking.countDocuments({ user: user._id });
  if (bookingCount > 0) {
    res.status(400);
    throw new Error('This user has booking history. Deactivate the account instead of deleting it.');
  }

  await user.deleteOne();
  res.json({ message: 'User deleted successfully.' });
});

/**
 * GET /api/admin/bookings
 */
const getBookings = asyncHandler(async (req, res) => {
  const { status = 'all', q = '' } = req.query;

  const bookings = await Booking.find()
    .sort({ pickupDate: -1, createdAt: -1 })
    .limit(300)
    .populate('user', 'name email phone college usn')
    .populate('vehicle', 'name brand type images pricePerDay');

  await normalizeStatuses(bookings);

  let filtered = bookings;
  if (['confirmed', 'active', 'completed', 'cancelled'].includes(status)) {
    filtered = filtered.filter((booking) => booking.status === status);
  }

  if (q.trim()) {
    const term = q.trim().toLowerCase();
    filtered = filtered.filter((booking) =>
      [
        booking.bookingRef,
        booking.user?.name,
        booking.user?.email,
        booking.vehicle?.name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }

  res.json({ bookings: filtered, total: filtered.length });
});

/**
 * PATCH /api/admin/bookings/:id
 * Admin status override, including cancellations.
 */
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid booking ID.');
  }

  if (!['confirmed', 'active', 'completed', 'cancelled'].includes(status)) {
    res.status(400);
    throw new Error('Invalid booking status.');
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found.');
  }

  booking.status = status;
  if (status === 'cancelled') {
    booking.cancelledAt = new Date();
    booking.cancelReason = reason ? String(reason).slice(0, 200) : 'Cancelled by admin';
  } else {
    booking.cancelledAt = undefined;
    booking.cancelReason = '';
  }

  await booking.save();

  const populated = await Booking.findById(booking._id)
    .populate('user', 'name email phone')
    .populate('vehicle', 'name brand type images pricePerDay');

  res.json({ message: `Booking marked as ${status}.`, booking: populated });
});

module.exports = { getStats, getUsers, updateUser, deleteUser, getBookings, updateBookingStatus };

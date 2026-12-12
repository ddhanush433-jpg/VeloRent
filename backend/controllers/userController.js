const User = require('../models/User');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');

// @desc    Get all registered users with booking and vehicle counts
// @route   GET /api/users
// @access  Admin
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();

    const [bookingCounts, vehicleCounts] = await Promise.all([
      Booking.aggregate([{ $group: { _id: '$user', totalBookings: { $sum: 1 } } }]),
      Vehicle.aggregate([{ $group: { _id: '$owner', totalVehicles: { $sum: 1 } } }]),
    ]);

    const bookingMap = {};
    bookingCounts.forEach((item) => {
      if (item._id) bookingMap[item._id.toString()] = item.totalBookings;
    });

    const vehicleMap = {};
    vehicleCounts.forEach((item) => {
      if (item._id) vehicleMap[item._id.toString()] = item.totalVehicles;
    });

    const enrichedUsers = users.map((u) => ({
      ...u,
      bookingCount: bookingMap[u._id.toString()] || 0,
      vehicleCount: vehicleMap[u._id.toString()] || 0,
    }));

    res.json({ count: enrichedUsers.length, users: enrichedUsers });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role or active status
// @route   PATCH /api/users/:id
// @access  Admin
const updateUserByAdmin = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;

    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        message: 'You cannot change your own role or deactivate your own admin account',
      });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (role !== undefined) {
      if (!['customer', 'owner', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Role must be customer, owner, or admin' });
      }
      user.role = role;
    }

    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
    }

    await user.save();

    res.json({
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, updateUserByAdmin };

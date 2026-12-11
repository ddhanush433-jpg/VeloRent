const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register
 * Creates a normal user account. Admin accounts can only be created via seed.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, college, usn } = req.body;

  if (!name || !email || !password || !phone || !college || !usn) {
    res.status(400);
    throw new Error('Please fill in all required fields.');
  }

  if (!EMAIL_PATTERN.test(String(email).trim())) {
    res.status(400);
    throw new Error('Please enter a valid email address.');
  }

  if (String(password).length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters long.');
  }

  if (!/^[0-9]{10}$/.test(String(phone).trim())) {
    res.status(400);
    throw new Error('Phone number must be exactly 10 digits.');
  }

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    res.status(400);
    throw new Error('An account with this email already exists.');
  }

  const user = await User.create({
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    password,
    phone: String(phone).trim(),
    college: String(college).trim(),
    usn: String(usn).trim().toUpperCase(),
  });

  res.status(201).json({
    user: user.toSafeJSON(),
    token: generateToken(user._id),
  });
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required.');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('This account has been deactivated. Please contact support.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    user: user.toSafeJSON(),
    token: generateToken(user._id),
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

/**
 * PUT /api/auth/profile
 * Email is intentionally read-only so the login identity stays stable.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, college, usn } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (college !== undefined) user.college = String(college).trim();
  if (usn !== undefined) user.usn = String(usn).trim().toUpperCase();

  await user.save();

  res.json({
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  });
});

/**
 * PUT /api/auth/password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error('Current and new password are required.');
  }

  if (String(newPassword).length < 6) {
    res.status(400);
    throw new Error('New password must be at least 6 characters long.');
  }

  const user = await User.findById(req.user._id).select('+password');
  const matches = await user.comparePassword(currentPassword);

  if (!matches) {
    res.status(400);
    throw new Error('Your current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  res.json({ message: 'Password changed successfully.' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };

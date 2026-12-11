const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const asyncHandler = require('../utils/asyncHandler');
const { todayUTC } = require('../utils/dates');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseFeatures = (features) => {
  if (Array.isArray(features)) return features.map((f) => String(f).trim()).filter(Boolean);
  if (typeof features === 'string') {
    return features.split(',').map((f) => f.trim()).filter(Boolean);
  }
  return [];
};

const parseImages = (images) => {
  if (Array.isArray(images)) return images.map((i) => String(i).trim()).filter(Boolean);
  if (typeof images === 'string') {
    return images.split('\n').map((i) => i.trim()).filter(Boolean);
  }
  return [];
};

/** Only copies fields that were actually provided, so PUT can be partial. */
const buildVehiclePayload = (body) => {
  const payload = {};
  const stringFields = ['name', 'brand', 'type', 'description', 'transmission', 'fuelType', 'engine', 'mileage', 'luggage', 'location', 'registrationNumber'];
  const numberFields = ['year', 'pricePerDay', 'seats'];

  stringFields.forEach((field) => {
    if (body[field] !== undefined) payload[field] = String(body[field]).trim();
  });

  numberFields.forEach((field) => {
    if (body[field] !== undefined && body[field] !== '') payload[field] = Number(body[field]);
  });

  if (body.images !== undefined) payload.images = parseImages(body.images);
  if (body.features !== undefined) payload.features = parseFeatures(body.features);
  if (body.available !== undefined) payload.available = body.available === true || body.available === 'true';
  if (body.featured !== undefined) payload.featured = body.featured === true || body.featured === 'true';
  if (body.rating !== undefined && body.rating !== '') payload.rating = Number(body.rating);
  if (body.reviewCount !== undefined && body.reviewCount !== '') payload.reviewCount = Number(body.reviewCount);

  return payload;
};

/**
 * GET /api/vehicles
 * Supports search, type, price, availability, sorting and pagination.
 */
const getVehicles = asyncHandler(async (req, res) => {
  const {
    q = '',
    type = 'all',
    minPrice,
    maxPrice,
    availability = 'all',
    sort = 'recommended',
    page = 1,
    limit = 9,
  } = req.query;

  const filter = {};

  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { description: regex }];
  }

  if (['car', 'bike', 'scooter'].includes(type)) filter.type = type;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerDay = {};
    if (minPrice !== undefined && minPrice !== '') filter.pricePerDay.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.pricePerDay.$lte = Number(maxPrice);
  }
  if (availability === 'available') filter.available = true;
  if (availability === 'unavailable') filter.available = false;

  const sortOptions = {
    recommended: { featured: -1, rating: -1, createdAt: -1 },
    'price-asc': { pricePerDay: 1 },
    'price-desc': { pricePerDay: -1 },
    newest: { createdAt: -1 },
    rating: { rating: -1 },
  };

  const safeLimit = Math.min(Math.max(Number(limit) || 9, 1), 24);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [vehicles, total] = await Promise.all([
    Vehicle.find(filter).sort(sortOptions[sort] || sortOptions.recommended).skip(skip).limit(safeLimit),
    Vehicle.countDocuments(filter),
  ]);

  res.json({
    vehicles,
    pagination: {
      page: safePage,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      total,
      limit: safeLimit,
    },
  });
});

/**
 * GET /api/vehicles/featured
 */
const getFeaturedVehicles = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 6, 12);
  const vehicles = await Vehicle.find({ featured: true, available: true })
    .sort({ rating: -1, createdAt: -1 })
    .limit(limit);

  res.json({ vehicles });
});

/**
 * GET /api/vehicles/:id
 * Also returns upcoming reserved date ranges for the details page.
 */
const getVehicleById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid vehicle ID.');
  }

  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    res.status(404);
    throw new Error('Vehicle not found.');
  }

  const bookedRanges = await Booking.find({
    vehicle: vehicle._id,
    status: { $in: ['confirmed', 'active'] },
    returnDate: { $gte: todayUTC() },
  })
    .select('pickupDate returnDate')
    .sort({ pickupDate: 1 });

  res.json({ vehicle, bookedRanges });
});

/**
 * POST /api/vehicles  (admin)
 */
const createVehicle = asyncHandler(async (req, res) => {
  const payload = buildVehiclePayload(req.body);

  if (!payload.images || payload.images.length === 0) {
    res.status(400);
    throw new Error('Please provide at least one vehicle image URL.');
  }

  const vehicle = await Vehicle.create(payload);
  res.status(201).json({ message: 'Vehicle added successfully.', vehicle });
});

/**
 * PUT /api/vehicles/:id  (admin)
 */
const updateVehicle = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid vehicle ID.');
  }

  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    res.status(404);
    throw new Error('Vehicle not found.');
  }

  const payload = buildVehiclePayload(req.body);
  Object.assign(vehicle, payload);
  await vehicle.save();

  res.json({ message: 'Vehicle updated successfully.', vehicle });
});

/**
 * DELETE /api/vehicles/:id  (admin)
 * A vehicle with live bookings is protected to preserve rental history.
 */
const deleteVehicle = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid vehicle ID.');
  }

  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    res.status(404);
    throw new Error('Vehicle not found.');
  }

  const liveBookings = await Booking.countDocuments({
    vehicle: vehicle._id,
    status: { $in: ['confirmed', 'active'] },
    returnDate: { $gte: todayUTC() },
  });

  if (liveBookings > 0) {
    res.status(400);
    throw new Error('This vehicle has active or upcoming bookings. Cancel them before deleting it.');
  }

  await vehicle.deleteOne();
  res.json({ message: 'Vehicle deleted successfully.' });
});

module.exports = {
  getVehicles,
  getFeaturedVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};

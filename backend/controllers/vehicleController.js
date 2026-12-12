const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');

const parseDateUtc = (dateStr) => {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

// @desc    Get all vehicles with filters and date availability check
// @route   GET /api/vehicles
// @access  Public
const getVehicles = async (req, res, next) => {
  try {
    const {
      category,
      transmission,
      fuelType,
      search,
      featured,
      available,
      minPrice,
      maxPrice,
      pickupDate,
      returnDate,
      sort,
      owner,
    } = req.query;

    const query = {};

    if (owner) query.owner = owner;
    if (category && category !== 'all') query.category = category.toLowerCase();
    if (transmission && transmission !== 'all') query.transmission = transmission;
    if (fuelType && fuelType !== 'all') query.fuelType = fuelType;
    if (featured === 'true') query.isFeatured = true;
    if (available === 'true') query.isAvailable = true;
    else if (available === 'false') query.isAvailable = false;

    if (minPrice || maxPrice) {
      query.pricePerDay = {};
      if (minPrice) query.pricePerDay.$gte = Number(minPrice);
      if (maxPrice) query.pricePerDay.$lte = Number(maxPrice);
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { brand: regex },
        { location: regex },
        { description: regex },
      ];
    }

    if (pickupDate && returnDate) {
      const pickupD = parseDateUtc(pickupDate);
      const returnD = parseDateUtc(returnDate);
      if (pickupD && returnD && returnD > pickupD) {
        const overlappingBookings = await Booking.find({
          status: { $in: ['pending', 'confirmed'] },
          pickupDate: { $lt: returnD },
          returnDate: { $gt: pickupD },
        }).select('vehicle');

        const unavailableIds = overlappingBookings.map((b) => b.vehicle);
        query.isAvailable = true;
        if (unavailableIds.length > 0) {
          query._id = { $nin: unavailableIds };
        }
      }
    }

    let sortOption = { isFeatured: -1, createdAt: -1 };
    if (sort === 'price-asc') sortOption = { pricePerDay: 1 };
    if (sort === 'price-desc') sortOption = { pricePerDay: -1 };
    if (sort === 'rating') sortOption = { rating: -1 };
    if (sort === 'newest') sortOption = { modelYear: -1, createdAt: -1 };

    const vehicles = await Vehicle.find(query)
      .populate('owner', 'name phone city email')
      .sort(sortOption);

    res.json({
      count: vehicles.length,
      vehicles,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get vehicles owned by logged-in Driver/Owner
// @route   GET /api/vehicles/owner/mine
// @access  Owner / Admin
const getMyOwnedVehicles = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ count: vehicles.length, vehicles });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single vehicle by ID along with upcoming booked intervals
// @route   GET /api/vehicles/:id
// @access  Public
const getVehicleById = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('owner', 'name phone city');
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const bookedRanges = await Booking.find({
      vehicle: vehicle._id,
      status: { $in: ['pending', 'confirmed'] },
      returnDate: { $gte: todayUtc },
    })
      .select('pickupDate returnDate status')
      .sort({ pickupDate: 1 });

    res.json({ vehicle, bookedRanges });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new vehicle (Owner or Admin)
// @route   POST /api/vehicles
// @access  Owner / Admin
const createVehicle = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (req.user.role === 'owner' || !payload.owner) {
      payload.owner = req.user._id;
    }

    const created = await Vehicle.create(payload);
    const vehicle = await Vehicle.findById(created._id).populate('owner', 'name phone city email');

    res.status(201).json({
      message: 'Vehicle listed successfully',
      vehicle,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a vehicle (Owner of vehicle or Admin)
// @route   PUT /api/vehicles/:id
// @access  Owner / Admin
const updateVehicle = async (req, res, next) => {
  try {
    const existing = await Vehicle.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    const isOwner = existing.owner.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Not authorized to edit another owner\'s vehicle' });
    }

    const updates = { ...req.body };
    if (req.user.role !== 'admin') {
      delete updates.owner;
    }

    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('owner', 'name phone city email');

    res.json({
      message: 'Vehicle updated successfully',
      vehicle,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a vehicle (Owner of vehicle or Admin)
// @route   DELETE /api/vehicles/:id
// @access  Owner / Admin
const deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    const isOwner = vehicle.owner.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Not authorized to delete another owner\'s vehicle' });
    }

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const activeBookingsCount = await Booking.countDocuments({
      vehicle: vehicle._id,
      status: { $in: ['pending', 'confirmed'] },
      returnDate: { $gte: todayUtc },
    });

    if (activeBookingsCount > 0) {
      return res.status(400).json({
        message:
          'Cannot delete a vehicle with pending or confirmed bookings. Reject/cancel bookings first or mark it unavailable.',
      });
    }

    await vehicle.deleteOne();
    res.json({ message: 'Vehicle removed from fleet' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVehicles,
  getMyOwnedVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};

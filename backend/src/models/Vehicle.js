const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: [80, 'Vehicle name cannot exceed 80 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [40, 'Brand cannot exceed 40 characters'],
    },
    type: {
      type: String,
      required: [true, 'Vehicle type is required'],
      enum: {
        values: ['car', 'bike', 'scooter'],
        message: 'Type must be car, bike or scooter',
      },
    },
    year: {
      type: Number,
      required: [true, 'Model year is required'],
      min: [2000, 'Model year must be 2000 or newer'],
      max: [new Date().getFullYear() + 1, 'Model year cannot be in the future'],
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Price per day is required'],
      min: [0, 'Price cannot be negative'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [1200, 'Description is too long'],
    },
    images: {
      type: [String],
      validate: {
        validator: (images) => Array.isArray(images) && images.length > 0,
        message: 'At least one image is required',
      },
    },
    seats: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: [1, 'Seats must be at least 1'],
      max: [12, 'Seats cannot exceed 12'],
    },
    transmission: {
      type: String,
      required: [true, 'Transmission is required'],
      enum: ['Automatic', 'Manual'],
    },
    fuelType: {
      type: String,
      required: [true, 'Fuel type is required'],
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'],
    },
    engine: {
      type: String,
      required: [true, 'Engine detail is required'],
      trim: true,
      maxlength: 60,
    },
    mileage: {
      type: String,
      required: [true, 'Mileage is required'],
      trim: true,
      maxlength: 40,
    },
    luggage: {
      type: String,
      default: '1 bag',
      trim: true,
      maxlength: 40,
    },
    features: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
      maxlength: 80,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      uppercase: true,
      trim: true,
      unique: true,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    available: {
      type: Boolean,
      default: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

vehicleSchema.index({ name: 'text', brand: 'text', description: 'text' });

module.exports = mongoose.model('Vehicle', vehicleSchema);

const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vehicle owner is required'],
    },
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: [100, 'Vehicle name cannot exceed 100 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    modelYear: {
      type: Number,
      required: [true, 'Model year is required'],
      min: [1995, 'Model year must be 1995 or later'],
      max: [2030, 'Model year seems invalid'],
    },
    category: {
      type: String,
      required: [true, 'Vehicle category is required'],
      enum: {
        values: ['car', 'bike', 'scooter'],
        message: 'Category must be car, bike, or scooter',
      },
      lowercase: true,
    },
    pricePerDay: {
      type: Number,
      required: [true, 'Daily rental price is required'],
      min: [50, 'Price per day must be at least 50'],
    },
    image: {
      type: String,
      required: [true, 'Vehicle image URL or path is required'],
      trim: true,
    },
    fuelType: {
      type: String,
      required: [true, 'Fuel type is required'],
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'],
    },
    transmission: {
      type: String,
      required: [true, 'Transmission is required'],
      enum: ['Automatic', 'Manual'],
    },
    seats: {
      type: Number,
      required: [true, 'Seating capacity is required'],
      min: [1, 'Seats must be at least 1'],
      max: [12, 'Seats cannot exceed 12'],
    },
    engineSpec: {
      type: String,
      required: [true, 'Engine or battery specification is required'],
      trim: true,
    },
    mileage: {
      type: String,
      required: [true, 'Mileage or range is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Pickup hub location is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    features: {
      type: [String],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 1,
      max: 5,
    },
  },
  { timestamps: true }
);

vehicleSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);

const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Booking must belong to a user'],
      index: true,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: [true, 'Booking must include a vehicle'],
      index: true,
    },
    pickupDate: {
      type: Date,
      required: [true, 'Pickup date is required'],
    },
    returnDate: {
      type: Date,
      required: [true, 'Return date is required'],
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    dropLocation: {
      type: String,
      required: [true, 'Drop location is required'],
      trim: true,
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },
    pricePerDay: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['confirmed', 'active', 'completed', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
    notes: {
      type: String,
      maxlength: 400,
      default: '',
    },
    cancelledAt: Date,
    cancelReason: {
      type: String,
      maxlength: 200,
      default: '',
    },
  },
  { timestamps: true }
);

bookingSchema.pre('validate', function ensureValidDates(next) {
  if (this.pickupDate && this.returnDate && this.returnDate <= this.pickupDate) {
    return next(new Error('Return date must be after the pickup date'));
  }
  return next();
});

// Generate a friendly reference such as VR-K3M9X2-4821.
bookingSchema.statics.makeReference = function makeReference() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `VR-${stamp}-${random}`;
};

module.exports = mongoose.model('Booking', bookingSchema);

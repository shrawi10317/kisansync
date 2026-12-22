import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'booked', 'confirmed', 'arrived', 'waiting', 'processing',
  'completed', 'cancelled', 'missed',
];
export const ACTIVE_STATUSES = ['booked', 'confirmed', 'arrived', 'waiting', 'processing'];

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementSlot', required: true },
    crop: { type: String, required: true, trim: true },
    variety: { type: String, trim: true },
    expectedQuantity: { type: Number, required: true, min: 0.1 },
    unit: { type: String, enum: ['quintal', 'kg', 'tonne'], default: 'quintal' },
    season: { type: String, enum: ['kharif', 'rabi', 'zaid'], required: true },
    scheduledDate: { type: String, required: true },
    slotStart: { type: String, required: true },
    slotEnd: { type: String, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'booked' },
    cancelledAt: Date,
    cancelReason: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

// One active booking per farmer, enforced by the database
bookingSchema.index(
  { farmer: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ACTIVE_STATUSES } } }
);
bookingSchema.index({ farmer: 1, createdAt: -1 });
bookingSchema.index({ centre: 1, scheduledDate: 1, status: 1 });

export default mongoose.model('Booking', bookingSchema);
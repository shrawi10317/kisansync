import mongoose from 'mongoose';

export const CENTRE_STATUSES = ['operational', 'limited', 'closed'];
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const centreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    district: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    pinCode: { type: String, match: [/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'] },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      // GeoJSON order is [longitude, latitude]
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (c) =>
            Array.isArray(c) &&
            c.length === 2 &&
            c[0] >= -180 && c[0] <= 180 &&
            c[1] >= -90 && c[1] <= 90,
          message: 'Coordinates must be [longitude, latitude] with valid ranges',
        },
      },
    },
    contactPhone: { type: String, trim: true },
    workingHours: {
      open: { type: String, default: '09:00', match: TIME_REGEX },
      close: { type: String, default: '17:00', match: TIME_REGEX },
    },
    dailyCapacity: { type: Number, required: true, min: 1 },
    avgProcessingMinutes: { type: Number, default: 10, min: 1 },
    status: { type: String, enum: CENTRE_STATUSES, default: 'operational', index: true },
    closureReason: { type: String, trim: true, maxlength: 300 },
    isActive: { type: Boolean, default: true, index: true },
    isDemo: { type: Boolean, default: false },
    lastAvailabilityUpdate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

centreSchema.index({ location: '2dsphere' });
centreSchema.index({ district: 1, status: 1, isActive: 1 });

export default mongoose.model('ProcurementCentre', centreSchema);
import mongoose from 'mongoose';

const cropSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    varieties: [{ type: String, trim: true }],
    season: { type: String, enum: ['kharif', 'rabi', 'zaid', 'all'], default: 'all' },
    unit: { type: String, enum: ['quintal', 'kg', 'tonne'], default: 'quintal' },
    minQuantity: { type: Number, default: 1, min: 0 },
    maxQuantity: { type: Number, default: 500, min: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('CropCategory', cropSchema);
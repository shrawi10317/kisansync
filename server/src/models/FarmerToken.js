import mongoose from 'mongoose';

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: { type: String, required: true, unique: true },
    sequence: { type: Number, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    date: { type: String, required: true },
  },
  { timestamps: true }
);

tokenSchema.index({ farmer: 1, createdAt: -1 });

export default mongoose.model('FarmerToken', tokenSchema);
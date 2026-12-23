import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema(
  {
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, unique: true },
    totalStaff: { type: Number, required: true, min: 0 },
    availableStaff: { type: Number, required: true, min: 0 },
    shift: { type: String, trim: true, maxlength: 60 },
    note: { type: String, trim: true, maxlength: 300 }, // e.g. who is unavailable
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('StaffAvailability', staffSchema);
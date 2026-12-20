import mongoose from 'mongoose';

const officerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeId: { type: String, required: true, trim: true, unique: true },
    designation: { type: String, trim: true, default: 'Procurement Officer' },
  },
  { timestamps: true }
);

export default mongoose.model('OfficerProfile', officerProfileSchema);
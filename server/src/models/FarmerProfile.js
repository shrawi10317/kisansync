import mongoose from 'mongoose';

const farmerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    address:
     { type: String, 
        required: true, trim: true, maxlength: 300 },
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true, index: true },
    village: { type: String, required: true, trim: true },
    pinCode: {
      type: String,
      required: true,
      match: [/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'],
    },
    // Optional reference number used by the prototype, not an identity document
    farmerRefNumber: { type: String, trim: true, unique: true, sparse: true },
    cropPreferences: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

export default mongoose.model('FarmerProfile', farmerProfileSchema);
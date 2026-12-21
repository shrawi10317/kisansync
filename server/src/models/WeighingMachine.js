import mongoose from 'mongoose';

export const MACHINE_STATUSES = ['operational', 'unavailable', 'maintenance'];

const machineSchema = new mongoose.Schema(
  {
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    machineCode: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    status: { type: String, enum: MACHINE_STATUSES, default: 'operational' },
    breakdownReason: { type: String, trim: true, maxlength: 300 },
    statusUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

machineSchema.index({ centre: 1, machineCode: 1 }, { unique: true });
machineSchema.index({ centre: 1, status: 1 });

export default mongoose.model('WeighingMachine', machineSchema);
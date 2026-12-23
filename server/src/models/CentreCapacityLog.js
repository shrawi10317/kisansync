import mongoose from 'mongoose';

const logSchema = new mongoose.Schema(
  {
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changeType: { type: String, enum: ['machine', 'staff', 'centre'], required: true },
    summary: { type: String, required: true },
    previousValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

logSchema.index({ centre: 1, createdAt: -1 });

export default mongoose.model('CentreCapacityLog', logSchema);
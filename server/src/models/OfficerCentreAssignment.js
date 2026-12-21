import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    officer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

assignmentSchema.index({ officer: 1, centre: 1 }, { unique: true });

export default mongoose.model('OfficerCentreAssignment', assignmentSchema);
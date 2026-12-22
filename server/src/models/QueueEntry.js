import mongoose from 'mongoose';

export const QUEUE_STATUSES = [
  'booked', 'arrived', 'waiting', 'processing', 'paused', 'completed', 'cancelled', 'missed',
];

const queueSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    date: { type: String, required: true },
    status: { type: String, enum: QUEUE_STATUSES, default: 'booked' },
    sequence: { type: Number, required: true }, // from the token counter; fair ordering key
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    // Filled by the queue engine in Phase 4. Null means "not calculated yet".
    estimatedWaitMinutes: { type: Number, default: null },
    estimateUpdatedAt: Date,
  },
  { timestamps: true }
);

queueSchema.index({ centre: 1, date: 1, status: 1, sequence: 1 });

export default mongoose.model('QueueEntry', queueSchema);
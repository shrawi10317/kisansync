import mongoose from 'mongoose';

export const QUEUE_STATUSES = [
  'booked', 'arrived', 'waiting', 'processing', 'paused', 'completed', 'cancelled', 'missed',
];
// Statuses that still occupy a place in the queue
export const QUEUE_STATES = ['booked', 'arrived', 'waiting', 'processing', 'paused'];

const queueSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true },
    date: { type: String, required: true },
    status: { type: String, enum: QUEUE_STATUSES, default: 'booked' },
    sequence: { type: Number, required: true }, // from the token counter; ordering key
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    // Written by the queue engine. Null minutes means "no estimate", see estimateStatus.
    estimatedWaitMinutes: { type: Number, default: null },
    estimateStatus: { type: String, enum: ['ok', 'late', 'unavailable'], default: null },
    estimateReason: { type: String },
    estimateUpdatedAt: Date,
  },
  { timestamps: true }
);

queueSchema.index({ centre: 1, date: 1, status: 1, sequence: 1 });

export default mongoose.model('QueueEntry', queueSchema);
import mongoose from 'mongoose';
import crypto from 'crypto';
import {
  ProcurementCentre, WeighingMachine, ProcurementSlot, Booking, FarmerToken,
  QueueEntry, Counter, CropCategory,
} from '../models/index.js';
import { ACTIVE_STATUSES } from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import { recalculateCentre } from '../queue_engine/recalculate.js';

const SLOT_MINUTES = 60;
const MAX_DAYS_AHEAD = 7;
const CANCEL_CUTOFF_HOURS = 2;

// ---------- India date/time helpers ----------
function istParts(date = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(date).reduce((a, x) => ({ ...a, [x.type]: x.value }), {});
  const hour = p.hour === '24' ? '00' : p.hour;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${hour}:${p.minute}` };
}

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const fromMin = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Slot start times for a centre's working hours
export function slotTimes(centre) {
  const out = [];
  for (let m = toMin(centre.workingHours.open); m + SLOT_MINUTES <= toMin(centre.workingHours.close); m += SLOT_MINUTES) {
    out.push({ startTime: fromMin(m), endTime: fromMin(m + SLOT_MINUTES) });
  }
  return out;
}

function validateDate(date) {
  const today = istParts().date;
  if (date < today) throw new ApiError(400, 'Date is in the past');
  if (date > addDays(today, MAX_DAYS_AHEAD)) {
    throw new ApiError(400, `Bookings open only ${MAX_DAYS_AHEAD} days ahead`);
  }
}

// ---------- Centre eligibility ----------
async function loadBookableCentre(centreId) {
  if (!mongoose.isValidObjectId(centreId)) throw new ApiError(404, 'Centre not found');
  const centre = await ProcurementCentre.findOne({ _id: centreId, isActive: true }).lean();
  if (!centre) throw new ApiError(404, 'Centre not found');
  if (centre.status === 'closed') {
    throw new ApiError(409, centre.closureReason || 'Centre is temporarily closed');
  }
  const operational = await WeighingMachine.countDocuments({ centre: centre._id, status: 'operational' });
  if (operational === 0) throw new ApiError(409, 'No weighing machine is currently operational at this centre');
  return centre;
}

// ---------- Slots ----------
// Creates the day's slots if missing. Unique index makes this safe under concurrency.
async function ensureSlots(centre, date) {
  const times = slotTimes(centre);
  if (times.length === 0) return;
  const perSlot = Math.ceil(centre.dailyCapacity / times.length);
  await ProcurementSlot.bulkWrite(
    times.map((s) => ({
      updateOne: {
        filter: { centre: centre._id, date, startTime: s.startTime },
        update: { $setOnInsert: { endTime: s.endTime, capacity: perSlot, bookedCount: 0 } },
        upsert: true,
      },
    }))
  );
}

export async function getSlots(centreId, date) {
  const centre = await loadBookableCentre(centreId);
  validateDate(date);
  await ensureSlots(centre, date);
  const now = istParts();
  const slots = await ProcurementSlot.find({ centre: centre._id, date }).sort({ startTime: 1 }).lean();
  return slots.map((s) => {
    const remaining = Math.max(s.capacity - s.bookedCount, 0);
    const past = date === now.date && s.startTime <= now.time;
    return {
      startTime: s.startTime,
      endTime: s.endTime,
      capacity: s.capacity,
      remaining,
      bookable: remaining > 0 && !past,
      reason: past ? 'Slot time has passed' : remaining === 0 ? 'Full' : null,
    };
  });
}

// ---------- Booking ----------
function newBookingId(date) {
  return `BK-${date.replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function validateCrop(input) {
  const crop = await CropCategory.findOne({
    name: new RegExp(`^${input.crop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    isActive: true,
  }).lean();
  if (!crop) throw new ApiError(400, 'This crop is not eligible for procurement');
  if (crop.season !== 'all' && crop.season !== input.season) {
    throw new ApiError(400, `${crop.name} is procured in the ${crop.season} season`);
  }
  if (input.variety && crop.varieties.length &&
      !crop.varieties.some((v) => v.toLowerCase() === input.variety.toLowerCase())) {
    throw new ApiError(400, 'Unknown variety for this crop');
  }
  if (input.expectedQuantity < crop.minQuantity || input.expectedQuantity > crop.maxQuantity) {
    throw new ApiError(400, `Quantity must be between ${crop.minQuantity} and ${crop.maxQuantity} ${crop.unit}`);
  }
  return crop;
}

export async function createBooking(farmerId, input) {
  const centre = await loadBookableCentre(input.centreId);
  validateDate(input.date);
  const crop = await validateCrop(input);

  const slotDef = slotTimes(centre).find((s) => s.startTime === input.startTime);
  if (!slotDef) throw new ApiError(400, 'Invalid slot for this centre');
  const now = istParts();
  if (input.date === now.date && input.startTime <= now.time) {
    throw new ApiError(400, 'This slot time has already passed');
  }

  await ensureSlots(centre, input.date);

  const existing = await Booking.findOne({ farmer: farmerId, status: { $in: ACTIVE_STATUSES } }).lean();
  if (existing) throw new ApiError(409, 'You already have an active booking. Cancel it before booking again.');

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      // Atomic reservation: only succeeds if there is still room
      const slot = await ProcurementSlot.findOneAndUpdate(
        {
          centre: centre._id, date: input.date, startTime: input.startTime,
          $expr: { $lt: ['$bookedCount', '$capacity'] },
        },
        { $inc: { bookedCount: 1 } },
        { returnDocument: 'after', session }
      );
      if (!slot) throw new ApiError(409, 'This slot is full. Please choose another slot.');

      const counter = await Counter.findOneAndUpdate(
        { _id: `token:${centre._id}:${input.date}` },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', session }
      );
      const code = centre.code.replace(/^DEMO-/, '');
      const tokenNumber = `T-${code}-${input.date.replaceAll('-', '').slice(2)}-${String(counter.seq).padStart(3, '0')}`;

      const [booking] = await Booking.create([{
        bookingId: newBookingId(input.date),
        farmer: farmerId,
        centre: centre._id,
        slot: slot._id,
        crop: crop.name,
        variety: input.variety,
        expectedQuantity: input.expectedQuantity,
        unit: crop.unit,
        season: input.season,
        scheduledDate: input.date,
        slotStart: slot.startTime,
        slotEnd: slot.endTime,
      }], { session });

      const [token] = await FarmerToken.create([{
        tokenNumber, sequence: counter.seq, booking: booking._id,
        farmer: farmerId, centre: centre._id, date: input.date,
      }], { session });

      await QueueEntry.create([{
        booking: booking._id, centre: centre._id, date: input.date, sequence: counter.seq,
      }], { session });

      result = { booking, token };
    });
    await recalculateCentre(centre._id).catch(() => {}); // estimates must never block a booking
    return result;
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'You already have an active booking, or the request was repeated.');
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

// ---------- Cancellation ----------
export async function cancelBooking(farmerId, bookingId, reason) {
  const booking = await Booking.findOne({ _id: bookingId, farmer: farmerId });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!['booked', 'confirmed'].includes(booking.status)) {
    throw new ApiError(409, `A booking that is ${booking.status} cannot be cancelled`);
  }

  const slotStartUtc = new Date(`${booking.scheduledDate}T${booking.slotStart}:00+05:30`);
  const hoursLeft = (slotStartUtc - new Date()) / 3600000;
  if (hoursLeft < CANCEL_CUTOFF_HOURS) {
    throw new ApiError(409, `Bookings can be cancelled up to ${CANCEL_CUTOFF_HOURS} hours before the slot`);
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: { $in: ['booked', 'confirmed'] } },
        { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
        { returnDocument: 'after', session }
      );
      if (!updated) throw new ApiError(409, 'Booking can no longer be cancelled');
      await ProcurementSlot.updateOne({ _id: booking.slot, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } }, { session });
      await QueueEntry.updateOne({ booking: booking._id }, { status: 'cancelled' }, { session });
    });
  } finally {
    await session.endSession();
  }
  await recalculateCentre(booking.centre).catch(() => {});
  return Booking.findById(booking._id).lean();
}

// ---------- Reads (always scoped to the farmer) ----------
export async function listFarmerBookings(farmerId, { status, page, limit }) {
  const filter = { farmer: farmerId };
  if (status === 'active') filter.status = { $in: ACTIVE_STATUSES };
  else if (status) filter.status = status;
  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('centre', 'name address district isDemo').lean(),
  ]);
  const tokens = await FarmerToken.find({ booking: { $in: bookings.map((b) => b._id) } }).lean();
  const byBooking = new Map(tokens.map((t) => [t.booking.toString(), t.tokenNumber]));
  return {
    total,
    bookings: bookings.map((b) => ({ ...b, tokenNumber: byBooking.get(b._id.toString()) || null })),
  };
}

export async function getFarmerBooking(farmerId, bookingId) {
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(404, 'Booking not found');
  const booking = await Booking.findOne({ _id: bookingId, farmer: farmerId })
    .populate('centre', 'name address district state contactPhone isDemo location').lean();
  if (!booking) throw new ApiError(404, 'Booking not found');
  const token = await FarmerToken.findOne({ booking: booking._id }).lean();
  const queue = await QueueEntry.findOne({ booking: booking._id }).lean();

  let farmersAhead = null;
  if (queue && ['booked', 'arrived', 'waiting'].includes(queue.status)) {
    farmersAhead = await QueueEntry.countDocuments({
      centre: queue.centre, date: queue.date,
      status: { $in: ['booked', 'arrived', 'waiting', 'processing', 'paused'] },
      sequence: { $lt: queue.sequence },
    });
  }
  return {
    booking,
    token: token ? { tokenNumber: token.tokenNumber } : null,
    queue: queue
      ? {
          status: queue.status,
          farmersAhead,
          // Real estimate arrives with the queue engine in Phase 4
          estimatedWaitMinutes: queue.estimatedWaitMinutes,
          estimateStatus: queue.estimateStatus,
          estimateReason: queue.estimateReason,
          updatedAt: queue.updatedAt,
        }
      : null,
  };
}
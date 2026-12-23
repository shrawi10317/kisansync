import mongoose from 'mongoose';
import {
  ProcurementCentre, WeighingMachine, Booking, FarmerToken, QueueEntry, ProcurementSlot,
  StaffAvailability, CentreCapacityLog, User,
} from '../models/index.js';
import { QUEUE_STATES } from '../models/QueueEntry.js';
import ApiError from '../utils/ApiError.js';
import { logAudit } from '../utils/audit.js';
import { istToday, addDays, istParts, toMin } from '../utils/time.js';
import { assertCentreAccess } from './officerAccess.js';
import { recalculateCentre, getCapacityState } from '../queue_engine/recalculate.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function checkDate(date) {
  const d = date || istToday();
  if (!DATE_RE.test(d)) throw new ApiError(400, 'date must be YYYY-MM-DD');
  return d;
}

// ---------- Dashboard ----------
export async function dashboard(user, centreId) {
  const centre = await assertCentreAccess(user, centreId);
  const cid = new mongoose.Types.ObjectId(centreId);
  const today = istToday();
  const weekStart = addDays(today, -6);

  const [statusRows, hourlyRows, dailyRows, machineRows, bookingsToday, arrivedToday, state] = await Promise.all([
    QueueEntry.aggregate([{ $match: { centre: cid, date: today } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { centre: cid, scheduledDate: today, status: { $ne: 'cancelled' } } },
      { $group: { _id: '$slotStart', n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    QueueEntry.aggregate([
      { $match: { centre: cid, status: 'completed', date: { $gte: weekStart, $lte: today } } },
      { $group: { _id: '$date', n: { $sum: 1 } } },
    ]),
    WeighingMachine.aggregate([{ $match: { centre: cid } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.countDocuments({ centre: cid, scheduledDate: today, status: { $ne: 'cancelled' } }),
    QueueEntry.countDocuments({ centre: cid, date: today, arrivedAt: { $ne: null } }),
    getCapacityState(centre.toObject()),
  ]);

  const s = Object.fromEntries(statusRows.map((r) => [r._id, r.n]));
  const m = Object.fromEntries(machineRows.map((r) => [r._id, r.n]));
  const dailyMap = Object.fromEntries(dailyRows.map((r) => [r._id, r.n]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return {
    centre: { id: centre._id, name: centre.name, status: centre.status, isDemo: centre.isDemo },
    date: today,
    cards: {
      todaysBookings: bookingsToday,
      farmersArrived: arrivedToday,
      waiting: (s.arrived || 0) + (s.waiting || 0),
      processing: (s.processing || 0) + (s.paused || 0),
      completed: s.completed || 0,
      queueSize: QUEUE_STATES.filter((x) => x !== 'booked').reduce((a, k) => a + (s[k] || 0), 0),
      totalMachines: Object.values(m).reduce((a, b) => a + b, 0),
      operationalMachines: m.operational || 0,
      servers: state.servers,
      unavailableReason: state.unavailableReason,
    },
    charts: {
      hourlyBookings: hourlyRows.map((r) => ({ slot: r._id, count: r.n })),
      dailyProcurement: days.map((d) => ({ date: d, count: dailyMap[d] || 0 })),
      queueStatus: Object.entries(s).map(([status, count]) => ({ status, count })),
      machines: Object.entries(m).map(([status, count]) => ({ status, count })),
    },
  };
}

// ---------- Bookings ----------
export async function listBookings(user, { centreId, date, q, status, page, limit }) {
  await assertCentreAccess(user, centreId);
  const filter = { centre: centreId, scheduledDate: checkDate(date) };
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    const [users, tokens] = await Promise.all([
      User.find({ role: 'farmer', name: rx }).select('_id').lean(),
      FarmerToken.find({ centre: centreId, tokenNumber: rx }).select('booking').lean(),
    ]);
    filter.$or = [
      { bookingId: rx },
      { farmer: { $in: users.map((u) => u._id) } },
      { _id: { $in: tokens.map((t) => t.booking) } },
    ];
  }

  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).sort({ slotStart: 1, createdAt: 1 }).skip((page - 1) * limit).limit(limit)
      .populate('farmer', 'name mobile').lean(),
  ]);
  const ids = bookings.map((b) => b._id);
  const [tokens, entries] = await Promise.all([
    FarmerToken.find({ booking: { $in: ids } }).lean(),
    QueueEntry.find({ booking: { $in: ids } }).select('booking').lean(),
  ]);
  const tokenOf = new Map(tokens.map((t) => [t.booking.toString(), t.tokenNumber]));
  const entryOf = new Map(entries.map((e) => [e.booking.toString(), e._id]));

  return {
    total,
    bookings: bookings.map((b) => ({
      id: b._id, bookingId: b.bookingId, tokenNumber: tokenOf.get(b._id.toString()) || null,
      queueEntryId: entryOf.get(b._id.toString()) || null,
      farmerName: b.farmer?.name, farmerMobile: b.farmer?.mobile,
      crop: b.crop, variety: b.variety, quantity: b.expectedQuantity, unit: b.unit,
      scheduledDate: b.scheduledDate, slotStart: b.slotStart, slotEnd: b.slotEnd, status: b.status,
    })),
  };
}

// ---------- Queue ----------
export async function getQueue(user, { centreId, date }) {
  const centre = await assertCentreAccess(user, centreId);
  const d = checkDate(date);
  const entries = await QueueEntry.find({ centre: centreId, date: d, status: { $in: QUEUE_STATES } })
    .sort({ sequence: 1 })
    .populate({ path: 'booking', select: 'crop expectedQuantity unit slotStart bookingId farmer', populate: { path: 'farmer', select: 'name' } })
    .lean();
  const tokens = await FarmerToken.find({ booking: { $in: entries.map((e) => e.booking._id) } }).lean();
  const tokenOf = new Map(tokens.map((t) => [t.booking.toString(), t.tokenNumber]));
  const state = await getCapacityState(centre.toObject());

  return {
    date: d,
    capacity: state,
    entries: entries.map((e, i) => ({
      id: e._id, position: i + 1, tokenNumber: tokenOf.get(e.booking._id.toString()),
      bookingId: e.booking.bookingId, bookingRef: e.booking._id,
      farmerName: e.booking.farmer?.name, crop: e.booking.crop,
      quantity: e.booking.expectedQuantity, unit: e.booking.unit, slotStart: e.booking.slotStart,
      status: e.status, arrivedAt: e.arrivedAt, startedAt: e.startedAt,
      estimatedWaitMinutes: e.estimatedWaitMinutes, estimateStatus: e.estimateStatus,
      estimateReason: e.estimateReason,
    })),
  };
}

const TRANSITIONS = {
  arrive:   { from: ['booked'], to: 'arrived' },
  start:    { from: ['arrived', 'waiting', 'paused'], to: 'processing' },
  pause:    { from: ['processing'], to: 'paused' },
  complete: { from: ['processing'], to: 'completed' },
  missed:   { from: ['booked', 'arrived', 'waiting'], to: 'missed' },
  cancel:   { from: ['booked'], to: 'cancelled' },
};
const BOOKING_STATUS = {
  arrived: 'arrived', waiting: 'waiting', processing: 'processing', paused: 'processing',
  completed: 'completed', missed: 'missed', cancelled: 'cancelled',
};

async function applyTransition(entry, fromStatuses, to, extra = {}) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const updated = await QueueEntry.findOneAndUpdate(
        { _id: entry._id, status: { $in: fromStatuses } },
        { status: to, ...extra },
        { returnDocument: 'after', session }
      );
      if (!updated) throw new ApiError(409, 'The queue entry just changed. Refresh and try again.');

      const bookingUpdate = { status: BOOKING_STATUS[to] };
      if (to === 'cancelled') {
        bookingUpdate.cancelledAt = new Date();
        bookingUpdate.cancelReason = 'Cancelled by centre officer';
        const booking = await Booking.findById(entry.booking).session(session);
        await ProcurementSlot.updateOne({ _id: booking.slot, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } }, { session });
      }
      await Booking.updateOne({ _id: entry.booking }, bookingUpdate, { session });
    });
  } finally {
    await session.endSession();
  }
}

async function performAction(req, entry, action) {
  const t = TRANSITIONS[action];
  if (!t.from.includes(entry.status)) {
    throw new ApiError(409, `Cannot ${action}: the farmer is currently "${entry.status}"`);
  }
  if ((action === 'arrive' || action === 'start') && entry.date !== istToday()) {
    throw new ApiError(409, 'This can only be done on the scheduled date');
  }

  const now = new Date();
  const extra = {};
  if (action === 'arrive') extra.arrivedAt = now;
  if (action === 'complete') extra.completedAt = now;

  if (action === 'start') {
    const centre = await ProcurementCentre.findById(entry.centre).lean();
    const state = await getCapacityState(centre);
    if (state.unavailableReason) throw new ApiError(409, `Cannot start: ${state.unavailableReason}`);

    if (entry.status !== 'paused') {
      // Fair order: only the lowest sequence among arrived or called farmers may start
      const next = await QueueEntry.findOne({
        centre: entry.centre, date: entry.date, status: { $in: ['arrived', 'waiting'] },
      }).sort({ sequence: 1 }).lean();
      if (!next || String(next._id) !== String(entry._id)) {
        throw new ApiError(409, 'Another farmer is ahead in the queue. Use "Call next" to follow the queue order.');
      }
    }
    const busy = await QueueEntry.countDocuments({ centre: entry.centre, date: entry.date, status: 'processing' });
    if (busy >= state.servers) throw new ApiError(409, 'All machines or staff are busy. Complete a farmer first.');
    extra.startedAt = entry.startedAt || now;
  }

  const before = entry.status;
  await applyTransition(entry, t.from, t.to, extra);
  await logAudit(req, {
    action: `QUEUE_${action.toUpperCase()}`, entityType: 'QueueEntry', entityId: entry._id,
    previousValue: { status: before }, newValue: { status: t.to },
  });
  await recalculateCentre(entry.centre);
  return QueueEntry.findById(entry._id).lean();
}

async function loadEntryForOfficer(user, entryId) {
  if (!mongoose.isValidObjectId(entryId)) throw new ApiError(404, 'Queue entry not found');
  const entry = await QueueEntry.findById(entryId).lean();
  if (!entry) throw new ApiError(404, 'Queue entry not found');
  await assertCentreAccess(user, entry.centre);
  return entry;
}

export async function queueAction(req, entryId, action) {
  const entry = await loadEntryForOfficer(req.user, entryId);
  const updated = await performAction(req, entry, action);
  return { id: updated._id, status: updated.status };
}

export async function markArrived(req, bookingId) {
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(404, 'Booking not found');
  const entry = await QueueEntry.findOne({ booking: bookingId }).lean();
  if (!entry) throw new ApiError(404, 'Booking not found');
  await assertCentreAccess(req.user, entry.centre);
  const updated = await performAction(req, entry, 'arrive');
  return { id: updated._id, status: updated.status };
}

// Calls the next eligible farmer: lowest sequence among arrived or already-called
export async function callNext(req, centreId) {
  await assertCentreAccess(req.user, centreId);
  const next = await QueueEntry.findOne({
    centre: centreId, date: istToday(), status: { $in: ['arrived', 'waiting'] },
  }).sort({ sequence: 1 }).lean();
  if (!next) throw new ApiError(404, 'No arrived farmers are waiting');

  if (next.status === 'arrived') {
    await applyTransition(next, ['arrived'], 'waiting');
    await logAudit(req, {
      action: 'QUEUE_CALL_NEXT', entityType: 'QueueEntry', entityId: next._id,
      previousValue: { status: 'arrived' }, newValue: { status: 'waiting' },
    });
    await recalculateCentre(centreId);
  }
  const token = await FarmerToken.findOne({ booking: next.booking }).lean();
  return { id: next._id, tokenNumber: token?.tokenNumber, status: 'waiting' };
}

// ---------- Machines ----------
export async function listMachines(user, centreId) {
  await assertCentreAccess(user, centreId);
  return WeighingMachine.find({ centre: centreId }).sort({ machineCode: 1 }).lean();
}

export async function updateMachine(req, machineId, { status, breakdownReason }) {
  if (!mongoose.isValidObjectId(machineId)) throw new ApiError(404, 'Machine not found');
  const machine = await WeighingMachine.findById(machineId);
  if (!machine) throw new ApiError(404, 'Machine not found');
  await assertCentreAccess(req.user, machine.centre);

  const before = { status: machine.status, breakdownReason: machine.breakdownReason };
  machine.status = status;
  machine.breakdownReason = status === 'operational' ? undefined : breakdownReason;
  machine.statusUpdatedAt = new Date();
  await machine.save();

  const after = { status: machine.status, breakdownReason: machine.breakdownReason };
  const summary = `Machine ${machine.machineCode}: ${before.status} -> ${after.status}`;
  await CentreCapacityLog.create({ centre: machine.centre, changedBy: req.user._id, changeType: 'machine', summary, previousValue: before, newValue: after });
  await logAudit(req, { action: 'MACHINE_STATUS_CHANGED', entityType: 'WeighingMachine', entityId: machine._id, previousValue: before, newValue: after });
  const recalculation = await recalculateCentre(machine.centre);
  return { machine, recalculation };
}

// ---------- Staff ----------
export async function getStaff(user, centreId) {
  await assertCentreAccess(user, centreId);
  return StaffAvailability.findOne({ centre: centreId }).lean(); // null = not recorded yet
}

export async function updateStaff(req, { centreId, totalStaff, availableStaff, shift, note }) {
  await assertCentreAccess(req.user, centreId);
  const previous = await StaffAvailability.findOne({ centre: centreId }).lean();
  const doc = await StaffAvailability.findOneAndUpdate(
    { centre: centreId },
    { $set: { totalStaff, availableStaff, shift, note, updatedBy: req.user._id } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  const before = previous ? { totalStaff: previous.totalStaff, availableStaff: previous.availableStaff, shift: previous.shift } : null;
  const after = { totalStaff, availableStaff, shift };
  await CentreCapacityLog.create({ centre: centreId, changedBy: req.user._id, changeType: 'staff', summary: `Available staff ${previous?.availableStaff ?? 'n/a'} -> ${availableStaff}`, previousValue: before, newValue: after });
  await logAudit(req, { action: 'STAFF_AVAILABILITY_CHANGED', entityType: 'StaffAvailability', entityId: doc._id, previousValue: before, newValue: after });
  const recalculation = await recalculateCentre(centreId);
  return { staff: doc, recalculation };
}

// ---------- Centre capacity ----------
export async function updateCapacity(req, centreId, body) {
  const centre = await assertCentreAccess(req.user, centreId);
  const snap = (c) => ({
    dailyCapacity: c.dailyCapacity, avgProcessingMinutes: c.avgProcessingMinutes,
    open: c.workingHours.open, close: c.workingHours.close, status: c.status, closureReason: c.closureReason,
  });
  const before = snap(centre);

  if (body.dailyCapacity !== undefined) centre.dailyCapacity = body.dailyCapacity;
  if (body.avgProcessingMinutes !== undefined) centre.avgProcessingMinutes = body.avgProcessingMinutes;
  if (body.openTime) centre.set('workingHours.open', body.openTime);
  if (body.closeTime) centre.set('workingHours.close', body.closeTime);
  if (toMin(centre.workingHours.open) >= toMin(centre.workingHours.close)) {
    throw new ApiError(400, 'Closing time must be after opening time');
  }
  if (body.status) {
    centre.status = body.status;
    if (body.status === 'closed') {
      const reason = body.closureReason || centre.closureReason;
      if (!reason) throw new ApiError(400, 'A closure reason is required (include the expected reopening time)');
      centre.closureReason = reason;
    } else {
      centre.closureReason = undefined;
    }
  } else if (body.closureReason !== undefined && centre.status === 'closed') {
    centre.closureReason = body.closureReason; // update reopening information
  }

  centre.lastAvailabilityUpdate = new Date();
  await centre.save();

  const after = snap(centre);
  await CentreCapacityLog.create({ centre: centre._id, changedBy: req.user._id, changeType: 'centre', summary: 'Centre capacity or status updated', previousValue: before, newValue: after });
  await logAudit(req, { action: 'CENTRE_CAPACITY_CHANGED', entityType: 'ProcurementCentre', entityId: centre._id, previousValue: before, newValue: after });
  const recalculation = await recalculateCentre(centre._id);
  return { centre: after, recalculation };
}

export async function recalculate(req, centreId) {
  await assertCentreAccess(req.user, centreId);
  return recalculateCentre(centreId);
}

export { istParts };
import {
  ProcurementCentre, WeighingMachine, StaffAvailability, QueueEntry,
} from '../models/index.js';
import { QUEUE_STATES } from '../models/QueueEntry.js';
import { istParts, toMin } from '../utils/time.js';
import {
  computeEstimates, effectiveServers, quantityFactor, REFERENCE_QUANTITY,
} from './estimator.js';

const MIN_SAMPLES = 5;

// Current ability of the centre to serve farmers, from stored data only
export async function getCapacityState(centre) {
  const [operationalMachines, staff] = await Promise.all([
    WeighingMachine.countDocuments({ centre: centre._id, status: 'operational' }),
    StaffAvailability.findOne({ centre: centre._id }).lean(),
  ]);
  const availableStaff = staff ? staff.availableStaff : null;
  const servers = effectiveServers({ operationalMachines, availableStaff });

  let unavailableReason = null;
  if (centre.status === 'closed') unavailableReason = centre.closureReason || 'Centre is temporarily closed';
  else if (operationalMachines === 0) unavailableReason = 'No weighing machine is currently operational';
  else if (servers === 0) unavailableReason = 'No staff are currently available';

  return { operationalMachines, availableStaff, servers, unavailableReason };
}

// Uses real processing times once enough farmers have been completed
async function baseProcessingMinutes(centre) {
  const since = new Date(Date.now() - 30 * 86400000);
  const rows = await QueueEntry.find({
    centre: centre._id, status: 'completed', startedAt: { $gte: since }, completedAt: { $ne: null },
  })
    .sort({ completedAt: -1 })
    .limit(200)
    .populate('booking', 'expectedQuantity unit')
    .lean();

  const samples = rows
    .map((r) => {
      const minutes = (r.completedAt - r.startedAt) / 60000;
      const factor = quantityFactor(r.booking?.expectedQuantity ?? REFERENCE_QUANTITY, r.booking?.unit);
      return minutes > 0 && minutes < 240 ? minutes / factor : null;
    })
    .filter((v) => v !== null);

  if (samples.length < MIN_SAMPLES) {
    return { minutes: centre.avgProcessingMinutes, source: 'configured' };
  }
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
  return { minutes: Math.max(avg, 1), source: `actual (${samples.length} farmers)` };
}

export async function recalculateCentre(centreId) {
  const centre = await ProcurementCentre.findById(centreId).lean();
  if (!centre) return null;

  const state = await getCapacityState(centre);
  const now = new Date();
  const { date: today, time } = istParts(now);
  const nowMin = toMin(time);
  const closeMin = toMin(centre.workingHours.close);

  const entries = await QueueEntry.find({
    centre: centre._id, date: { $gte: today }, status: { $in: QUEUE_STATES },
  })
    .sort({ date: 1, sequence: 1 })
    .populate('booking', 'expectedQuantity unit')
    .lean();

  const base = await baseProcessingMinutes(centre);
  const ops = [];
  const set = (id, fields) =>
    ops.push({ updateOne: { filter: { _id: id }, update: { $set: { ...fields, estimateUpdatedAt: now } } } });

  if (state.unavailableReason) {
    for (const e of entries) {
      set(e._id, { estimatedWaitMinutes: null, estimateStatus: 'unavailable', estimateReason: state.unavailableReason });
    }
  } else {
    const byDate = new Map();
    for (const e of entries) {
      if (!byDate.has(e.date)) byDate.set(e.date, []);
      byDate.get(e.date).push(e);
    }
    for (const [date, list] of byDate) {
      const estimates = computeEstimates({
        entries: list.map((e) => ({
          id: e._id.toString(), status: e.status,
          quantity: e.booking?.expectedQuantity, unit: e.booking?.unit, startedAt: e.startedAt,
        })),
        baseMinutes: base.minutes,
        servers: state.servers,
        now,
      });
      for (const e of list) {
        const minutes = estimates.get(e._id.toString());
        const late = date === today && nowMin + minutes > closeMin;
        set(e._id, {
          estimatedWaitMinutes: minutes,
          estimateStatus: late ? 'late' : 'ok',
          estimateReason: late ? 'Estimated time is beyond closing time' : undefined,
        });
      }
    }
  }

  if (ops.length) await QueueEntry.bulkWrite(ops);
  await ProcurementCentre.updateOne({ _id: centre._id }, { lastAvailabilityUpdate: now });

  return { updated: ops.length, servers: state.servers, unavailableReason: state.unavailableReason, baseMinutes: base.minutes, baseSource: base.source };
}
import mongoose from 'mongoose';
import { ProcurementCentre, WeighingMachine } from '../models/index.js';
import { distanceKm } from '../utils/geo.js';

// Current time in India as "HH:MM"
function nowInIndia() {
  return new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function buildAvailability(centre, machineCounts) {
  const total = machineCounts.total || 0;
  const operational = machineCounts.operational || 0;
  const now = nowInIndia();
  const withinHours = now >= centre.workingHours.open && now < centre.workingHours.close;

  let unavailableReason = null;
  if (centre.status === 'closed') unavailableReason = centre.closureReason || 'Centre is temporarily closed';
  else if (operational === 0) unavailableReason = 'No weighing machine is currently operational';

  return {
    centreStatus: centre.status,
    totalMachines: total,
    operationalMachines: operational,
    withinWorkingHours: withinHours,
    acceptingFarmers: !unavailableReason,
    unavailableReason,
    // Computed from bookings and the queue engine in Phases 3 and 4.
    // Null means "not available yet", never zero.
    queueLength: null,
    availableSlots: null,
    estimatedWaitMinutes: null,
    lastUpdated: centre.lastAvailabilityUpdate,
  };
}

function toDto(centre, machineCounts, origin) {
  const [lng, lat] = centre.location.coordinates;
  return {
    id: centre._id,
    name: centre.name,
    code: centre.code,
    address: centre.address,
    district: centre.district,
    state: centre.state,
    pinCode: centre.pinCode,
    contactPhone: centre.contactPhone,
    workingHours: centre.workingHours,
    dailyCapacity: centre.dailyCapacity,
    isDemo: centre.isDemo,
    location: { lat, lng },
    distanceKm: origin ? distanceKm(origin.lat, origin.lng, lat, lng) : null,
    availability: buildAvailability(centre, machineCounts),
  };
}

async function machineCountsByCentre(centreIds) {
  const rows = await WeighingMachine.aggregate([
    { $match: { centre: { $in: centreIds } } },
    {
      $group: {
        _id: '$centre',
        total: { $sum: 1 },
        operational: { $sum: { $cond: [{ $eq: ['$status', 'operational'] }, 1, 0] } },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), r]));
}

export async function listCentres({ district, operationalOnly, origin, maxDistanceKm, sortByDistance }) {
  const filter = { isActive: true };
  if (district) filter.district = new RegExp(`^${district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (operationalOnly) filter.status = { $ne: 'closed' };

  const centres = await ProcurementCentre.find(filter).lean();
  const counts = await machineCountsByCentre(centres.map((c) => c._id));

  let result = centres.map((c) => toDto(c, counts.get(c._id.toString()) || {}, origin));

  if (operationalOnly) result = result.filter((c) => c.availability.acceptingFarmers);
  if (origin && maxDistanceKm) result = result.filter((c) => c.distanceKm <= maxDistanceKm);
  if (origin && sortByDistance) result.sort((a, b) => a.distanceKm - b.distanceKm);
  else result.sort((a, b) => a.name.localeCompare(b.name));

  return result;
}

export async function getCentre(id, origin) {
  if (!mongoose.isValidObjectId(id)) return null;
  const centre = await ProcurementCentre.findOne({ _id: id, isActive: true }).lean();
  if (!centre) return null;
  const counts = await machineCountsByCentre([centre._id]);
  const machines = await WeighingMachine.find({ centre: centre._id })
    .select('machineCode name status statusUpdatedAt')
    .lean();
  return { ...toDto(centre, counts.get(centre._id.toString()) || {}, origin), machines };
}
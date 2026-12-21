import mongoose from 'mongoose';
import { ProcurementCentre, WeighingMachine } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { logAudit } from '../utils/audit.js';

const snapshot = (c) => ({
  name: c.name,
  code: c.code,
  address: c.address,
  district: c.district,
  state: c.state,
  pinCode: c.pinCode,
  contactPhone: c.contactPhone,
  coordinates: c.location?.coordinates,
  workingHours: c.workingHours,
  dailyCapacity: c.dailyCapacity,
  avgProcessingMinutes: c.avgProcessingMinutes,
  status: c.status,
  closureReason: c.closureReason,
  isActive: c.isActive,
});

function toAdminDto(c, counts) {
  const [lng, lat] = c.location.coordinates;
  return {
    id: c._id,
    name: c.name,
    code: c.code,
    address: c.address,
    district: c.district,
    state: c.state,
    pinCode: c.pinCode,
    contactPhone: c.contactPhone,
    lat,
    lng,
    workingHours: c.workingHours,
    dailyCapacity: c.dailyCapacity,
    avgProcessingMinutes: c.avgProcessingMinutes,
    status: c.status,
    closureReason: c.closureReason,
    isActive: c.isActive,
    isDemo: c.isDemo,
    totalMachines: counts?.total || 0,
    operationalMachines: counts?.operational || 0,
    updatedAt: c.updatedAt,
  };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function requireValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Centre not found');
}

function handleDuplicate(err, message) {
  if (err.code === 11000) throw new ApiError(409, message);
  throw err;
}

export const listCentres = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = {};
  const q = req.query.q?.trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { code: rx }, { district: rx }];
  }
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.active === 'false') filter.isActive = false;

  const [total, centres] = await Promise.all([
    ProcurementCentre.countDocuments(filter),
    ProcurementCentre.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const rows = await WeighingMachine.aggregate([
    { $match: { centre: { $in: centres.map((c) => c._id) } } },
    {
      $group: {
        _id: '$centre',
        total: { $sum: 1 },
        operational: { $sum: { $cond: [{ $eq: ['$status', 'operational'] }, 1, 0] } },
      },
    },
  ]);
  const counts = new Map(rows.map((r) => [r._id.toString(), r]));

  res.json({
    success: true,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    centres: centres.map((c) => toAdminDto(c, counts.get(c._id.toString()))),
  });
});

export const createCentre = asyncHandler(async (req, res) => {
  const { machines, lat, lng, openTime, closeTime, ...rest } = req.body;

  let centre;
  try {
    centre = await ProcurementCentre.create({
      ...rest,
      location: { type: 'Point', coordinates: [lng, lat] },
      workingHours: { open: openTime, close: closeTime },
      isDemo: false,
      isActive: true,
      lastAvailabilityUpdate: new Date(),
    });
  } catch (err) {
    handleDuplicate(err, `A centre with code ${rest.code} already exists`);
  }

  if (machines > 0) {
    try {
      await WeighingMachine.insertMany(
        Array.from({ length: machines }, (_, i) => ({
          centre: centre._id,
          machineCode: `M${i + 1}`,
          name: `Weighing Machine ${i + 1}`,
          status: 'operational',
        }))
      );
    } catch (err) {
      // Do not leave a half-created centre behind
      await ProcurementCentre.deleteOne({ _id: centre._id });
      throw err;
    }
  }

  await logAudit(req, {
    action: 'CENTRE_CREATED',
    entityType: 'ProcurementCentre',
    entityId: centre._id,
    newValue: { ...snapshot(centre), initialMachines: machines },
  });

  res.status(201).json({
    success: true,
    message: 'Centre created',
    centre: toAdminDto(centre.toObject(), { total: machines, operational: machines }),
  });
});

export const updateCentre = asyncHandler(async (req, res) => {
  requireValidId(req.params.id);
  const centre = await ProcurementCentre.findById(req.params.id);
  if (!centre) throw new ApiError(404, 'Centre not found');

  const before = snapshot(centre.toObject());
  const { lat, lng, openTime, closeTime, ...rest } = req.body;

  if ((lat === undefined) !== (lng === undefined)) {
    throw new ApiError(400, 'Latitude and longitude must be updated together');
  }

  Object.assign(centre, rest);
  if (lat !== undefined) centre.location = { type: 'Point', coordinates: [lng, lat] };
  if (openTime !== undefined) centre.set('workingHours.open', openTime);
  if (closeTime !== undefined) centre.set('workingHours.close', closeTime);

  if (centre.workingHours.open >= centre.workingHours.close) {
    throw new ApiError(400, 'Closing time must be after opening time');
  }
  if (centre.status !== 'closed') centre.closureReason = undefined;
  centre.lastAvailabilityUpdate = new Date();

  try {
    await centre.save();
  } catch (err) {
    handleDuplicate(err, 'A centre with this code already exists');
  }

  await logAudit(req, {
    action: 'CENTRE_UPDATED',
    entityType: 'ProcurementCentre',
    entityId: centre._id,
    previousValue: before,
    newValue: snapshot(centre.toObject()),
  });

  res.json({ success: true, message: 'Centre updated', centre: toAdminDto(centre.toObject()) });
});

export const deactivateCentre = asyncHandler(async (req, res) => {
  requireValidId(req.params.id);
  const centre = await ProcurementCentre.findById(req.params.id);
  if (!centre) throw new ApiError(404, 'Centre not found');
  if (!centre.isActive) throw new ApiError(409, 'Centre is already deactivated');

  centre.isActive = false;
  centre.lastAvailabilityUpdate = new Date();
  await centre.save();

  await logAudit(req, {
    action: 'CENTRE_DEACTIVATED',
    entityType: 'ProcurementCentre',
    entityId: centre._id,
    previousValue: { isActive: true },
    newValue: { isActive: false },
  });

  res.json({ success: true, message: 'Centre deactivated. Its records are kept.' });
});

export const addMachine = asyncHandler(async (req, res) => {
  requireValidId(req.params.id);
  const centre = await ProcurementCentre.findById(req.params.id).select('_id');
  if (!centre) throw new ApiError(404, 'Centre not found');

  let machine;
  try {
    machine = await WeighingMachine.create({
      centre: centre._id,
      machineCode: req.body.machineCode,
      name: req.body.name,
      status: 'operational',
    });
  } catch (err) {
    handleDuplicate(err, 'This machine ID already exists at the centre');
  }

  await ProcurementCentre.updateOne({ _id: centre._id }, { lastAvailabilityUpdate: new Date() });

  await logAudit(req, {
    action: 'MACHINE_ADDED',
    entityType: 'WeighingMachine',
    entityId: machine._id,
    newValue: { centre: centre._id, machineCode: machine.machineCode, name: machine.name },
  });

  res.status(201).json({ success: true, message: 'Machine added', machine });
});
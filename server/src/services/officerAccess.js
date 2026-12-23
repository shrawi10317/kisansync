import mongoose from 'mongoose';
import { OfficerCentreAssignment, ProcurementCentre } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

// Throws 403 unless this officer is actively assigned to the centre. Returns the centre.
export async function assertCentreAccess(user, centreId) {
  if (!mongoose.isValidObjectId(centreId)) throw new ApiError(400, 'A valid centreId is required');
  const assignment = await OfficerCentreAssignment.findOne({
    officer: user._id, centre: centreId, isActive: true,
  }).lean();
  if (!assignment) throw new ApiError(403, 'You are not assigned to this centre');
  const centre = await ProcurementCentre.findOne({ _id: centreId, isActive: true });
  if (!centre) throw new ApiError(403, 'This centre is not active');
  return centre;
}

export async function listAssignedCentres(user) {
  const rows = await OfficerCentreAssignment.find({ officer: user._id, isActive: true })
    .populate('centre', 'name code district state status isActive isDemo workingHours dailyCapacity avgProcessingMinutes closureReason')
    .lean();
  return rows
    .filter((r) => r.centre?.isActive)
    .map((r) => ({
      id: r.centre._id, name: r.centre.name, code: r.centre.code, district: r.centre.district,
      state: r.centre.state, status: r.centre.status, isDemo: r.centre.isDemo,
      workingHours: r.centre.workingHours, dailyCapacity: r.centre.dailyCapacity,
      avgProcessingMinutes: r.centre.avgProcessingMinutes, closureReason: r.centre.closureReason,
    }));
}
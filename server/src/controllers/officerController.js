import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import * as svc from '../services/officerService.js';
import { listAssignedCentres } from '../services/officerAccess.js';

const paging = (q) => ({
  page: Math.max(parseInt(q.page, 10) || 1, 1),
  limit: Math.min(Math.max(parseInt(q.limit, 10) || 20, 1), 100),
});

export const centres = asyncHandler(async (req, res) => {
  res.json({ success: true, centres: await listAssignedCentres(req.user) });
});

export const dashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await svc.dashboard(req.user, req.query.centreId)) });
});

export const bookings = asyncHandler(async (req, res) => {
  const { page, limit } = paging(req.query);
  const { total, bookings: rows } = await svc.listBookings(req.user, {
    centreId: req.query.centreId, date: req.query.date, q: req.query.q, status: req.query.status, page, limit,
  });
  res.json({ success: true, page, limit, total, totalPages: Math.ceil(total / limit) || 1, bookings: rows });
});

export const queue = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await svc.getQueue(req.user, { centreId: req.query.centreId, date: req.query.date })) });
});

export const arrival = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Arrival recorded', entry: await svc.markArrived(req, req.params.id) });
});

export const queueStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Action "${req.body.action}" done`, entry: await svc.queueAction(req, req.params.id, req.body.action) });
});

export const callNext = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Next farmer called', entry: await svc.callNext(req, req.body.centreId) });
});

export const machines = asyncHandler(async (req, res) => {
  res.json({ success: true, machines: await svc.listMachines(req.user, req.query.centreId) });
});

export const machineUpdate = asyncHandler(async (req, res) => {
  const out = await svc.updateMachine(req, req.params.id, req.body);
  res.json({ success: true, message: 'Machine updated and queue recalculated', ...out });
});

export const staffGet = asyncHandler(async (req, res) => {
  res.json({ success: true, staff: await svc.getStaff(req.user, req.query.centreId) });
});

export const staffUpdate = asyncHandler(async (req, res) => {
  const out = await svc.updateStaff(req, req.body);
  res.json({ success: true, message: 'Staff availability updated and queue recalculated', ...out });
});

export const capacityUpdate = asyncHandler(async (req, res) => {
  const out = await svc.updateCapacity(req, req.params.centreId, req.body);
  res.json({
    success: true,
    message: 'Centre updated and queue recalculated',
    note: 'Daily capacity applies to slots created from now on; existing days keep their slot capacity.',
    ...out,
  });
});

export const recalc = asyncHandler(async (req, res) => {
  if (!req.body.centreId) throw new ApiError(400, 'centreId is required');
  res.json({ success: true, recalculation: await svc.recalculate(req, req.body.centreId) });
});
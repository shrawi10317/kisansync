import asyncHandler from '../utils/asyncHandler.js';
import { CropCategory, User } from '../models/index.js';
import {
  getSlots, createBooking, cancelBooking, listFarmerBookings, getFarmerBooking,
} from '../services/bookingService.js';
import ApiError from '../utils/ApiError.js';

export const listCrops = asyncHandler(async (req, res) => {
  const crops = await CropCategory.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json({ success: true, crops });
});

export const slots = asyncHandler(async (req, res) => {
  const date = String(req.query.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, 'date (YYYY-MM-DD) is required');
  res.json({ success: true, date, slots: await getSlots(req.params.id, date) });
});

export const create = asyncHandler(async (req, res) => {
  const { booking, token } = await createBooking(req.user._id, req.body);
  res.status(201).json({
    success: true,
    message: 'Booking confirmed',
    booking: { id: booking._id, bookingId: booking.bookingId, status: booking.status },
    tokenNumber: token.tokenNumber,
  });
});

export const cancel = asyncHandler(async (req, res) => {
  const booking = await cancelBooking(req.user._id, req.params.id, req.body.reason);
  res.json({ success: true, message: 'Booking cancelled', booking });
});

export const mine = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const { total, bookings } = await listFarmerBookings(req.user._id, {
    status: req.query.status, page, limit,
  });
  res.json({ success: true, page, limit, total, totalPages: Math.ceil(total / limit) || 1, bookings });
});

export const getOne = asyncHandler(async (req, res) => {
  const data = await getFarmerBooking(req.user._id, req.params.id);
  res.json({ success: true, ...data, farmerName: req.user.name });
});
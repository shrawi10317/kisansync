import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isValidLatLng } from '../utils/geo.js';
import { listCentres, getCentre } from '../services/centreService.js';

// Returns null when no coordinates were sent, throws 400 when they are invalid
function parseOrigin(query) {
  if (query.lat === undefined && query.lng === undefined) return null;
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  if (!isValidLatLng(lat, lng)) throw new ApiError(400, 'Invalid latitude or longitude');
  return { lat, lng };
}

export const listAll = asyncHandler(async (req, res) => {
  const origin = parseOrigin(req.query);
  const centres = await listCentres({
    district: req.query.district?.trim(),
    operationalOnly: req.query.operational === 'true',
    origin,
    sortByDistance: Boolean(origin),
  });
  res.json({ success: true, count: centres.length, centres });
});

export const nearby = asyncHandler(async (req, res) => {
  const origin = parseOrigin(req.query);
  if (!origin) throw new ApiError(400, 'lat and lng are required');
  const maxDistanceKm = req.query.radiusKm ? Number(req.query.radiusKm) : 100;
  if (!Number.isFinite(maxDistanceKm) || maxDistanceKm <= 0 || maxDistanceKm > 1000) {
    throw new ApiError(400, 'radiusKm must be between 1 and 1000');
  }
  const centres = await listCentres({
    district: req.query.district?.trim(),
    operationalOnly: req.query.operational === 'true',
    origin,
    maxDistanceKm,
    sortByDistance: true,
  });
  res.json({ success: true, count: centres.length, radiusKm: maxDistanceKm, centres });
});

export const getOne = asyncHandler(async (req, res) => {
  const centre = await getCentre(req.params.id, parseOrigin(req.query));
  if (!centre) throw new ApiError(404, 'Centre not found');
  res.json({ success: true, centre });
});

export const getAvailability = asyncHandler(async (req, res) => {
  const centre = await getCentre(req.params.id, null);
  if (!centre) throw new ApiError(404, 'Centre not found');
  res.json({ success: true, centreId: centre.id, availability: centre.availability });
});
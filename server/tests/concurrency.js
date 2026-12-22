import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import {
  User, FarmerProfile, ProcurementCentre, ProcurementSlot, Booking, FarmerToken, QueueEntry,
} from '../src/models/index.js';

const API = process.env.TEST_API_URL || 'http://localhost:5000/api';
const FARMERS = 20;
const CAPACITY = 3;
const START_TIME = '16:00';
const PASSWORD = 'Farmer@123';
const mobileOf = (i) => `70000000${String(i).padStart(2, '0')}`;

function tomorrowIST() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function post(path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function getTokenFor(i) {
  const mobile = mobileOf(i);
  const reg = await post('/auth/register', {
    name: `Test Farmer ${i}`, mobile, password: PASSWORD, confirmPassword: PASSWORD,
    address: 'Test Road', state: 'Maharashtra', district: 'Amravati', village: 'Testgaon', pinCode: '444601',
  });
  if (reg.status === 201) return reg.data.token;
  const login = await post('/auth/login', { identifier: mobile, password: PASSWORD });
  if (login.status !== 200) throw new Error(`Could not get a token for ${mobile}: ${login.status}`);
  return login.data.token;
}

async function cleanup(slotId, originalCapacity) {
  const users = await User.find({ mobile: /^70000000\d\d$/ }).select('_id').lean();
  const ids = users.map((u) => u._id);
  await QueueEntry.deleteMany({ booking: { $in: (await Booking.find({ farmer: { $in: ids } }).select('_id').lean()).map((b) => b._id) } });
  await FarmerToken.deleteMany({ farmer: { $in: ids } });
  await Booking.deleteMany({ farmer: { $in: ids } });
  await FarmerProfile.deleteMany({ user: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  if (slotId) await ProcurementSlot.updateOne({ _id: slotId }, { capacity: originalCapacity, bookedCount: 0 });
}

async function main() {
  await connectDB();
  const centre = await ProcurementCentre.findOne({ code: 'DEMO-AMR-01' });
  if (!centre) throw new Error('Run "npm run seed:centres" first');
  const date = tomorrowIST();

  console.log(`Registering/logging in ${FARMERS} test farmers...`);
  const tokens = [];
  for (let i = 1; i <= FARMERS; i++) tokens.push(await getTokenFor(i));

  // Create the day's slots through the real API, then shrink one slot to CAPACITY
  const slotsRes = await fetch(`${API}/centres/${centre._id}/slots?date=${date}`, {
    headers: { Authorization: `Bearer ${tokens[0]}` },
  });
  if (slotsRes.status !== 200) throw new Error(`Slots request failed: ${slotsRes.status}`);

  const slot = await ProcurementSlot.findOne({ centre: centre._id, date, startTime: START_TIME });
  if (!slot) throw new Error(`No ${START_TIME} slot found. Check the centre's working hours.`);
  const originalCapacity = slot.capacity;
  await cleanupBookingsOnly();
  await ProcurementSlot.updateOne({ _id: slot._id }, { capacity: CAPACITY, bookedCount: 0 });

  console.log(`Firing ${FARMERS} simultaneous bookings at a slot with capacity ${CAPACITY}...`);
  const results = await Promise.all(
    tokens.map((t) =>
      post('/bookings', {
        centreId: String(centre._id), date, startTime: START_TIME,
        crop: 'Wheat', variety: 'Lokwan', expectedQuantity: 10, season: 'rabi',
      }, t)
    )
  );

  const counts = results.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {});
  const success = results.filter((r) => r.status === 201);
  const tokenNumbers = success.map((r) => r.data.tokenNumber);
  const bookingIds = success.map((r) => r.data.booking.bookingId);
  const finalSlot = await ProcurementSlot.findById(slot._id).lean();
  const dbBookings = await Booking.countDocuments({ slot: slot._id, status: { $ne: 'cancelled' } });

  console.log('Status counts:', counts);
  console.log(`Slot bookedCount: ${finalSlot.bookedCount}, bookings in DB: ${dbBookings}`);

  const checks = [
    ['Exactly 3 bookings succeeded', success.length === CAPACITY],
    ['Slot bookedCount equals capacity', finalSlot.bookedCount === CAPACITY],
    ['Bookings in DB equal capacity', dbBookings === CAPACITY],
    ['Token numbers are unique', new Set(tokenNumbers).size === tokenNumbers.length],
    ['Booking IDs are unique', new Set(bookingIds).size === bookingIds.length],
    ['No server errors (5xx)', !Object.keys(counts).some((s) => Number(s) >= 500)],
  ];
  let failed = 0;
  for (const [label, ok] of checks) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
    if (!ok) failed++;
  }

  await cleanup(slot._id, originalCapacity);
  console.log('Test data cleaned up.');
  console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
  await mongoose.disconnect();
  process.exit(failed === 0 ? 0 : 1);

  async function cleanupBookingsOnly() {
    // Remove leftovers from a previously interrupted run
    const users = await User.find({ mobile: /^70000000\d\d$/ }).select('_id').lean();
    const ids = users.map((u) => u._id);
    const bks = await Booking.find({ farmer: { $in: ids } }).select('_id').lean();
    await QueueEntry.deleteMany({ booking: { $in: bks.map((b) => b._id) } });
    await FarmerToken.deleteMany({ farmer: { $in: ids } });
    await Booking.deleteMany({ farmer: { $in: ids } });
  }
}

main().catch(async (err) => {
  console.error('Test failed to run:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import {
  User, FarmerProfile, ProcurementCentre, ProcurementSlot, Booking, FarmerToken,
  QueueEntry, WeighingMachine, StaffAvailability,
} from '../src/models/index.js';

const API = process.env.TEST_API_URL || 'http://localhost:5000/api';
const PASSWORD = 'Farmer@123';
const mobileOf = (i) => `71000000${String(i).padStart(2, '0')}`;

async function call(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

const results = [];
const check = (label, ok) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); };

async function farmerToken(i) {
  const mobile = mobileOf(i);
  const reg = await call('POST', '/auth/register', {
    name: `Queue Tester ${i}`, mobile, password: PASSWORD, confirmPassword: PASSWORD,
    address: 'Test Road', state: 'Maharashtra', district: 'Amravati', village: 'Testgaon', pinCode: '444601',
  });
  if (reg.status === 201) return reg.data.token;
  return (await call('POST', '/auth/login', { identifier: mobile, password: PASSWORD })).data.token;
}

async function cleanup(centreId, staffBefore) {
  const users = await User.find({ mobile: /^71000000\d\d$/ }).select('_id').lean();
  const ids = users.map((u) => u._id);
  const bks = await Booking.find({ farmer: { $in: ids } }).lean();
  await QueueEntry.deleteMany({ booking: { $in: bks.map((b) => b._id) } });
  await FarmerToken.deleteMany({ farmer: { $in: ids } });
  for (const b of bks) await ProcurementSlot.updateOne({ _id: b.slot, bookedCount: { $gt: 0 } }, { $inc: { bookedCount: -1 } });
  await Booking.deleteMany({ farmer: { $in: ids } });
  await FarmerProfile.deleteMany({ user: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  await WeighingMachine.updateMany({ centre: centreId }, { status: 'operational', $unset: { breakdownReason: 1 } });
  if (staffBefore) await StaffAvailability.replaceOne({ centre: centreId }, staffBefore);
  else await StaffAvailability.deleteOne({ centre: centreId });
  await call('POST', '/officer/recalculate', { centreId: String(centreId) }, officerToken);
}

let officerToken;

async function main() {
  await connectDB();
  const centre = await ProcurementCentre.findOne({ code: 'DEMO-AMR-01' });
  if (!centre) throw new Error('Run npm run seed:centres first');
  const cid = String(centre._id);
  const staffBefore = await StaffAvailability.findOne({ centre: centre._id }).lean();

  const login = await call('POST', '/auth/officer/login', { identifier: 'officer@kisansync.demo', password: 'Officer@12345' });
  officerToken = login.data.token;
  await cleanup(centre._id, staffBefore); // leftovers from an interrupted run

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const nowIST = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
   const slotsRes = await call('GET', `/centres/${cid}/slots?date=${today}`, null, await farmerToken(1));
  console.log('Slots status:', slotsRes.status, 'count:', (slotsRes.data.slots || []).length, slotsRes.data.message || '');
  const slot = [...(slotsRes.data.slots || [])].reverse().find((s) => s.bookable);
  if (!slot) {
    console.log(`No bookable slot left today (IST time ${nowIST}).`);
    console.log('Slots returned:', JSON.stringify(slotsRes.data.slots || [], null, 1));
    process.exit(1);
  }

  // Three farmers book the same slot, in order
  const tokens = [];
  const bookingIds = [];
  for (let i = 1; i <= 3; i++) {
    tokens.push(await farmerToken(i));
    const b = await call('POST', '/bookings', {
      centreId: cid, date: today, startTime: slot.startTime, crop: 'Wheat', variety: 'Lokwan',
      expectedQuantity: 20, season: 'rabi',
    }, tokens[i - 1]);
    if (b.status !== 201) throw new Error(`Booking ${i} failed: ${b.status} ${JSON.stringify(b.data)}`);
    bookingIds.push(b.data.booking.id);
  }

  const wait = async (i) => (await call('GET', `/bookings/${bookingIds[i]}`, null, tokens[i])).data.queue;
  const off = (m, p, b) => call(m, `/officer${p}`, b, officerToken);

  const q0 = await wait(2);
  check('New bookings get a numeric estimate', q0.estimatedWaitMinutes !== null && q0.estimateStatus === 'ok');

  // Mark all three arrived
  for (const id of bookingIds) await off('PUT', `/bookings/${id}/arrival`);
  const queue = (await off('GET', `/queue?centreId=${cid}&date=${today}`)).data.entries.filter((e) => bookingIds.includes(String(e.bookingRef)));
  check('Queue lists the 3 test farmers in booking order', queue.length === 3 && queue[0].position < queue[1].position);

  // Fair ordering: the third farmer cannot start first
  const jump = await off('PUT', `/queue/${queue[2].id}/status`, { action: 'start' });
  check('Queue jumping is refused (409)', jump.status === 409);

  const callRes = await off('PUT', '/queue/call-next', { centreId: cid });
  check('Call next picks the first farmer', callRes.status === 200 && callRes.data.entry.id === queue[0].id);
  const start = await off('PUT', `/queue/${queue[0].id}/status`, { action: 'start' });
  check('First farmer can start processing', start.status === 200 && start.data.entry.status === 'processing');

  // Breakdown: capacity falls from 3 servers to 1, wait for farmer 3 must rise
  const before = (await wait(2)).estimatedWaitMinutes;
  const machines = (await off('GET', `/machines?centreId=${cid}`)).data.machines;
  for (const m of machines.slice(0, 2)) {
    await off('PUT', `/machines/${m._id}`, { status: 'unavailable', breakdownReason: 'Test breakdown' });
  }
  const afterBreak = await wait(2);
  check('Wait rises when machines break down', afterBreak.estimatedWaitMinutes > before);

  // No machines: no misleading estimate
  await off('PUT', `/machines/${machines[2]._id}`, { status: 'unavailable', breakdownReason: 'Test breakdown' });
  const none = await wait(2);
  check('Zero machines gives no estimate', none.estimatedWaitMinutes === null && none.estimateStatus === 'unavailable');
  const blocked = await off('PUT', `/queue/${queue[1].id}/status`, { action: 'start' });
  check('Cannot start with no machines (409)', blocked.status === 409);

  // Restore and complete
  for (const m of machines) await off('PUT', `/machines/${m._id}`, { status: 'operational' });
  const restored = await wait(2);
  check('Estimate returns after machines are restored', restored.estimatedWaitMinutes !== null);

  const done = await off('PUT', `/queue/${queue[0].id}/status`, { action: 'complete' });
  check('Complete works', done.status === 200 && done.data.entry.status === 'completed');
  const bk = await call('GET', `/bookings/${bookingIds[0]}`, null, tokens[0]);
  check('Farmer sees completed status', bk.data.booking.status === 'completed');

  // Another officer's centre is off limits
  const pune = await ProcurementCentre.findOne({ code: 'DEMO-PNE-01' });
  const forbidden = await off('GET', `/dashboard?centreId=${pune._id}`);
  check('Unassigned centre is forbidden (403)', forbidden.status === 403);

  await cleanup(centre._id, staffBefore);
  console.log('Test data cleaned up.');
  const failed = results.filter((r) => !r).length;
  console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
  await mongoose.disconnect();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (err) => {
  console.error('Test failed to run:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
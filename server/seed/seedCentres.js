import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import {
  User,
  ProcurementCentre,
  WeighingMachine,
  OfficerCentreAssignment,
} from '../src/models/index.js';

// DEMO DATA ONLY. Names, addresses and coordinates are approximate sample
// values for demonstration. They are not real government centres.
const DEMO_CENTRES = [
  { code: 'DEMO-AMR-01', name: 'Demo Procurement Centre - Amravati', district: 'Amravati', address: 'Demo Market Yard, Amravati', lat: 20.9374, lng: 77.7796, capacity: 120, machines: 3 },
  { code: 'DEMO-ACH-01', name: 'Demo Procurement Centre - Achalpur', district: 'Amravati', address: 'Demo Market Yard, Achalpur', lat: 21.2570, lng: 77.5100, capacity: 80, machines: 2, brokenMachines: 1 },
  { code: 'DEMO-AKL-01', name: 'Demo Procurement Centre - Akola', district: 'Akola', address: 'Demo Market Yard, Akola', lat: 20.7002, lng: 77.0082, capacity: 100, machines: 2 },
  { code: 'DEMO-NGP-01', name: 'Demo Procurement Centre - Nagpur', district: 'Nagpur', address: 'Demo Market Yard, Nagpur', lat: 21.1458, lng: 79.0882, capacity: 150, machines: 4 },
  { code: 'DEMO-AHM-01', name: 'Demo Procurement Centre - Ahmednagar', district: 'Ahmednagar', address: 'Demo Market Yard, Ahmednagar', lat: 19.0948, lng: 74.7480, capacity: 90, machines: 2 },
  { code: 'DEMO-NSK-01', name: 'Demo Procurement Centre - Nashik', district: 'Nashik', address: 'Demo Market Yard, Nashik', lat: 19.9975, lng: 73.7898, capacity: 110, machines: 3 },
  { code: 'DEMO-PNE-01', name: 'Demo Procurement Centre - Pune', district: 'Pune', address: 'Demo Market Yard, Pune', lat: 18.5204, lng: 73.8567, capacity: 130, machines: 3, closed: true },
];

async function seed() {
  await connectDB();

  for (const c of DEMO_CENTRES) {
    const centre = await ProcurementCentre.findOneAndUpdate(
      { code: c.code },
      {
        name: c.name,
        code: c.code,
        address: c.address,
        district: c.district,
        state: 'Maharashtra',
        location: { type: 'Point', coordinates: [c.lng, c.lat] },
        contactPhone: '0000000000',
        workingHours: { open: '09:00', close: '17:00' },
        dailyCapacity: c.capacity,
        avgProcessingMinutes: 10,
        status: c.closed ? 'closed' : 'operational',
        closureReason: c.closed ? 'Demo: temporarily closed for maintenance' : undefined,
        isActive: true,
        isDemo: true,
        lastAvailabilityUpdate: new Date(),
      },
      
      
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    for (let i = 1; i <= c.machines; i++) {
      const broken = i <= (c.brokenMachines || 0);
      await WeighingMachine.updateOne(
        { centre: centre._id, machineCode: `M${i}` },
        {
          $set: {
            name: `Weighing Machine ${i}`,
            status: broken ? 'unavailable' : 'operational',
            breakdownReason: broken ? 'Demo: sensor fault' : undefined,
            statusUpdatedAt: new Date(),
          },
        },
        { upsert: true, runValidators: true }
      );
    }
    console.log(`Seeded ${c.code}`);
  }

  // Assign the demo officer to the Amravati demo centre
  const officer = await User.findOne({ email: 'officer@kisansync.demo' });
  const amravati = await ProcurementCentre.findOne({ code: 'DEMO-AMR-01' });
  if (officer && amravati) {
    await OfficerCentreAssignment.updateOne(
      { officer: officer._id, centre: amravati._id },
      { $set: { isActive: true } },
      { upsert: true }
    );
    console.log('Assigned demo officer to DEMO-AMR-01');
  } else {
    console.log('Demo officer not found. Run "npm run seed:users" first, then re-run this seed.');
  }

  await mongoose.disconnect();
  console.log('Centre seeding finished');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
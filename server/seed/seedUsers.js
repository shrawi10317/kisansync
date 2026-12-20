import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import { User, OfficerProfile } from '../src/models/index.js';

// DEVELOPMENT-ONLY DEMO ACCOUNTS. Do not use these credentials anywhere real.
const DEMO_ADMIN = {
  name: 'Demo Admin',
  email: 'admin@kisansync.demo',
  password: 'Admin@12345',
  role: 'admin',
};

const DEMO_OFFICER = {
  name: 'Demo Officer',
  email: 'officer@kisansync.demo',
  mobile: '9000000001',
  password: 'Officer@12345',
  role: 'officer',
  employeeId: 'DEMO-OFF-001',
};

async function seed() {
  await connectDB();

  const existingAdmin = await User.findOne({ email: DEMO_ADMIN.email });
  if (existingAdmin) {
    console.log('Demo admin already exists, skipping');
  } else {
    await User.create(DEMO_ADMIN);
    console.log(`Created demo admin: ${DEMO_ADMIN.email}`);
  }

  let officer = await User.findOne({ email: DEMO_OFFICER.email });
  if (officer) {
    console.log('Demo officer already exists, skipping');
  } else {
    const { employeeId, ...userFields } = DEMO_OFFICER;
    officer = await User.create(userFields);
    await OfficerProfile.create({ user: officer._id, employeeId });
    console.log(`Created demo officer: ${DEMO_OFFICER.email}`);
  }

  await mongoose.disconnect();
  console.log('Seeding finished');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
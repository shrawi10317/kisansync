import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import { CropCategory } from '../src/models/index.js';

// Demo crop categories. Quantity limits are sample values for the prototype.
const CROPS = [
  { name: 'Wheat', varieties: ['Lokwan', 'Sharbati', 'HD-2189'], season: 'rabi', minQuantity: 1, maxQuantity: 500 },
  { name: 'Paddy', varieties: ['Basmati', 'IR-64', 'Swarna'], season: 'kharif', minQuantity: 1, maxQuantity: 500 },
  { name: 'Soybean', varieties: ['JS-335', 'JS-9560'], season: 'kharif', minQuantity: 1, maxQuantity: 300 },
  { name: 'Cotton', varieties: ['Bt Cotton'], season: 'kharif', minQuantity: 1, maxQuantity: 300 },
  { name: 'Gram (Chana)', varieties: ['Desi', 'Kabuli'], season: 'rabi', minQuantity: 1, maxQuantity: 300 },
  { name: 'Tur (Arhar)', varieties: [], season: 'kharif', minQuantity: 1, maxQuantity: 200 },
];

async function seed() {
  await connectDB();
  for (const c of CROPS) {
    await CropCategory.updateOne({ name: c.name }, { $set: { ...c, unit: 'quintal', isActive: true } }, { upsert: true });
    console.log(`Seeded crop: ${c.name}`);
  }
  await mongoose.disconnect();
  console.log('Crop seeding finished');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
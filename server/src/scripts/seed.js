import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';

const DEMO_USERS = [
  {
    name: 'Ramesh Patil',
    email: 'farmer@farmez.demo',
    phone: '9876543210',
    password: 'Farmer@1234',
    role: 'farmer',
    location: {
      district: 'Nashik',
      state: 'Maharashtra',
    },
    landSizeAcres: 12.5,
    preferredLanguage: 'mr',
  },
  {
    name: 'Ananya Deshmukh',
    email: 'buyer@farmez.demo',
    phone: '9876543211',
    password: 'Buyer@1234',
    role: 'buyer',
    location: {
      district: 'Pune',
      state: 'Maharashtra',
    },
    landSizeAcres: 0,
    preferredLanguage: 'en',
  },
  {
    name: 'Vikram Kulkarni',
    email: 'admin@farmez.demo',
    phone: '9876543212',
    password: 'Admin@1234',
    role: 'admin',
    location: {
      district: 'Nagpur',
      state: 'Maharashtra',
    },
    landSizeAcres: 0,
    preferredLanguage: 'hi',
  },
];

const seed = async () => {
  await connectDB();

  let createdCount = 0;
  let updatedCount = 0;

  for (const demo of DEMO_USERS) {
    const existing = await User.findOne({ email: demo.email }).select('+password');

    if (!existing) {
      await User.create(demo);
      createdCount += 1;
      console.log(`[seed] Created ${demo.role}: ${demo.email}`);
    } else {
      existing.name = demo.name;
      existing.phone = demo.phone;
      existing.role = demo.role;
      existing.location = demo.location;
      existing.landSizeAcres = demo.landSizeAcres;
      existing.preferredLanguage = demo.preferredLanguage;
      existing.isActive = true;
      await existing.save();
      updatedCount += 1;
      console.log(`[seed] Updated ${demo.role}: ${demo.email} (password preserved)`);
    }
  }

  console.log(
    `[seed] Complete — ${createdCount} created, ${updatedCount} updated.`
  );
  console.log('[seed] Demo credentials:');
  console.log('  Farmer : farmer@farmez.demo / Farmer@1234');
  console.log('  Buyer  : buyer@farmez.demo  / Buyer@1234');
  console.log('  Admin  : admin@farmez.demo  / Admin@1234');
};

seed()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

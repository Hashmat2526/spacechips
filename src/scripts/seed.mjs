// Run with: node src/scripts/seed.mjs
// Or via API: POST /api/seed

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/spacechips';

const users = [
  {
    name: 'Hashmat Ali',
    email: 'hashmat@spacechips.com',
    password: 'admin123',
    role: 'admin',
  },
  {
    name: 'Fazan Siddiq',
    email: 'fazan@spacechips.com',
    password: 'user123',
    role: 'user',
  },
  {
    name: 'Tahir Ejaz',
    email: 'tahir@spacechips.com',
    password: 'user123',
    role: 'user',
  },
  {
    name: 'Ammir Ejaz',
    email: 'ammir@spacechips.com',
    password: 'user123',
    role: 'user',
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const UserModel = mongoose.models.User || mongoose.model('User', new mongoose.Schema({
      name: String,
      email: { type: String, unique: true },
      password: String,
      role: { type: String, default: 'user' },
      avatar: String,
      isActive: { type: Boolean, default: true },
    }, { timestamps: true }));

    for (const user of users) {
      const existing = await UserModel.findOne({ email: user.email });
      if (existing) {
        console.log(`User ${user.email} already exists, skipping...`);
        continue;
      }
      const hashed = await bcrypt.hash(user.password, 12);
      await UserModel.create({ ...user, password: hashed });
      console.log(`Created user: ${user.name} (${user.email})`);
    }

    console.log('\nSeed complete! Login credentials:');
    console.log('================================');
    users.forEach((u) => {
      console.log(`${u.name}: ${u.email} / ${u.password}`);
    });

    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();

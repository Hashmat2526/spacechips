import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';

const seedUsers = [
  { name: 'Hashmat Ali', email: 'hashmat@spacechips.com', password: 'admin123', role: 'admin' as const },
  { name: 'Fazan Siddiq', email: 'fazan@spacechips.com', password: 'user123', role: 'user' as const },
  { name: 'Tahir Ejaz', email: 'tahir@spacechips.com', password: 'user123', role: 'user' as const },
  { name: 'Ammir Ejaz', email: 'ammir@spacechips.com', password: 'user123', role: 'user' as const },
];

export async function POST() {
  try {
    await connectDB();
    const results = [];

    for (const userData of seedUsers) {
      const existing = await User.findOne({ email: userData.email });
      if (existing) {
        results.push({ email: userData.email, status: 'exists' });
        continue;
      }
      const hashed = await bcrypt.hash(userData.password, 12);
      await User.create({ ...userData, password: hashed });
      results.push({ email: userData.email, status: 'created' });
    }

    return NextResponse.json({
      success: true,
      message: 'Seed complete',
      results,
      credentials: seedUsers.map((u) => ({
        name: u.name,
        email: u.email,
        password: u.password,
        role: u.role,
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Seed failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const rooms = await Room.find({ members: auth.userId, isArchived: false })
      .populate('members', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ lastMessageAt: -1, createdAt: -1 });

    return NextResponse.json({ success: true, data: rooms });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    await connectDB();

    const members = [...new Set([auth.userId, ...(body.members || [])])];

    const room = await Room.create({
      ...body,
      members,
      createdBy: auth.userId,
    });

    const populated = await Room.findById(room._id)
      .populate('members', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

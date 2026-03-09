import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const room = await Room.findById(id)
      .populate('members', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    if (!room) {
      return NextResponse.json({ success: false, error: 'Room not found' }, { status: 404 });
    }

    const isMember = room.members.some((m: { _id: { toString: () => string } }) => m._id.toString() === auth.userId);
    if (!isMember) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: room });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    await connectDB();

    const room = await Room.findByIdAndUpdate(id, body, { new: true })
      .populate('members', 'name email avatar');

    return NextResponse.json({ success: true, data: room });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Message from '@/models/Message';
import Room from '@/models/Room';
import { getAuthUserFromRequest } from '@/lib/auth';

// Shared access check
async function checkRoomAccess(roomId: string, userId: string) {
  const room = await Room.findById(roomId);
  if (!room) return false;
  return room.members.some((m: { toString: () => string }) => m.toString() === userId);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    await connectDB();

    // Access check: must be a room member
    const hasAccess = await checkRoomAccess(id, auth.userId);
    if (!hasAccess) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    const messages = await Message.find({ room: id })
      .populate('sender', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Message.countDocuments({ room: id });

    return NextResponse.json({
      success: true,
      data: messages.reverse(),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    await connectDB();

    // Access check: must be a room member
    const hasAccess = await checkRoomAccess(id, auth.userId);
    if (!hasAccess) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    const message = await Message.create({
      room: id,
      sender: auth.userId,
      content: body.content,
      type: body.type || 'text',
      attachments: body.attachments || [],
      readBy: [auth.userId],
    });

    await Room.findByIdAndUpdate(id, { lastMessageAt: new Date() });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email avatar');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

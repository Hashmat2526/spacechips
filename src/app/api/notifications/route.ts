import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Notification from '@/models/Notification';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const unreadOnly = searchParams.get('unread') === 'true';
    const limit = parseInt(searchParams.get('limit') || '30');

    await connectDB();

    const filter: Record<string, unknown> = { recipient: auth.userId };
    if (unreadOnly) filter.read = false;

    const notifications = await Notification.find(filter)
      .populate('sender', 'name email avatar')
      .populate('meeting', 'title date startTime')
      .sort({ createdAt: -1 })
      .limit(limit);

    const unreadCount = await Notification.countDocuments({ recipient: auth.userId, read: false });

    return NextResponse.json({ success: true, data: notifications, unreadCount });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    await connectDB();

    if (body._action === 'mark_read' && body.notificationId) {
      await Notification.findOneAndUpdate(
        { _id: body.notificationId, recipient: auth.userId },
        { read: true, readAt: new Date() }
      );
    } else if (body._action === 'mark_all_read') {
      await Notification.updateMany(
        { recipient: auth.userId, read: false },
        { read: true, readAt: new Date() }
      );
    } else if (body._action === 'clear_all') {
      await Notification.deleteMany({ recipient: auth.userId });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

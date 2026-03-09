import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Meeting from '@/models/Meeting';
import Notification from '@/models/Notification';
import { getAuthUserFromRequest } from '@/lib/auth';
import { sendNotifications, formatMeetingTime } from '@/lib/notifications';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const meeting = await Meeting.findById(id)
      .populate('organizer', 'name email avatar')
      .populate('attendees.user', 'name email avatar')
      .populate('project', 'name color');

    if (!meeting) {
      return NextResponse.json({ success: false, error: 'Meeting not found' }, { status: 404 });
    }

    // Check access: must be organizer or attendee
    const isOrganizer = meeting.organizer._id.toString() === auth.userId;
    const isAttendee = meeting.attendees.some((a: { user: { _id: { toString: () => string } } }) => 
      a.user._id.toString() === auth.userId
    );

    if (!isOrganizer && !isAttendee) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    // Get upcoming recurring instances if this is a parent
    let upcomingInstances: typeof meeting[] = [];
    if (!meeting.recurringParent) {
      upcomingInstances = await Meeting.find({
        recurringParent: id,
        date: { $gte: new Date() },
      })
        .sort({ date: 1 })
        .limit(10)
        .populate('attendees.user', 'name email avatar');
    }

    return NextResponse.json({
      success: true,
      data: {
        ...meeting.toObject(),
        isOrganizer,
        upcomingInstances,
      },
    });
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

    const existing = await Meeting.findById(id);
    if (!existing) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    const action = body._action;
    delete body._action;

    switch (action) {
      // ── RSVP ──
      case 'rsvp': {
        const newStatus = body.status; // accepted | declined | tentative
        await Meeting.findOneAndUpdate(
          { _id: id, 'attendees.user': auth.userId },
          {
            $set: {
              'attendees.$.status': newStatus,
              'attendees.$.respondedAt': new Date(),
            },
          }
        );

        // Notify organizer of RSVP
        const statusLabels: Record<string, string> = { accepted: 'accepted', declined: 'declined', tentative: 'is tentative for' };
        await sendNotifications({
          recipientIds: [existing.organizer.toString()],
          type: 'rsvp_update',
          title: `RSVP: ${existing.title}`,
          message: `${auth.name} ${statusLabels[newStatus] || 'responded to'} "${existing.title}"`,
          meetingId: id,
          senderId: auth.userId,
          actionUrl: `/meetings/${id}`,
        });

        const updated = await Meeting.findById(id)
          .populate('organizer', 'name email avatar')
          .populate('attendees.user', 'name email avatar');
        return NextResponse.json({ success: true, data: updated });
      }

      // ── Add attendee ──
      case 'add_attendee': {
        await Meeting.findByIdAndUpdate(id, {
          $addToSet: {
            attendees: { user: body.userId, status: 'pending' },
          },
        });

        // Notify new attendee
        const timeStr = formatMeetingTime(existing.date, existing.startTime, existing.endTime);
        await sendNotifications({
          recipientIds: [body.userId],
          type: 'meeting_invite',
          title: `Meeting Invite: ${existing.title}`,
          message: `${auth.name} invited you to "${existing.title}" on ${timeStr}. Please RSVP.`,
          meetingId: id,
          senderId: auth.userId,
          actionUrl: `/meetings/${id}`,
        });

        const updated = await Meeting.findById(id)
          .populate('organizer', 'name email avatar')
          .populate('attendees.user', 'name email avatar');
        return NextResponse.json({ success: true, data: updated });
      }

      // ── Remove attendee ──
      case 'remove_attendee': {
        await Meeting.findByIdAndUpdate(id, {
          $pull: { attendees: { user: body.userId } },
        });

        await sendNotifications({
          recipientIds: [body.userId],
          type: 'meeting_cancelled',
          title: `Removed from: ${existing.title}`,
          message: `You've been removed from "${existing.title}" by ${auth.name}.`,
          meetingId: id,
          senderId: auth.userId,
        });

        const updated = await Meeting.findById(id)
          .populate('organizer', 'name email avatar')
          .populate('attendees.user', 'name email avatar');
        return NextResponse.json({ success: true, data: updated });
      }

      // ── Send alert/reminder to all attendees ──
      case 'send_alert': {
        const attendeeIds = existing.attendees
          .map((a) => a.user.toString())
          .filter((uid) => uid !== auth.userId);

        const timeStr = formatMeetingTime(existing.date, existing.startTime, existing.endTime);
        await sendNotifications({
          recipientIds: attendeeIds,
          type: 'meeting_reminder',
          title: body.alertTitle || `Reminder: ${existing.title}`,
          message: body.alertMessage || `Reminder: "${existing.title}" is on ${timeStr}. ${body.customMessage || ''}`,
          meetingId: id,
          senderId: auth.userId,
          actionUrl: `/meetings/${id}`,
        });

        return NextResponse.json({ success: true, message: `Alert sent to ${attendeeIds.length} attendee(s)` });
      }

      // ── Cancel meeting ──
      case 'cancel': {
        await Meeting.findByIdAndUpdate(id, { status: 'cancelled' });

        // Also cancel recurring instances
        if (!existing.recurringParent) {
          await Meeting.updateMany(
            { recurringParent: id },
            { status: 'cancelled' }
          );
        }

        const attendeeIds = existing.attendees
          .map((a) => a.user.toString())
          .filter((uid) => uid !== auth.userId);

        await sendNotifications({
          recipientIds: attendeeIds,
          type: 'meeting_cancelled',
          title: `Cancelled: ${existing.title}`,
          message: `"${existing.title}" has been cancelled by ${auth.name}.`,
          meetingId: id,
          senderId: auth.userId,
          actionUrl: `/meetings/${id}`,
        });

        const updated = await Meeting.findById(id)
          .populate('organizer', 'name email avatar')
          .populate('attendees.user', 'name email avatar');
        return NextResponse.json({ success: true, data: updated });
      }

      // ── Default: update meeting details ──
      default: {
        const meeting = await Meeting.findByIdAndUpdate(id, body, { new: true })
          .populate('organizer', 'name email avatar')
          .populate('attendees.user', 'name email avatar');

        // Notify attendees of changes
        if (body.date || body.startTime || body.endTime || body.location) {
          const attendeeIds = existing.attendees
            .map((a) => a.user.toString())
            .filter((uid) => uid !== auth.userId);

          if (attendeeIds.length > 0) {
            await sendNotifications({
              recipientIds: attendeeIds,
              type: 'meeting_updated',
              title: `Updated: ${existing.title}`,
              message: `"${existing.title}" has been updated by ${auth.name}. Please check the new details.`,
              meetingId: id,
              senderId: auth.userId,
              actionUrl: `/meetings/${id}`,
            });
          }
        }

        return NextResponse.json({ success: true, data: meeting });
      }
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const meeting = await Meeting.findById(id);
    if (!meeting) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    // Delete recurring instances
    await Meeting.deleteMany({ recurringParent: id });
    await Meeting.findByIdAndDelete(id);
    // Clean up notifications
    await Notification.deleteMany({ meeting: id });

    return NextResponse.json({ success: true, message: 'Meeting deleted' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

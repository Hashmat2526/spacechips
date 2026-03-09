import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Meeting from '@/models/Meeting';
import { getAuthUserFromRequest } from '@/lib/auth';
import { sendNotifications, formatMeetingTime } from '@/lib/notifications';

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const status = searchParams.get('status');

    await connectDB();

    const filter: Record<string, unknown> = {
      $or: [
        { organizer: auth.userId },
        { 'attendees.user': auth.userId },
      ],
    };

    if (projectId) filter.project = projectId;
    if (status) filter.status = status;
    if (from || to) {
      filter.date = {};
      if (from) (filter.date as Record<string, unknown>).$gte = new Date(from);
      if (to) (filter.date as Record<string, unknown>).$lte = new Date(to);
    }

    const meetings = await Meeting.find(filter)
      .populate('organizer', 'name email avatar')
      .populate('attendees.user', 'name email avatar')
      .populate('project', 'name color')
      .sort({ date: 1, startTime: 1 });

    return NextResponse.json({ success: true, data: meetings });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

// Helper: generate recurring meeting dates
function generateRecurringDates(startDate: Date, recurrence: {
  type: string; interval?: number; daysOfWeek?: number[]; endDate?: string; endAfter?: number;
}): Date[] {
  const dates: Date[] = [];
  const maxOccurrences = recurrence.endAfter || 52; // default max 1 year of weekly
  const endDate = recurrence.endDate ? new Date(recurrence.endDate) : null;

  let current = new Date(startDate);
  // Skip the first date (already created as the original)

  for (let i = 1; i < maxOccurrences; i++) {
    switch (recurrence.type) {
      case 'daily':
        current = new Date(current);
        current.setDate(current.getDate() + (recurrence.interval || 1));
        break;
      case 'weekly':
        current = new Date(current);
        current.setDate(current.getDate() + 7 * (recurrence.interval || 1));
        break;
      case 'biweekly':
        current = new Date(current);
        current.setDate(current.getDate() + 14);
        break;
      case 'monthly':
        current = new Date(current);
        current.setMonth(current.getMonth() + (recurrence.interval || 1));
        break;
      case 'custom':
        // For custom with daysOfWeek, advance day by day until next matching day
        if (recurrence.daysOfWeek && recurrence.daysOfWeek.length > 0) {
          let found = false;
          const tempDate = new Date(current);
          for (let d = 1; d <= 7; d++) {
            tempDate.setDate(tempDate.getDate() + 1);
            if (recurrence.daysOfWeek.includes(tempDate.getDay())) {
              current = new Date(tempDate);
              found = true;
              break;
            }
          }
          if (!found) {
            current = new Date(current);
            current.setDate(current.getDate() + 7);
          }
        } else {
          current = new Date(current);
          current.setDate(current.getDate() + (recurrence.interval || 7));
        }
        break;
      default:
        return dates;
    }

    if (endDate && current > endDate) break;
    dates.push(new Date(current));
  }

  return dates;
}

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    await connectDB();

    // Build attendees array with pending status
    const attendeeIds: string[] = body.attendees || [];
    const attendees = attendeeIds.map((userId: string) => ({
      user: userId,
      status: userId === auth.userId ? 'accepted' : 'pending',
    }));

    // Ensure organizer is in attendees
    if (!attendeeIds.includes(auth.userId)) {
      attendees.unshift({ user: auth.userId, status: 'accepted' });
    }

    // Create the main meeting
    const meeting = await Meeting.create({
      title: body.title,
      description: body.description,
      date: new Date(body.date),
      startTime: body.startTime,
      endTime: body.endTime,
      timezone: body.timezone || 'Europe/London',
      location: body.location,
      meetingLink: body.meetingLink,
      project: body.project || undefined,
      organizer: auth.userId,
      attendees,
      recurrence: body.recurrence || { type: 'none' },
      color: body.color || '#4c6ef5',
      agenda: body.agenda,
      reminderMinutes: body.reminderMinutes || [15],
    });

    // Generate recurring instances
    if (body.recurrence && body.recurrence.type !== 'none') {
      const recurDates = generateRecurringDates(new Date(body.date), body.recurrence);
      if (recurDates.length > 0) {
        const recurringMeetings = recurDates.map((d) => ({
          title: body.title,
          description: body.description,
          date: d,
          startTime: body.startTime,
          endTime: body.endTime,
          timezone: body.timezone || 'Europe/London',
          location: body.location,
          meetingLink: body.meetingLink,
          project: body.project || undefined,
          organizer: auth.userId,
          attendees: attendees.map((a) => ({ ...a, status: a.user === auth.userId ? 'accepted' : 'pending' })),
          recurrence: body.recurrence,
          recurringParent: meeting._id,
          color: body.color || '#4c6ef5',
          agenda: body.agenda,
          reminderMinutes: body.reminderMinutes || [15],
        }));
        await Meeting.insertMany(recurringMeetings);
      }
    }

    // Send notifications to all attendees (except organizer)
    const otherAttendees = attendeeIds.filter((id) => id !== auth.userId);
    if (otherAttendees.length > 0) {
      const timeStr = formatMeetingTime(body.date, body.startTime, body.endTime);
      await sendNotifications({
        recipientIds: otherAttendees,
        type: 'meeting_invite',
        title: `Meeting Invite: ${body.title}`,
        message: `${auth.name} invited you to "${body.title}" on ${timeStr}. Please RSVP.`,
        meetingId: meeting._id.toString(),
        senderId: auth.userId,
        actionUrl: `/meetings/${meeting._id}`,
      });
    }

    const populated = await Meeting.findById(meeting._id)
      .populate('organizer', 'name email avatar')
      .populate('attendees.user', 'name email avatar')
      .populate('project', 'name color');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

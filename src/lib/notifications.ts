import Notification from '@/models/Notification';
import mongoose from 'mongoose';

interface SendNotificationParams {
  recipientIds: string[];
  type: 'meeting_invite' | 'meeting_updated' | 'meeting_cancelled' | 'meeting_reminder' | 'rsvp_update' | 'general';
  title: string;
  message: string;
  meetingId?: string;
  projectId?: string;
  senderId?: string;
  actionUrl?: string;
}

export async function sendNotifications(params: SendNotificationParams) {
  const notifications = params.recipientIds.map((recipientId) => ({
    recipient: new mongoose.Types.ObjectId(recipientId),
    type: params.type,
    title: params.title,
    message: params.message,
    meeting: params.meetingId ? new mongoose.Types.ObjectId(params.meetingId) : undefined,
    project: params.projectId ? new mongoose.Types.ObjectId(params.projectId) : undefined,
    sender: params.senderId ? new mongoose.Types.ObjectId(params.senderId) : undefined,
    actionUrl: params.actionUrl,
    read: false,
  }));

  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }

  return notifications.length;
}

export function formatMeetingTime(date: Date | string, startTime: string, endTime: string): string {
  const d = new Date(date);
  const dayStr = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return `${dayStr}, ${startTime} – ${endTime}`;
}

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttendee {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  status: 'pending' | 'accepted' | 'declined' | 'tentative';
  respondedAt?: Date;
}

export interface IRecurrence {
  type: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
  interval?: number;        // every N days/weeks/months
  daysOfWeek?: number[];    // 0=Sun, 1=Mon ... for weekly
  endDate?: Date;           // when recurrence stops
  endAfter?: number;        // stop after N occurrences
}

export interface IMeeting extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  date: Date;
  startTime: string;        // "14:00"
  endTime: string;           // "15:00"
  timezone: string;
  location?: string;         // physical or virtual
  meetingLink?: string;      // Zoom/Teams/Google Meet link
  project?: mongoose.Types.ObjectId;
  room?: mongoose.Types.ObjectId;
  organizer: mongoose.Types.ObjectId;
  attendees: IAttendee[];
  recurrence: IRecurrence;
  recurringParent?: mongoose.Types.ObjectId;  // links to original meeting for series
  color: string;
  agenda?: string;
  notes?: string;
  attachments: {
    filename: string;
    originalName: string;
    path: string;
    size: number;
  }[];
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  reminderMinutes: number[];  // e.g., [15, 60] = 15min and 1hr before
  createdAt: Date;
  updatedAt: Date;
}

const AttendeeSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'declined', 'tentative'], 
    default: 'pending' 
  },
  respondedAt: { type: Date },
});

const RecurrenceSchema = new Schema({
  type: { 
    type: String, 
    enum: ['none', 'daily', 'weekly', 'biweekly', 'monthly', 'custom'], 
    default: 'none' 
  },
  interval: { type: Number, default: 1 },
  daysOfWeek: [{ type: Number }],
  endDate: { type: Date },
  endAfter: { type: Number },
}, { _id: false });

const MeetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    timezone: { type: String, default: 'Europe/London' },
    location: { type: String, trim: true },
    meetingLink: { type: String, trim: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    room: { type: Schema.Types.ObjectId, ref: 'Room' },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    attendees: [AttendeeSchema],
    recurrence: { type: RecurrenceSchema, default: { type: 'none' } },
    recurringParent: { type: Schema.Types.ObjectId, ref: 'Meeting' },
    color: { type: String, default: '#4c6ef5' },
    agenda: { type: String, trim: true },
    notes: { type: String, trim: true },
    attachments: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
    }],
    status: { 
      type: String, 
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'], 
      default: 'scheduled' 
    },
    reminderMinutes: { type: [Number], default: [15] },
  },
  { timestamps: true }
);

MeetingSchema.index({ date: 1 });
MeetingSchema.index({ organizer: 1 });
MeetingSchema.index({ 'attendees.user': 1 });
MeetingSchema.index({ project: 1 });
MeetingSchema.index({ recurringParent: 1 });

const Meeting: Model<IMeeting> =
  mongoose.models.Meeting || mongoose.model<IMeeting>('Meeting', MeetingSchema);
export default Meeting;

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  type: 'meeting_invite' | 'meeting_updated' | 'meeting_cancelled' | 'meeting_reminder' | 'rsvp_update' | 'general';
  title: string;
  message: string;
  meeting?: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  sender?: mongoose.Types.ObjectId;
  read: boolean;
  readAt?: Date;
  actionUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['meeting_invite', 'meeting_updated', 'meeting_cancelled', 'meeting_reminder', 'rsvp_update', 'general'],
      default: 'general',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    meeting: { type: Schema.Types.ObjectId, ref: 'Meeting' },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    read: { type: Boolean, default: false },
    readAt: { type: Date },
    actionUrl: { type: String },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
export default Notification;

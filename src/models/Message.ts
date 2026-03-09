import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMessage extends Document {
  _id: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  type: 'text' | 'file' | 'system';
  attachments: {
    filename: string;
    originalName: string;
    path: string;
    mimetype: string;
    size: number;
  }[];
  readBy: mongoose.Types.ObjectId[];
  edited: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true },
    type: { type: String, enum: ['text', 'file', 'system'], default: 'text' },
    attachments: [
      {
        filename: String,
        originalName: String,
        path: String,
        mimetype: String,
        size: Number,
      },
    ],
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MessageSchema.index({ room: 1, createdAt: -1 });

const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);
export default Message;

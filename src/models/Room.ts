import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRoom extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  type: 'project' | 'department' | 'private' | 'general';
  members: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  department?: mongoose.Types.ObjectId;
  isArchived: boolean;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RoomSchema = new Schema<IRoom>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    type: {
      type: String,
      enum: ['project', 'department', 'private', 'general'],
      default: 'private',
    },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    department: { type: Schema.Types.ObjectId, ref: 'Department' },
    isArchived: { type: Boolean, default: false },
    lastMessageAt: { type: Date },
  },
  { timestamps: true }
);

RoomSchema.index({ members: 1 });
RoomSchema.index({ lastMessageAt: -1 });

const Room: Model<IRoom> =
  mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);
export default Room;

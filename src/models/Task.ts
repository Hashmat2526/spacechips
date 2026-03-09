import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IChecklistItem {
  _id: mongoose.Types.ObjectId;
  text: string;
  completed: boolean;
  completedBy?: mongoose.Types.ObjectId;
  completedAt?: Date;
}

export interface ITask extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  department: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  parentTask?: mongoose.Types.ObjectId;
  assignees: mongoose.Types.ObjectId[];
  createdBy: mongoose.Types.ObjectId;
  status: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: Date;
  startDate?: Date;
  labels: string[];
  checklist: IChecklistItem[];
  attachments: {
    _id: mongoose.Types.ObjectId;
    filename: string;
    originalName: string;
    mimetype: string;
    size: number;
    path: string;
    uploadedBy: mongoose.Types.ObjectId;
    uploadedAt: Date;
  }[];
  order: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChecklistItemSchema = new Schema({
  text: { type: String, required: true },
  completed: { type: Boolean, default: false },
  completedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  completedAt: { type: Date },
});

const AttachmentSchema = new Schema({
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimetype: { type: String, required: true },
  size: { type: Number, required: true },
  path: { type: String, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const TaskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    parentTask: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
    assignees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      default: 'todo',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    dueDate: { type: Date },
    startDate: { type: Date },
    labels: [{ type: String, trim: true }],
    checklist: [ChecklistItemSchema],
    attachments: [AttachmentSchema],
    order: { type: Number, default: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

TaskSchema.index({ department: 1, status: 1, order: 1 });
TaskSchema.index({ project: 1 });
TaskSchema.index({ parentTask: 1 });
TaskSchema.index({ assignees: 1 });
TaskSchema.index({ dueDate: 1 });

const Task: Model<ITask> =
  mongoose.models.Task || mongoose.model<ITask>('Task', TaskSchema);
export default Task;

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBoardColumn {
  _id: mongoose.Types.ObjectId;
  key: string;
  label: string;
  color: string;
  bg: string;
  order: number;
}

export interface IDepartment extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  color: string;
  project: mongoose.Types.ObjectId;
  lead?: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  columns: IBoardColumn[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const BoardColumnSchema = new Schema({
  key: { type: String, required: true },
  label: { type: String, required: true },
  color: { type: String, required: true },
  bg: { type: String, required: true },
  order: { type: Number, default: 0 },
});

const DEFAULT_COLUMNS = [
  { key: 'backlog', label: 'Backlog', color: '#9ba3be', bg: '#f1f3f9', order: 0 },
  { key: 'todo', label: 'To Do', color: '#4263eb', bg: '#edf2ff', order: 1 },
  { key: 'in_progress', label: 'In Progress', color: '#087f5b', bg: '#e6fcf5', order: 2 },
  { key: 'review', label: 'Review', color: '#e67700', bg: '#fff9db', order: 3 },
  { key: 'done', label: 'Done', color: '#087f5b', bg: '#d3f9d8', order: 4 },
];

const DepartmentSchema = new Schema<IDepartment>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    color: { type: String, default: '#10b981' },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    lead: { type: Schema.Types.ObjectId, ref: 'User' },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    columns: { type: [BoardColumnSchema], default: DEFAULT_COLUMNS } as any,
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

DepartmentSchema.index({ project: 1, order: 1 });
DepartmentSchema.index({ members: 1 });

const Department: Model<IDepartment> =
  mongoose.models.Department || mongoose.model<IDepartment>('Department', DepartmentSchema);
export default Department;

export { DEFAULT_COLUMNS };

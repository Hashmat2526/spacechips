import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Department from '@/models/Department';
import Task from '@/models/Task';
import { getAuthUserFromRequest } from '@/lib/auth';

// Helper: check if user is a member of the department
async function checkAccess(deptId: string, userId: string) {
  const dept = await Department.findById(deptId);
  if (!dept) return { dept: null, hasAccess: false };
  const hasAccess = dept.members.some((m) => m.toString() === userId);
  return { dept, hasAccess };
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    // Access check
    const { hasAccess } = await checkAccess(id, auth.userId);
    if (!hasAccess) {
      return NextResponse.json({ success: false, error: 'You don\'t have access to this board' }, { status: 403 });
    }

    const department = await Department.findById(id)
      .populate('lead', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!department) {
      return NextResponse.json({ success: false, error: 'Department not found' }, { status: 404 });
    }

    const tasks = await Task.find({ department: id, parentTask: null })
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ order: 1 });

    return NextResponse.json({ success: true, data: { ...department.toObject(), tasks } });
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

    // Access check
    const { hasAccess } = await checkAccess(id, auth.userId);
    if (!hasAccess) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    // Handle specific sub-actions
    const action = body._action;
    delete body._action;

    switch (action) {
      // ── Column Management ──
      case 'add_column': {
        const dept = await Department.findById(id);
        if (!dept) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

        const maxOrder = dept.columns.length > 0
          ? Math.max(...dept.columns.map((c) => c.order)) + 1
          : 0;

        // Generate a unique key from label
        const key = body.label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '') + '_' + Date.now().toString(36);

        await Department.findByIdAndUpdate(id, {
          $push: {
            columns: {
              key,
              label: body.label,
              color: body.color || '#6b7394',
              bg: body.bg || '#f1f3f9',
              order: maxOrder,
            },
          },
        });

        const populated = await Department.findById(id)
          .populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      case 'update_column': {
        const updates: Record<string, unknown> = {};
        if (body.label) updates['columns.$.label'] = body.label;
        if (body.color) updates['columns.$.color'] = body.color;
        if (body.bg) updates['columns.$.bg'] = body.bg;
        if (typeof body.order === 'number') updates['columns.$.order'] = body.order;

        await Department.findOneAndUpdate(
          { _id: id, 'columns._id': body.columnId },
          { $set: updates }
        );

        const populated = await Department.findById(id).populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      case 'delete_column': {
        // Move tasks in this column to a fallback column
        const dept = await Department.findById(id);
        if (!dept) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

        const col = dept.columns.find((c) => c._id.toString() === body.columnId);
        if (!col) return NextResponse.json({ success: false, error: 'Column not found' }, { status: 404 });

        // Don't allow deleting if it's the last column
        if (dept.columns.length <= 1) {
          return NextResponse.json({ success: false, error: 'Cannot delete the last column' }, { status: 400 });
        }

        // Move orphaned tasks to first remaining column
        const fallbackCol = dept.columns.find((c) => c._id.toString() !== body.columnId);
        if (fallbackCol) {
          await Task.updateMany(
            { department: id, status: col.key },
            { status: fallbackCol.key }
          );
        }

        await Department.findByIdAndUpdate(id, {
          $pull: { columns: { _id: body.columnId } },
        });

        const populated = await Department.findById(id).populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      case 'reorder_columns': {
        // body.columnOrder = [{ id: '...', order: 0 }, { id: '...', order: 1 }, ...]
        const dept = await Department.findById(id);
        if (!dept) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

        for (const item of body.columnOrder) {
          const col = dept.columns.find((c) => c._id.toString() === item.id);
          if (col) col.order = item.order;
        }

        await dept.save();
        const populated = await Department.findById(id).populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      // ── Member Management ──
      case 'invite_member': {
        await Department.findByIdAndUpdate(id, {
          $addToSet: { members: body.userId },
        });
        const populated = await Department.findById(id).populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      case 'remove_member': {
        await Department.findByIdAndUpdate(id, {
          $pull: { members: body.userId },
        });
        const populated = await Department.findById(id).populate('members', 'name email avatar');
        return NextResponse.json({ success: true, data: populated });
      }

      // ── Default: standard update ──
      default: {
        const dept = await Department.findByIdAndUpdate(id, body, { new: true })
          .populate('lead', 'name email avatar')
          .populate('members', 'name email avatar');

        if (!dept) {
          return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: dept });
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

    // Access check
    const { hasAccess } = await checkAccess(id, auth.userId);
    if (!hasAccess) {
      return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    }

    await Department.findByIdAndDelete(id);
    await Task.deleteMany({ department: id });

    return NextResponse.json({ success: true, message: 'Department deleted' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

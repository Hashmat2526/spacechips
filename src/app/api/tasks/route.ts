import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Task from '@/models/Task';
import Department from '@/models/Department';
import { getAuthUserFromRequest } from '@/lib/auth';

// Check if user is member of department
async function checkDeptAccess(deptId: string, userId: string): Promise<boolean> {
  const dept = await Department.findById(deptId).select('members');
  if (!dept) return false;
  return dept.members.some((m: { toString: () => string }) => m.toString() === userId);
}

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId');
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');
    const assignee = searchParams.get('assignee');
    const parentTask = searchParams.get('parentTask');

    await connectDB();

    // If querying by department, verify access
    if (departmentId) {
      const hasAccess = await checkDeptAccess(departmentId, auth.userId);
      if (!hasAccess) {
        return NextResponse.json({ success: false, error: 'Access denied to this board' }, { status: 403 });
      }
    }

    const filter: Record<string, unknown> = {};
    if (departmentId) filter.department = departmentId;
    if (projectId) filter.project = projectId;
    if (status) filter.status = status;
    if (assignee) filter.assignees = assignee;
    if (parentTask) filter.parentTask = parentTask;
    else if (!searchParams.has('parentTask')) filter.parentTask = null;

    const tasks = await Task.find(filter)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .populate('department', 'name color')
      .sort({ order: 1, createdAt: -1 });

    return NextResponse.json({ success: true, data: tasks });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    await connectDB();

    // Verify user has access to the department
    if (body.department) {
      const hasAccess = await checkDeptAccess(body.department, auth.userId);
      if (!hasAccess) {
        return NextResponse.json({ success: false, error: 'Access denied to this board' }, { status: 403 });
      }
    }

    const count = await Task.countDocuments({
      department: body.department,
      status: body.status || 'todo',
    });

    const task = await Task.create({
      ...body,
      createdBy: auth.userId,
      order: count,
    });

    const populated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .populate('department', 'name color');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

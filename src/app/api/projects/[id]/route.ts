import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Project from '@/models/Project';
import Department from '@/models/Department';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const project = await Project.findById(id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
    }

    // Project owners/admins see all departments; others only see their own
    const isOwner = project.owner._id.toString() === auth.userId || auth.role === 'admin';
    const deptFilter: Record<string, unknown> = { project: id };
    if (!isOwner) {
      deptFilter.members = auth.userId;
    }

    const departments = await Department.find(deptFilter)
      .populate('lead', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ order: 1 });

    // For project owners, also count total departments for context
    const totalDepartments = isOwner
      ? departments.length
      : await Department.countDocuments({ project: id });

    return NextResponse.json({
      success: true,
      data: { ...project.toObject(), departments, totalDepartments, isOwner },
    });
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

    const project = await Project.findByIdAndUpdate(id, body, { new: true })
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: project });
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

    await Project.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: 'Project deleted' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

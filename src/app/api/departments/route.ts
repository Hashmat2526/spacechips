import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Department from '@/models/Department';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    await connectDB();

    const filter: Record<string, unknown> = {
      // Only show departments where user is a member
      members: auth.userId,
    };
    if (projectId) filter.project = projectId;

    const departments = await Department.find(filter)
      .populate('lead', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ order: 1 });

    return NextResponse.json({ success: true, data: departments });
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

    const count = await Department.countDocuments({ project: body.project });

    // Always include creator as a member
    const members = [...new Set([auth.userId, ...(body.members || [])])];

    const dept = await Department.create({
      ...body,
      members,
      order: count,
      // columns will default to DEFAULT_COLUMNS if not provided
    });

    const populated = await Department.findById(dept._id)
      .populate('lead', 'name email avatar')
      .populate('members', 'name email avatar');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Task from '@/models/Task';
import { getAuthUserFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUserFromRequest(req);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    await connectDB();

    const task = await Task.findByIdAndUpdate(
      id,
      { $push: { checklist: { text: body.text, completed: false } } },
      { new: true }
    );

    return NextResponse.json({ success: true, data: task?.checklist });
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
    const { itemId, completed, text } = await req.json();
    await connectDB();

    const update: Record<string, unknown> = {};
    if (typeof completed === 'boolean') {
      update['checklist.$.completed'] = completed;
      if (completed) {
        update['checklist.$.completedBy'] = auth.userId;
        update['checklist.$.completedAt'] = new Date();
      }
    }
    if (text) update['checklist.$.text'] = text;

    const task = await Task.findOneAndUpdate(
      { _id: id, 'checklist._id': itemId },
      { $set: update },
      { new: true }
    );

    return NextResponse.json({ success: true, data: task?.checklist });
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
    const { itemId } = await req.json();
    await connectDB();

    const task = await Task.findByIdAndUpdate(
      id,
      { $pull: { checklist: { _id: itemId } } },
      { new: true }
    );

    return NextResponse.json({ success: true, data: task?.checklist });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

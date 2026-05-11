import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { taskId } = body;

    if (!taskId) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    if (task.status !== 'pending') {
      return NextResponse.json({ error: 'Task is already processed' }, { status: 400 });
    }

    if (new Date() > new Date(task.deadline)) {
      return NextResponse.json({ error: 'Task deadline has already passed' }, { status: 400 });
    }

    // Mark as completed and reward points (e.g., +10)
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status: 'completed' }
    });

    await prisma.user.update({
      where: { id: task.userId },
      data: { points: { increment: 10 } }
    });

    return NextResponse.json({ success: true, task: updatedTask });
  } catch (error) {
    console.error('Error completing task:', error);
    return NextResponse.json({ error: 'Failed to complete task' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { postShameTweet } from '@/lib/twitter';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  // In production, you would verify an Authorization header or Vercel Cron secret here.
  
  try {
    const now = new Date();
    
    // Find all pending tasks where the deadline has passed
    const expiredTasks = await prisma.task.findMany({
      where: {
        status: 'pending',
        deadline: {
          lt: now
        }
      },
      include: {
        user: true
      }
    });

    if (expiredTasks.length === 0) {
      return NextResponse.json({ message: 'No expired tasks found' });
    }

    const results = [];

    for (const task of expiredTasks) {
      // Mark as failed
      await prisma.task.update({
        where: { id: task.id },
        data: { status: 'failed' }
      });

      // Apply Penalty
      if (task.penaltyType === 'POINTS_DEDUCTION') {
        const penaltyPoints = 20; // Deduct 20 points
        await prisma.user.update({
          where: { id: task.userId },
          data: { points: { decrement: penaltyPoints } }
        });
        results.push({ taskId: task.id, penalty: 'POINTS_DEDUCTION', pointsDeducted: penaltyPoints });
      } else if (task.penaltyType === 'TWITTER_SHAME') {
        if (task.user.twitterHandle) {
          await postShameTweet(task.user.twitterHandle, task.title);
          results.push({ taskId: task.id, penalty: 'TWITTER_SHAME', tweeted: true });
        } else {
          // Fallback if no twitter handle
          await prisma.user.update({
            where: { id: task.userId },
            data: { points: { decrement: 20 } }
          });
          results.push({ taskId: task.id, penalty: 'POINTS_DEDUCTION', fallback: true, pointsDeducted: 20 });
        }
      }
    }

    return NextResponse.json({ success: true, processed: expiredTasks.length, results });
  } catch (error) {
    console.error('Error checking deadlines:', error);
    return NextResponse.json({ error: 'Failed to check deadlines' }, { status: 500 });
  }
}

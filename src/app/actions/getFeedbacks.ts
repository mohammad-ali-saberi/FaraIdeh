'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { Feedback } from '@/types/FeedbacksType';

export async function getFeedbacks(): Promise<Feedback[]> {
  await requireAdmin();
  try {
    const feedbacks = await prisma.contact.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    return feedbacks;
  } catch (error) {
    console.error('Error fetching feedbacks:', error);
    return [];
  }
}

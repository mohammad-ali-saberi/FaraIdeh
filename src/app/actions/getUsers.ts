'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { adminUserSelect } from '@/libs/userSelect';
import { UserType } from '@/types/UsersType';

export async function getUsers(): Promise<UserType[]> {
  await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: adminUserSelect,
  });

  return users;
}

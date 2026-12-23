'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { adminUserSelect } from '@/libs/userSelect';
import { UserType } from '@/types/UsersType';

export async function getUserById(id: number): Promise<UserType | null> {
  await requireAdmin();
  const user = await prisma.user.findUnique({
    where: { id },
    select: adminUserSelect,
  });

  if (!user) return null;

  return user;
}

'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { adminUserSelect } from '@/libs/userSelect';

export async function getProfile() {
  const user = await requireAdmin();

  return prisma.user.findUnique({
    where: { id: user.id },
    select: adminUserSelect,
  });
}

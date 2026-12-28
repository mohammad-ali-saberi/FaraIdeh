'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { setAdminAuditActor } from '@/libs/adminSecurityAudit';

interface DeleteUserResponse {
  success: boolean;
  message: string;
}

export async function deleteUser(id: number): Promise<DeleteUserResponse> {
  const actor = await requireAdmin();
  try {
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      return { success: false, message: 'کاربر یافت نشد' };
    }

    if (user.isProtected) {
      return { success: false, message: 'این کاربر قابل حذف نیست' };
    }

    await prisma.$transaction(async (transaction) => {
      await setAdminAuditActor(transaction, actor.id);
      await transaction.user.delete({ where: { id, isProtected: false } });
    });

    return { success: true, message: 'کاربر با موفقیت حذف شد' };
  } catch (error) {
    console.error('Delete user error:', error);
    return { success: false, message: 'خطا در حذف کاربر' };
  }
}

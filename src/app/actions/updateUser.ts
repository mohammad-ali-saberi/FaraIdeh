'use server';

import { prisma } from '@/libs/prisma';
import { hashPassword, removeAuthCookie, requireAdmin } from '@/libs/auth';
import { confirmAdminChange, reauthenticationError } from '@/libs/adminReauthentication';
import { updateUserSchema, UpdateUserInput } from '@/features/users/userSchema';
import type { AdminReauthenticationData } from '@/types/UsersType';
import { redirect } from 'next/navigation';

interface UpdateUserResponse {
  success: boolean;
  message: string;
}

export async function updateUser(
  id: number,
  rawData: UpdateUserInput,
  proof?: AdminReauthenticationData,
): Promise<UpdateUserResponse> {
  const actor = await requireAdmin();
  let requiresLogin = false;
  try {
    const existingTarget = await prisma.user.findUnique({ where: { id } });

    if (!existingTarget) {
      return { success: false, message: 'کاربر یافت نشد' };
    }

    if (existingTarget.isProtected) {
      return { success: false, message: 'این کاربر قابل ویرایش نیست' };
    }

    const parsed = updateUserSchema.safeParse(rawData);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'اطلاعات وارد شده معتبر نیست';
      return { success: false, message: firstError };
    }

    const data = parsed.data;

    const existingUser = await prisma.user.findFirst({
      where: {
        id: { not: id },
        OR: [{ username: data.username }, ...(data.email ? [{ email: data.email }] : [])],
      },
    });

    if (existingUser) {
      return {
        success: false,
        message:
          existingUser.username === data.username
            ? 'این نام کاربری قبلاً ثبت شده است'
            : 'این ایمیل قبلاً ثبت شده است',
      };
    }

    const sensitive =
      Boolean(data.password) ||
      data.role !== existingTarget.role ||
      data.isActive !== existingTarget.isActive;
    const update = {
      where: {
        id,
        isProtected: false,
        role: existingTarget.role,
        isActive: existingTarget.isActive,
      },
      data: {
        photo: data.photo || null,
        fullName: data.fullName,
        username: data.username,
        email: data.email || null,
        role: data.role,
        isActive: data.isActive,
      },
    };
    if (sensitive) {
      const confirmed = await confirmAdminChange(actor, proof, async (transaction) => {
        const { count } = await transaction.user.updateMany({
          ...update,
          data: {
            ...update.data,
            password: data.password ? await hashPassword(data.password) : undefined,
          },
        });
        return count === 1;
      });
      if (!confirmed) return { success: false, message: reauthenticationError };
    } else if ((await prisma.user.updateMany(update)).count !== 1) {
      return { success: false, message: 'اطلاعات کاربر تغییر کرده است. صفحه را دوباره باز کنید.' };
    }

    requiresLogin =
      actor.id === id && (Boolean(data.password) || data.role !== 'admin' || !data.isActive);
  } catch (error) {
    console.error('Update user error:', error);
    return { success: false, message: 'خطای سرور رخ داده است' };
  }

  if (requiresLogin) {
    await removeAuthCookie();
    redirect('/login');
  }
  return { success: true, message: 'اطلاعات کاربر با موفقیت به‌روزرسانی شد' };
}

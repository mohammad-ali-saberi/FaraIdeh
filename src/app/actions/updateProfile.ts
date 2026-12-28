'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin, hashPassword, removeAuthCookie } from '@/libs/auth';
import { confirmAdminChange, reauthenticationError } from '@/libs/adminReauthentication';
import { newPasswordSchema } from '@/features/users/userSchema';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type {
  AdminReauthenticationData,
  UpdateProfileData,
  UpdateProfileResult,
} from '@/types/UsersType';

export async function updateProfile(
  data: UpdateProfileData,
  proof?: AdminReauthenticationData,
): Promise<UpdateProfileResult> {
  const user = await requireAdmin();
  let changedPassword = false;

  try {
    const updateData = {
      fullName: data.fullName,
      username: data.username,
      email: data.email?.trim() || null,
      photo: data.photo?.trim() || null,
    };

    if (data.password !== undefined && data.password !== '') {
      const password = newPasswordSchema.safeParse(data.password);
      if (!password.success) return { success: false, message: password.error.issues[0].message };
      changedPassword = await confirmAdminChange(user, proof, async (transaction) => {
        await transaction.user.update({
          where: { id: user.id },
          data: { ...updateData, password: await hashPassword(password.data) },
        });
        return true;
      });
      if (!changedPassword) return { success: false, message: reauthenticationError };
    } else {
      await prisma.user.update({ where: { id: user.id }, data: updateData });
    }
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code: string }).code === 'P2002'
    ) {
      return { success: false, message: 'نام کاربری یا ایمیل قبلاً استفاده شده' };
    }
    return { success: false, message: 'خطا در ذخیره اطلاعات' };
  }

  if (changedPassword) {
    await removeAuthCookie();
    redirect('/login');
  }
  revalidatePath('/admin/profile');
  return { success: true, message: 'اطلاعات با موفقیت ذخیره شد' };
}

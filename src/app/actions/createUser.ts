'use server';

import { prisma } from '@/libs/prisma';
import { hashPassword, requireAdmin } from '@/libs/auth';
import { confirmAdminChange, reauthenticationError } from '@/libs/adminReauthentication';
import { recordAdminEvent } from '@/libs/adminSecurityAudit';
import { createUserSchema } from '@/features/users/userSchema';
import type { Prisma } from '@prisma/client';

interface CreateUserResponse {
  success: boolean;
  message: string;
}

export async function createUser(formData: FormData): Promise<CreateUserResponse> {
  const actor = await requireAdmin();
  try {
    const raw = {
      photo: formData.get('photo') ?? undefined,
      fullName: formData.get('fullName'),
      username: formData.get('userName'),
      password: formData.get('password'),
      email: formData.get('email') ?? undefined,
      role: formData.get('role'),
      isActive: formData.get('isActive') === 'true',
    };

    const parsed = createUserSchema.safeParse(raw);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'اطلاعات وارد شده معتبر نیست';
      return { success: false, message: firstError };
    }

    const data = parsed.data;

    const existingUser = await prisma.user.findFirst({
      where: {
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

    const create = async (
      database: Pick<Prisma.TransactionClient, 'user' | 'adminSecurityEvent'>,
    ) => {
      const user = await database.user.create({
        data: {
          photo: data.photo || null,
          fullName: data.fullName,
          username: data.username,
          password: await hashPassword(data.password),
          email: data.email || null,
          role: data.role,
          isActive: data.isActive,
        },
        select: { id: true },
      });
      if (data.role === 'admin') {
        await recordAdminEvent(
          { kind: 'ADMIN_CREATED', actorId: actor.id, targetUserId: user.id },
          database,
        );
      }
      return true;
    };

    if (data.role === 'admin') {
      const confirmed = await confirmAdminChange(
        actor,
        {
          currentPassword: formData.get('currentPassword'),
          authenticatorCode: formData.get('authenticatorCode'),
        },
        create,
      );
      if (!confirmed) return { success: false, message: reauthenticationError };
    } else {
      await create(prisma);
    }

    return {
      success: true,
      message:
        data.role === 'admin'
          ? 'حساب مدیر ایجاد شد. ورود پس از راه‌اندازی احراز هویت دومرحله‌ای فعال می‌شود.'
          : 'کاربر با موفقیت ایجاد شد',
    };
  } catch (error) {
    console.error('Create user error:', error);
    return { success: false, message: 'خطای سرور رخ داده است' };
  }
}

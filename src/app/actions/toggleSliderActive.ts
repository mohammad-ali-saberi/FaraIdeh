'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { revalidatePath } from 'next/cache';

export async function toggleSliderActive(id: number, isActive: boolean) {
  await requireAdmin();
  try {
    await prisma.slider.update({
      where: { id },
      data: { isActive },
    });

    revalidatePath('/admin/slider');
    return { success: true };
  } catch (error) {
    console.error('Error toggling slider active:', error);
    return { success: false, error: 'خطا در تغییر وضعیت اسلایدر' };
  }
}

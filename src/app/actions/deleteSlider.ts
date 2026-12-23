'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { revalidatePath } from 'next/cache';

export async function deleteSlider(id: number) {
  await requireAdmin();
  try {
    await prisma.slider.delete({
      where: { id },
    });

    revalidatePath('/admin/slider');
    return { success: true };
  } catch (error) {
    console.error('Error deleting slider:', error);
    return { success: false, error: 'خطا در حذف اسلایدر' };
  }
}

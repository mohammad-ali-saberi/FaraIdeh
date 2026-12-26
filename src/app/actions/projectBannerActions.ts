'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/libs/prisma';
import { canManageProjectBanners, toAdminSlide } from '@/features/projects/projectBannerData';
import { projectBannerImageUrl } from '@/features/projects/projectBanners';

function refreshBanners() {
  revalidatePath('/admin/slider');
  revalidatePath('/projects');
}

export async function createProjectBanner(photo: string) {
  try {
    if (!(await canManageProjectBanners())) return { success: false, error: 'دسترسی مجاز نیست.' };
    const image = projectBannerImageUrl(photo);
    if (!image) return { success: false, error: 'لینک مستقیم و معتبر HTTPS تصویر را وارد کنید.' };
    const last = await prisma.projectBanner.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const row = await prisma.projectBanner.create({
      data: { photo: image, sortOrder: (last?.sortOrder ?? 0) + 1 },
    });
    refreshBanners();
    return { success: true, data: toAdminSlide(row) };
  } catch {
    return { success: false, error: 'خطا در افزودن بنر پروژه‌ها.' };
  }
}

export async function deleteProjectBanner(id: number) {
  try {
    if (!(await canManageProjectBanners())) return { success: false, error: 'دسترسی مجاز نیست.' };
    if (!Number.isSafeInteger(id) || id <= 0)
      return { success: false, error: 'شناسه نامعتبر است.' };
    await prisma.projectBanner.delete({ where: { id } });
    refreshBanners();
    return { success: true };
  } catch {
    return { success: false, error: 'خطا در حذف بنر پروژه‌ها.' };
  }
}

export async function toggleProjectBannerActive(id: number, isActive: boolean) {
  try {
    if (!(await canManageProjectBanners())) return { success: false, error: 'دسترسی مجاز نیست.' };
    if (!Number.isSafeInteger(id) || id <= 0 || typeof isActive !== 'boolean') {
      return { success: false, error: 'اطلاعات نامعتبر است.' };
    }
    await prisma.projectBanner.update({ where: { id }, data: { isActive } });
    refreshBanners();
    return { success: true };
  } catch {
    return { success: false, error: 'خطا در تغییر وضعیت بنر پروژه‌ها.' };
  }
}

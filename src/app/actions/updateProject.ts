'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import type { UpdateProjectInput, UpdateProjectResponse } from '@/types/ProjectsType';
import { revalidatePath, revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/libs/cacheTags';
import { validateProjectInput } from '@/features/projects/projectDetails';
import { isMissingProjectSchema } from '@/features/projects/projectSchemaCompatibility';

export async function updateProject(input: UpdateProjectInput): Promise<UpdateProjectResponse> {
  await requireAdmin();
  const id = input?.id;
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647)
    return { success: false, message: 'شناسه پروژه نامعتبر است.' };
  const result = validateProjectInput(input, id);
  if (!result.success) return result;
  const data = result.data;
  try {
    const existing = await prisma.project.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });
    if (!existing) return { success: false, message: 'پروژه مورد نظر یافت نشد' };
    const reservation = await prisma.projectSlug.findUnique({
      where: { slug: data.slug },
      select: { projectId: true },
    });
    if (reservation && reservation.projectId !== id)
      return { success: false, message: 'این نامک برای پروژه دیگری رزرو شده است.' };
    // Nested writes are atomic. The unique slug registry prevents a race from stealing another project's old URL.
    await prisma.project.update({
      where: { id },
      data: { ...data, ...(!reservation ? { slugHistory: { create: { slug: data.slug } } } : {}) },
    });
    revalidateTag(CACHE_TAGS.projects);
    revalidatePath('/admin/projects');
    revalidatePath('/projects');
    revalidatePath('/');
    revalidatePath('/sitemap.xml');
    revalidatePath(`/admin/projects/edit/${id}`);
    return { success: true, message: 'پروژه با موفقیت به‌روزرسانی شد' };
  } catch (error) {
    if (isMissingProjectSchema(error))
      return {
        success: false,
        message:
          'مهاجرت دیتابیس پروژه‌ها هنوز انجام نشده است. پس از به‌روزرسانی دیتابیس دوباره تلاش کنید.',
      };
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002')
      return { success: false, message: 'این نامک قبلاً استفاده شده است؛ نامک دیگری انتخاب کنید.' };
    console.error('Error updating project:', error);
    return { success: false, message: 'خطا در به‌روزرسانی پروژه. لطفاً دوباره تلاش کنید.' };
  }
}

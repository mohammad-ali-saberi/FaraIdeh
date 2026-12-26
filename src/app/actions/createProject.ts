'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import type { CreateProjectInput, CreateProjectResponse } from '@/types/ProjectsType';
import { revalidatePath, revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/libs/cacheTags';
import { validateProjectInput } from '@/features/projects/projectDetails';
import { isMissingProjectSchema } from '@/features/projects/projectSchemaCompatibility';

export async function createProject(input: CreateProjectInput): Promise<CreateProjectResponse> {
  await requireAdmin();
  const result = validateProjectInput(input);
  if (!result.success) return result;
  const data = result.data;
  try {
    const project = await prisma.project.create({
      data: { ...data, slugHistory: { create: { slug: data.slug } }, viewCount: 0 },
      select: { id: true },
    });
    revalidateTag(CACHE_TAGS.projects);
    revalidatePath('/admin/projects');
    revalidatePath('/projects');
    revalidatePath('/');
    revalidatePath('/sitemap.xml');
    return { success: true, message: 'پروژه با موفقیت ایجاد شد', projectId: project.id };
  } catch (error) {
    if (isMissingProjectSchema(error))
      return {
        success: false,
        message:
          'مهاجرت دیتابیس پروژه‌ها هنوز انجام نشده است. پس از به‌روزرسانی دیتابیس دوباره تلاش کنید.',
      };
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002')
      return { success: false, message: 'این نامک قبلاً استفاده شده است؛ نامک دیگری انتخاب کنید.' };
    console.error('Error creating project:', error);
    return { success: false, message: 'خطا در ایجاد پروژه. لطفاً دوباره تلاش کنید.' };
  }
}

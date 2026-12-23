'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { UpdateProjectInput, UpdateProjectResponse } from '@/types/ProjectsType';
import { revalidatePath, revalidateTag } from 'next/cache';

import { CACHE_TAGS } from '@/libs/cacheTags';

export async function updateProject(data: UpdateProjectInput): Promise<UpdateProjectResponse> {
  await requireAdmin();
  try {
    // Validation
    if (!data.name || !data.description || !data.category) {
      return {
        success: false,
        message: 'لطفاً تمام فیلدهای الزامی را پر کنید',
      };
    }

    if (data.technologies.length === 0) {
      return {
        success: false,
        message: 'لطفاً حداقل یک تکنولوژی وارد کنید',
      };
    }

    if (data.photos.length === 0) {
      return {
        success: false,
        message: 'لطفاً حداقل یک عکس وارد کنید',
      };
    }

    // Check if project exists
    const existingProject = await prisma.project.findUnique({
      where: { id: data.id },
    });

    if (!existingProject) {
      return {
        success: false,
        message: 'پروژه مورد نظر یافت نشد',
      };
    }

    // Update project
    await prisma.project.update({
      where: { id: data.id },
      data: {
        name: data.name,
        description: data.description,
        year: data.year,
        category: data.category,
        projectLink: data.projectLink || null,
        requesterName: data.requesterName || null,
        technologies: data.technologies,
        photos: data.photos,
      },
    });

    // Revalidate paths
    revalidateTag(CACHE_TAGS.projects);
    revalidatePath('/admin/projects');
    revalidatePath('/projects');
    revalidatePath(`/admin/projects/edit/${data.id}`);

    return {
      success: true,
      message: 'پروژه با موفقیت به‌روزرسانی شد',
    };
  } catch (error) {
    console.error('Error updating project:', error);
    return {
      success: false,
      message: 'خطا در به‌روزرسانی پروژه. لطفاً دوباره تلاش کنید.',
    };
  }
}

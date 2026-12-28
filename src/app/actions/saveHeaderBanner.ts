'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import type { HeaderBanner } from '@/features/header-banners/headerBanners';
import { projectBannerImageUrl } from '@/features/projects/projectBanners';
import { requireAdmin } from '@/libs/auth';
import { CACHE_TAGS } from '@/libs/cacheTags';
import { prisma } from '@/libs/prisma';

export type HeaderBannerSaveResult = { banner?: HeaderBanner; error?: string };

const bannerFields = z.object({
  photo: z.string().max(2048).trim(),
  linkUrl: z.string().max(2048).trim(),
  isActive: z.boolean(),
});

export async function saveHeaderBanner(
  id: number | null,
  _previous: HeaderBannerSaveResult,
  formData: FormData,
): Promise<HeaderBannerSaveResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: 'دسترسی مجاز نیست.' };
  }

  if ((id !== null && (!Number.isSafeInteger(id) || id < 1)) || !(formData instanceof FormData)) {
    return { error: 'اطلاعات بنر معتبر نیست.' };
  }
  const fields = bannerFields.safeParse({
    photo: formData.get('photo'),
    linkUrl: formData.get('linkUrl'),
    isActive: formData.get('isActive') === 'on',
  });
  if (!fields.success) return { error: 'اطلاعات بنر معتبر نیست.' };

  const photo = fields.data.photo ? projectBannerImageUrl(fields.data.photo) : null;
  if (photo === undefined) return { error: 'لینک مستقیم HTTPS تصویر را وارد کنید.' };
  if (id === null && !photo) return { error: 'لینک تصویر بنر جدید را وارد کنید.' };

  const linkUrl = projectBannerImageUrl(fields.data.linkUrl);
  if (!linkUrl) return { error: 'لینک مقصد را با HTTPS وارد کنید.' };

  const values = { photo, linkUrl, isActive: fields.data.isActive };
  try {
    const banner =
      id === null
        ? await prisma.headerBanner.create({ data: values })
        : await prisma.headerBanner.update({ where: { id }, data: values });
    revalidateTag(CACHE_TAGS.headerBanners);
    if (id === null) revalidatePath('/admin/slider');
    return { banner: { id: banner.id, ...values } };
  } catch {
    return { error: 'ذخیرهٔ بنر ممکن نشد. دوباره تلاش کنید.' };
  }
}

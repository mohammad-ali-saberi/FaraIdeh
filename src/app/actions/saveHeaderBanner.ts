'use server';

import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { HEADER_BANNER_SLOTS, type HeaderBanner } from '@/features/header-banners/headerBanners';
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
  slot: number,
  _previous: HeaderBannerSaveResult,
  formData: FormData,
): Promise<HeaderBannerSaveResult> {
  try {
    await requireAdmin();
  } catch {
    return { error: 'دسترسی مجاز نیست.' };
  }

  const id = HEADER_BANNER_SLOTS.find((value) => value === slot);
  if (!id || !(formData instanceof FormData)) {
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

  const linkUrl = projectBannerImageUrl(fields.data.linkUrl);
  if (!linkUrl) return { error: 'لینک مقصد را با HTTPS وارد کنید.' };

  const values = { photo, linkUrl, isActive: fields.data.isActive };
  try {
    await prisma.headerBanner.upsert({ where: { id }, create: { id, ...values }, update: values });
    revalidateTag(CACHE_TAGS.headerBanners);
    return { banner: { id, ...values } };
  } catch {
    return { error: 'ذخیرهٔ بنر ممکن نشد. دوباره تلاش کنید.' };
  }
}

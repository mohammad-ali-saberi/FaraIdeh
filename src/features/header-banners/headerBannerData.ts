import 'server-only';

import { unstable_cache } from 'next/cache';
import { requireAdmin } from '@/libs/auth';
import { CACHE_TAGS } from '@/libs/cacheTags';
import { prisma } from '@/libs/prisma';
import { resolveHeaderBanners, type PublishedHeaderBanner } from './headerBanners';

async function readHeaderBanners() {
  const rows = await prisma.headerBanner.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, photo: true, linkUrl: true, isActive: true },
  });
  return resolveHeaderBanners(rows);
}

const readPublicHeaderBanners = unstable_cache(
  async () =>
    (await readHeaderBanners()).flatMap((banner) =>
      banner.isActive && banner.photo ? [{ ...banner, photo: banner.photo }] : [],
    ),
  ['public-header-banners'],
  { tags: [CACHE_TAGS.headerBanners], revalidate: 3600 },
);

export async function getPublicHeaderBanners(): Promise<PublishedHeaderBanner[]> {
  try {
    return await readPublicHeaderBanners();
  } catch {
    // The promotion is optional. Keep public pages usable if its data is unavailable.
    return [];
  }
}

export async function getAdminHeaderBanners() {
  await requireAdmin();
  try {
    return { banners: await readHeaderBanners() };
  } catch {
    return { error: 'دریافت بنرهای هدر ممکن نیست. اتصال و مهاجرت دیتابیس را بررسی کنید.' };
  }
}

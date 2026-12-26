import 'server-only';
import { getAuthUser } from '@/libs/auth';
import { prisma } from '@/libs/prisma';
import type { Slide } from '@/types/SlidesType';
import { projectBannerImageUrl, type ProjectBanner } from './projectBanners';

export async function canManageProjectBanners() {
  const session = await getAuthUser();
  if (!session || session.role !== 'admin' || !Number.isSafeInteger(session.id)) return false;
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { role: true, isActive: true },
  });
  return user?.role === 'admin' && user.isActive;
}

type BannerRow = { id: number; photo: string; sortOrder: number; isActive: boolean };

export function toAdminSlide(row: BannerRow): Slide {
  return {
    id: row.id,
    photo: row.photo,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    caption: null,
    linkUrl: null,
  };
}

export async function getAdminProjectBanners(): Promise<{ sliders: Slide[]; error?: string }> {
  try {
    if (!(await canManageProjectBanners())) return { sliders: [], error: 'دسترسی مجاز نیست.' };
    const rows = await prisma.projectBanner.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { id: true, photo: true, sortOrder: true, isActive: true },
    });
    return { sliders: rows.map(toAdminSlide) };
  } catch {
    return {
      sliders: [],
      error: 'دریافت بنرهای پروژه‌ها ممکن نیست. اتصال و مهاجرت دیتابیس را بررسی کنید.',
    };
  }
}

export async function getPublicProjectBanners(): Promise<ProjectBanner[] | null> {
  try {
    const rows = await prisma.projectBanner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { photo: true },
    });
    return rows.flatMap((row) => {
      const image = projectBannerImageUrl(row.photo);
      return image ? [{ image, alt: 'بنر نمونه‌کار فراایده', unoptimized: true }] : [];
    });
  } catch {
    // Keep the existing portfolio usable during the additive migration or an outage.
    return null;
  }
}

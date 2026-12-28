import { projectBannerImageUrl } from '@/features/projects/projectBanners';

export const HEADER_BANNER_SLOTS = [1, 2] as const;

export type HeaderBannerSlot = (typeof HEADER_BANNER_SLOTS)[number];

export type HeaderBanner = {
  id: HeaderBannerSlot;
  photo: string | null;
  linkUrl: string;
  isActive: boolean;
};

export type PublishedHeaderBanner = HeaderBanner & { photo: string };

export const FARAPET_URL = 'https://fara-pet.ir/';

type HeaderBannerRow = Omit<HeaderBanner, 'id'> & { id: number };

export function resolveHeaderBanners(rows: HeaderBannerRow[]) {
  return HEADER_BANNER_SLOTS.map((id): HeaderBanner => {
    const row = rows.find((banner) => banner.id === id);
    return {
      id,
      photo: row?.photo ? (projectBannerImageUrl(row.photo) ?? null) : null,
      linkUrl: row ? (projectBannerImageUrl(row.linkUrl) ?? FARAPET_URL) : FARAPET_URL,
      isActive: row?.isActive ?? true,
    };
  });
}

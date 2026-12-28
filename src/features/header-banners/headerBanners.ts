import { projectBannerImageUrl } from '@/features/projects/projectBanners';

export type HeaderBanner = {
  id: number;
  photo: string | null;
  linkUrl: string;
  isActive: boolean;
};

export type PublishedHeaderBanner = HeaderBanner & { photo: string };

export const FARAPET_URL = 'https://fara-pet.ir/';

export function resolveHeaderBanners(rows: HeaderBanner[]): HeaderBanner[] {
  return rows.map((row) => ({
    ...row,
    photo: row.photo ? (projectBannerImageUrl(row.photo) ?? null) : null,
    linkUrl: projectBannerImageUrl(row.linkUrl) ?? FARAPET_URL,
  }));
}

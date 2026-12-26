import type { ProjectsType } from '@/types/ProjectsType';

export type ProjectBanner = {
  image: string;
  alt: string;
  href?: string;
  fit?: 'cover' | 'contain';
  unoptimized?: boolean;
};

// Approved wide advertising images go here, independently of the About slider.
// Use a roughly 6:1 image, with important content away from the outer edges.
export const projectBanners: ProjectBanner[] = [];

export function getProjectBanners(projects: ProjectsType[]): ProjectBanner[] {
  if (projectBanners.length > 0) return projectBanners;
  // Temporary local review using existing covers, without publishing test banners.
  if (process.env.NODE_ENV !== 'development') return [];
  return projects.slice(0, 3).map((project) => ({
    image: project.photo,
    alt: project.name,
    fit: 'contain',
  }));
}

/** Use direct HTTPS image URLs. Never fetch user-entered URLs on the server. */
export function projectBannerImageUrl(value: string): string | undefined {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !host.includes('.') ||
      /^\d+(?:\.\d+){3}$/.test(host) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(host)
    )
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

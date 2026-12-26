import type { ProjectShowcaseData } from './types';
import type { ProjectsType } from '@/types/ProjectsType';
import { categoryLabels, type ProjectCategory } from '@/features/projects/categories';

const fallbackPhoto =
  'https://res.cloudinary.com/ye11utoz/image/upload/f_auto,q_auto/images_eusf_eshcob';

export function projectSlug(id: number) {
  return `project-${id}`;
}

function publicPhoto(photo: string) {
  if (photo.startsWith('/') && !photo.startsWith('//')) return photo;
  try {
    const url = new URL(photo);
    if (url.protocol === 'https:' && url.hostname === 'res.cloudinary.com') return photo;
  } catch {
    // The existing fallback is also used for empty or invalid photo URLs.
  }
  return fallbackPhoto;
}

export function toShowcaseProject(project: ProjectsType): ProjectShowcaseData {
  const categoryKey = Object.hasOwn(categoryLabels, project.category)
    ? (project.category as ProjectCategory)
    : 'all';
  const category = categoryKey === 'all' ? 'نمونه‌کار' : categoryLabels[categoryKey];
  const year = project.year?.trim();
  const requester = project.requesterName?.trim();
  const facts = [
    { label: 'دسته‌بندی', value: category },
    ...(year && year !== '0' ? [{ label: 'سال اجرا', value: year }] : []),
    ...(requester ? [{ label: 'درخواست‌کننده', value: requester }] : []),
  ];
  return {
    slug: projectSlug(project.id),
    name: project.name,
    category,
    categoryKey,
    year: year && year !== '0' ? year : undefined,
    requesterName: requester || undefined,
    summary: project.description,
    facts,
    cover: {
      src: publicPhoto(project.photo),
      alt: project.name,
      title: project.name,
      caption: '',
    },
    overview: [],
    technologies: [
      ...new Set(
        project.technologies
          .split('|')
          .map((tech) => tech.trim())
          .filter(Boolean),
      ),
    ],
    // Existing active records have no separate status, gallery approval, or
    // case-study copy. Do not infer them or expose their source links.
  };
}

export function isDero(project: Pick<ProjectShowcaseData, 'name' | 'slug'>) {
  return (
    project.slug === 'dero' ||
    ['درو', 'dero', 'درو | dero', 'dero | درو'].includes(project.name.trim().toLowerCase())
  );
}

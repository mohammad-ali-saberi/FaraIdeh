import type { ProjectShowcaseData } from './types';
import type { ProjectsType } from '@/types/ProjectsType';
import { categoryLabels, type ProjectCategory } from '@/features/projects/categories';
import { classifyProjectLink } from '@/features/projects/projectLinks';

const fallbackPhoto =
  'https://res.cloudinary.com/ye11utoz/image/upload/f_auto,q_auto/images_eusf_eshcob';

export function projectSlug(id: number) {
  return `project-${id}`;
}

function publicPhoto(photo: string) {
  const raw = photo.trim();
  if (/^\/(?!\/)[\w/.-]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(raw) && !raw.includes('..'))
    return raw;
  try {
    const url = new URL(raw);
    if (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    // The existing fallback is also used for empty or invalid photo URLs.
  }
  return undefined;
}

export function toShowcaseProject(
  project: ProjectsType,
  photos: string[] = [],
): ProjectShowcaseData {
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
  const images = [
    ...new Set(
      [project.photo, ...photos]
        .map(publicPhoto)
        .filter((photo): photo is string => Boolean(photo)),
    ),
  ];
  const [coverPhoto = fallbackPhoto, ...galleryPhotos] = images;
  const description = project.description.trim();
  const excerpt = description.slice(0, 320);
  const lastSpace = excerpt.lastIndexOf(' ');
  const summary =
    description.length > 320
      ? `${lastSpace > 240 ? excerpt.slice(0, lastSpace) : excerpt}…`
      : description;
  const link = classifyProjectLink(project.projectLink);
  return {
    slug: projectSlug(project.id),
    name: project.name,
    category,
    categoryKey,
    year: year && year !== '0' ? year : undefined,
    requesterName: requester || undefined,
    summary,
    ...(summary !== description ? { summaryMarkdown: description } : {}),
    facts,
    cover: {
      src: coverPhoto,
      alt: project.name,
      title: project.name,
      caption: '',
    },
    gallery: galleryPhotos.map((src, index) => ({
      src,
      alt: `${project.name}، تصویر ${index + 2}`,
      title: `تصویر ${index + 2}`,
      caption: '',
    })),
    overview: summary !== description ? [{ title: 'معرفی پروژه', text: description }] : [],
    technologies: [
      ...new Set(
        project.technologies
          .split('|')
          .map((tech) => tech.trim())
          .filter(Boolean),
      ),
    ],
    links: link ? [link] : [],
    // Existing records have no separate outcome or credited roles. Do not infer them.
  };
}

export function isDero(project: Pick<ProjectShowcaseData, 'name' | 'slug'>) {
  return (
    project.slug === 'dero' ||
    ['درو', 'dero', 'درو | dero', 'dero | درو'].includes(project.name.trim().toLowerCase())
  );
}

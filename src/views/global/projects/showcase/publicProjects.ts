import type { ProjectShowcaseData } from './types';
import type { ProjectsType, ProjectDetails } from '@/types/ProjectsType';
import { categoryLabels, type ProjectCategory } from '@/features/projects/categories';
import { projectPhotoUrl, publicProjectLinks } from '@/features/projects/projectDetails';

const fallbackPhoto =
  'https://res.cloudinary.com/ye11utoz/image/upload/f_auto,q_auto/images_eusf_eshcob';

export function projectSlug(id: number) {
  return `project-${id}`;
}

export function toShowcaseProject(
  project: ProjectsType & Partial<ProjectDetails>,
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
    ...(project.facts ?? []),
  ];
  const images = [
    ...new Set(
      [project.photo, ...photos]
        .map(projectPhotoUrl)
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
  const metadata = new Map(
    (project.galleryMeta ?? []).map((item) => [projectPhotoUrl(item.src), item]),
  );
  const media = (src: string, index: number) => {
    const item = metadata.get(src);
    return {
      src,
      alt: item?.alt || `${project.name}، تصویر ${index + 1}`,
      title: item?.title || (index === 0 ? project.name : `تصویر ${index + 1}`),
      caption: item?.caption || '',
    };
  };
  return {
    slug: project.detailSlug ?? projectSlug(project.id),
    name: project.name,
    latinName: project.latinName || undefined,
    headline: project.headline || undefined,
    status: project.status || undefined,
    category,
    categoryKey,
    year: year && year !== '0' ? year : undefined,
    requesterName: requester || undefined,
    summary,
    ...(summary !== description ? { summaryMarkdown: description } : {}),
    facts,
    cover: media(coverPhoto, 0),
    gallery: galleryPhotos.map((src, index) => media(src, index + 1)),
    overview: [
      ...(summary !== description ? [{ title: 'معرفی پروژه', text: description }] : []),
      ...(project.overview ?? []),
    ],
    outcome: project.outcome || undefined,
    contributors: project.contributors?.length ? project.contributors : undefined,
    technologies: [
      ...new Set(
        project.technologies
          .split('|')
          .map((tech) => tech.trim())
          .filter(Boolean),
      ),
    ],
    links: publicProjectLinks(project),
  };
}

export function isDero(project: Pick<ProjectShowcaseData, 'name' | 'slug'>) {
  return (
    project.slug === 'dero' ||
    ['درو', 'dero', 'درو | dero', 'dero | درو'].includes(project.name.trim().toLowerCase())
  );
}

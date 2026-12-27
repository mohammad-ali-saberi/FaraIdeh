import 'server-only';
import { getProjectDetail, getProjectDetailBySlug, getProjects } from '@/app/actions/getProjects';
import { isProjectSlug } from '@/features/projects/projectDetails';
import { projectSummary } from '@/features/projects/projectSummary';
import { toShowcaseProject } from './publicProjects';
import { findReviewProject } from './reviewData';
import type { ProjectsType } from '@/types/ProjectsType';
import type { ProjectShowcaseData } from './types';

export function reviewProjectCard(project: ProjectShowcaseData, id: number): ProjectsType {
  return {
    id,
    name: project.name,
    description: projectSummary(project.summaryMarkdown ?? project.summary),
    requesterName: project.requesterName,
    technologies: project.technologies?.join(' | ') ?? '',
    year: project.year ?? '',
    viewCount: '0',
    photo: typeof project.cover.src === 'string' ? project.cover.src : project.cover.src.src,
    category: project.categoryKey,
    detailSlug: project.slug,
    localDraft: true,
  };
}

export async function getListingProjects() {
  return getProjects();
}
export async function getShowcaseProject(slug: string, preview = false) {
  if (!isProjectSlug(slug)) return undefined;
  if (process.env.NODE_ENV === 'development' && preview) {
    const example = findReviewProject(slug);
    if (example) return { ...example, localDraft: true };
  }
  const id = /^project-[1-9]\d*$/.test(slug) ? Number(slug.slice('project-'.length)) : null;
  const project =
    id !== null
      ? Number.isSafeInteger(id) && id <= 2147483647
        ? await getProjectDetail(id)
        : null
      : await getProjectDetailBySlug(slug);
  return project ? toShowcaseProject(project, project.photos) : undefined;
}

import 'server-only';
import { getProjectDetail, getProjects } from '@/app/actions/getProjects';
import { toShowcaseProject, isDero } from './publicProjects';
import { findReviewProject } from './reviewData';
import type { ProjectsType } from '@/types/ProjectsType';
import type { ProjectShowcaseData } from './types';

export function reviewProjectCard(project: ProjectShowcaseData, id: number): ProjectsType {
  return {
    id,
    name: project.name,
    description: project.summary,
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
  const projects = await getProjects();
  // The owner can see the Dero draft through the ordinary local listing. No
  // record is inserted and the draft is excluded from production.
  if (
    process.env.NODE_ENV === 'development' &&
    !projects.some((project) => isDero(toShowcaseProject(project)))
  ) {
    const dero = findReviewProject('dero');
    if (dero) return [...projects, reviewProjectCard(dero, -1)];
  }
  return projects;
}

export async function getShowcaseProject(slug: string) {
  if (process.env.NODE_ENV === 'development') {
    const example = findReviewProject(slug);
    if (example) return { ...example, localDraft: true };
  }
  if (!/^project-[1-9]\d*$/.test(slug)) return undefined;
  const id = Number(slug.slice('project-'.length));
  if (!Number.isSafeInteger(id) || id > 2147483647) return undefined;
  const project = await getProjectDetail(id);
  return project ? toShowcaseProject(project, project.photos) : undefined;
}

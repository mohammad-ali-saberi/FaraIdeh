import type { Prisma } from '@prisma/client';
import { classifyProjectLink } from './projectLinks';
import type { AdminProject } from '@/types/ProjectsType';
import {
  legacyProjectSlug,
  projectDetailsSelect,
  publicProjectLinks,
  readProjectDetails,
  readStringArray,
} from './projectDetails';

export const legacyAdminProjectSelect = {
  id: true,
  name: true,
  description: true,
  requesterName: true,
  technologies: true,
  year: true,
  viewCount: true,
  projectLink: true,
  photos: true,
  category: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.ProjectSelect;

export const adminProjectSelect = {
  ...legacyAdminProjectSelect,
  slug: true,
  ...projectDetailsSelect,
} as const satisfies Prisma.ProjectSelect;
type Row = Prisma.ProjectGetPayload<{ select: typeof legacyAdminProjectSelect }> &
  Partial<Prisma.ProjectGetPayload<{ select: typeof adminProjectSelect }>>;
export function toAdminProject(row: Row, schemaPending = false): AdminProject {
  const links = publicProjectLinks(row);
  const link = (kind: 'website' | 'github' | 'figma') =>
    links.find((item) => item.kind === kind)?.href ?? null;
  return {
    id: row.id,
    ...(schemaPending ? { schemaPending: true } : {}),
    slug: row.slug ?? legacyProjectSlug(row.id),
    name: row.name,
    description: row.description,
    requesterName: row.requesterName,
    technologies: readStringArray(row.technologies),
    year: row.year,
    viewCount: row.viewCount,
    photos: readStringArray(row.photos),
    category: row.category,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    ...readProjectDetails(row),
    projectLink:
      link('website') ??
      (row.projectLink && !classifyProjectLink(row.projectLink) ? row.projectLink : null),
    githubLink: link('github') ?? row.githubLink ?? null,
    figmaLink: link('figma') ?? row.figmaLink ?? null,
  };
}

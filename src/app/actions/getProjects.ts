import { CACHE_TAGS } from '@/libs/cacheTags';
import { prisma } from '@/libs/prisma';
import { ProjectsType, PublicProjectDetail } from '@/types/ProjectsType';
import {
  legacyProjectSlug,
  projectDetailsSelect,
  readProjectDetails,
  readStringArray,
} from '@/features/projects/projectDetails';
import { withProjectSchemaFallback } from '@/features/projects/projectSchemaCompatibility';
import { projectSummary } from '@/features/projects/projectSummary';
import type { Prisma } from '@prisma/client';
import { unstable_cache, unstable_noStore as noStore } from 'next/cache';
import 'server-only';

const listingSelect = {
  id: true,
  name: true,
  description: true,
  requesterName: true,
  technologies: true,
  year: true,
  viewCount: true,
  photos: true,
  category: true,
} as const satisfies Prisma.ProjectSelect;
const detailSelect = {
  id: true,
  name: true,
  description: true,
  requesterName: true,
  technologies: true,
  year: true,
  projectLink: true,
  photos: true,
  category: true,
} as const satisfies Prisma.ProjectSelect;
type ListingRow = Prisma.ProjectGetPayload<{ select: typeof listingSelect }> & {
  slug?: string | null;
};
type DetailRow = Prisma.ProjectGetPayload<{ select: typeof detailSelect }> & {
  slug?: string | null;
} & Parameters<typeof readProjectDetails>[0];

const cacheOptions = { tags: [CACHE_TAGS.projects], revalidate: 3600 };

function mapListing(p: ListingRow): ProjectsType {
  const photos = readStringArray(p.photos);
  return {
    id: p.id,
    detailSlug: p.slug ?? legacyProjectSlug(p.id),
    name: p.name,
    description: projectSummary(p.description),
    requesterName: p.requesterName,
    technologies: readStringArray(p.technologies).join(' | '),
    year: String(p.year),
    viewCount: String(p.viewCount ?? 0),
    photo:
      photos[0] ||
      'https://res.cloudinary.com/ye11utoz/image/upload/f_auto,q_auto/images_eusf_eshcob',
    category: p.category,
  };
}

async function fetchProjects(category?: string, legacy = false): Promise<ProjectsType[]> {
  const where: Prisma.ProjectWhereInput = {
    isActive: true,
    ...(category && category !== 'all' ? { category } : {}),
  };
  const orderBy: Prisma.ProjectOrderByWithRelationInput[] = [{ createdAt: 'desc' }, { id: 'desc' }];
  const rows = legacy
    ? await prisma.project.findMany({ where, orderBy, select: listingSelect })
    : await prisma.project.findMany({ where, orderBy, select: { ...listingSelect, slug: true } });
  return rows.map(mapListing);
}

const cachedProjects = unstable_cache(
  (category?: string) => fetchProjects(category),
  ['projects-v3'],
  cacheOptions,
);

export function getProjects(category?: string) {
  return withProjectSchemaFallback(
    () => cachedProjects(category),
    () => {
      noStore();
      return fetchProjects(category, true);
    },
  );
}

function mapDetail(project: DetailRow): PublicProjectDetail {
  const photos = readStringArray(project.photos);
  return {
    id: project.id,
    detailSlug: project.slug ?? legacyProjectSlug(project.id),
    name: project.name,
    description: project.description,
    requesterName: project.requesterName,
    technologies: readStringArray(project.technologies).join(' | '),
    year: String(project.year),
    viewCount: '0',
    projectLink: project.projectLink,
    photo: photos[0] ?? '',
    category: project.category,
    photos,
    ...readProjectDetails(project),
  };
}

// An explicit select prevents the new Prisma client from reading missing columns during rollout.
async function fetchProjectDetailWhere(
  where: Prisma.ProjectWhereInput,
  legacy = false,
): Promise<PublicProjectDetail | null> {
  const filter = { ...where, isActive: true };
  const project = legacy
    ? await prisma.project.findFirst({ where: filter, select: detailSelect })
    : await prisma.project.findFirst({
        where: filter,
        select: { ...detailSelect, slug: true, ...projectDetailsSelect },
      });
  return project ? mapDetail(project) : null;
}

const cachedProjectDetail = unstable_cache(
  (id: number) => fetchProjectDetailWhere({ id }),
  ['project-detail-v2'],
  cacheOptions,
);
const cachedProjectDetailBySlug = unstable_cache(
  (slug: string) =>
    fetchProjectDetailWhere({
      OR: [{ slug }, { slugHistory: { some: { slug } } }],
    }),
  ['project-detail-by-slug'],
  cacheOptions,
);

export function getProjectDetail(id: number) {
  return withProjectSchemaFallback(
    () => cachedProjectDetail(id),
    () => {
      noStore();
      return fetchProjectDetailWhere({ id }, true);
    },
  );
}

export function getProjectDetailBySlug(slug: string) {
  return withProjectSchemaFallback(
    () => cachedProjectDetailBySlug(slug),
    async () => {
      noStore();
      // There are no custom slugs before the migration. Do not guess by project name.
      return null;
    },
  );
}

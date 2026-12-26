import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';
import { unstable_noStore as noStore } from 'next/cache';
import {
  adminProjectSelect,
  legacyAdminProjectSelect,
  toAdminProject,
} from '@/features/projects/adminProject';
import { withProjectSchemaFallback } from '@/features/projects/projectSchemaCompatibility';
import 'server-only';

export async function getAdminProjects() {
  await requireAdmin();
  noStore();
  const orderBy = [{ createdAt: 'desc' as const }, { id: 'desc' as const }];
  return withProjectSchemaFallback(
    async () =>
      (await prisma.project.findMany({ orderBy, select: adminProjectSelect })).map((row) =>
        toAdminProject(row),
      ),
    async () =>
      (await prisma.project.findMany({ orderBy, select: legacyAdminProjectSelect })).map((row) =>
        toAdminProject(row, true),
      ),
  );
}

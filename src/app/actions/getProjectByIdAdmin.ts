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

export async function getProjectByIdAdmin(id: number) {
  await requireAdmin();
  noStore();
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return null;
  return withProjectSchemaFallback(
    async () => {
      const row = await prisma.project.findUnique({ where: { id }, select: adminProjectSelect });
      return row ? toAdminProject(row) : null;
    },
    async () => {
      const row = await prisma.project.findUnique({
        where: { id },
        select: legacyAdminProjectSelect,
      });
      return row ? toAdminProject(row, true) : null;
    },
  );
}

import { PrismaClient } from '@prisma/client';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--apply'))
  throw new Error('Usage: node scripts/import-dero.mjs [--apply]');
const data = JSON.parse(readFileSync(join(root, 'prisma/data/dero-project.json'), 'utf8'));
if (
  data.slug !== 'dero' ||
  data.name !== 'درو' ||
  !Array.isArray(data.photos) ||
  data.photos.length !== 4 ||
  data.photos.some(
    (path) =>
      !/^\/images\/projects\/dero\/dero-(?:cover|[123])\.webp$/.test(path) ||
      !existsSync(join(root, 'public', path)),
  ) ||
  data.galleryMeta.length !== data.photos.length ||
  data.galleryMeta.some((item, index) => item.src !== data.photos[index])
) {
  throw new Error('Dero fixture or public gallery assets are not in the expected state.');
}
console.log('Dero content and gallery verified:', data.photos.length, 'images.');
if (!args.includes('--apply')) {
  console.log('Dry run only. Use --apply to insert once without overwriting any existing project.');
  process.exit(0);
}

process.chdir(root);
const databaseUrl = parseEnv(readFileSync(join(root, '.env'), 'utf8')).DATABASE_URL;
if (!databaseUrl || (process.env.DATABASE_URL && process.env.DATABASE_URL !== databaseUrl))
  throw new Error('Project database configuration does not match the terminal.');
for (const file of ['.env.local', '.env.development', '.env.development.local']) {
  const path = join(root, file);
  if (existsSync(path)) {
    const override = parseEnv(readFileSync(path, 'utf8')).DATABASE_URL;
    if (override && override !== databaseUrl)
      throw new Error('Different database target in ' + file + '. Stop and review.');
  }
}
const target = new URL(databaseUrl);
if (
  target.hostname !== 'db.prisma.io' ||
  (target.searchParams.get('schema') ?? 'public') !== 'public'
)
  throw new Error('Unexpected database target.');
process.env.DATABASE_URL = databaseUrl;
const prisma = new PrismaClient();
try {
  const result = await prisma.$transaction(
    async (transaction) => {
      const candidates = await transaction.project.findMany({
        where: {
          OR: [
            { slug: data.slug },
            { slugHistory: { some: { slug: data.slug } } },
            { name: { in: ['درو', 'Dero', 'درو | Dero', 'Dero | درو'], mode: 'insensitive' } },
          ],
        },
        select: { id: true, slug: true, name: true, isActive: true },
        take: 2,
      });
      if (candidates.length > 1)
        throw new Error('Multiple possible Dero records exist; review manually.');
      if (candidates.length === 1) return { created: false, project: candidates[0] };
      const project = await transaction.project.create({
        data: { ...data, viewCount: 0, slugHistory: { create: { slug: data.slug } } },
        select: { id: true, slug: true, name: true, isActive: true },
      });
      return { created: true, project };
    },
    { isolationLevel: 'Serializable' },
  );
  const { created, project } = result;
  console.log(
    created ? 'SUCCESS: Dero inserted.' : 'Dero already exists; no record was changed.',
    JSON.stringify(project),
  );
  console.log('Refresh or revalidate the production project pages after the import.');
} catch (error) {
  if (error?.code === 'P2002' || error?.code === 'P2034')
    console.error(
      'Concurrent import or slug collision. No existing project was overwritten; re-run the check.',
    );
  else
    console.error(
      'IMPORT STOPPED:',
      error?.code ?? error?.errorCode ?? 'database or configuration error',
    );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

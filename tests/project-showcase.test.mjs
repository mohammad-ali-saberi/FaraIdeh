import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const requirePackage = createRequire(import.meta.url);
const cache = new Map();
let detailQuery;
let record = null;
const prisma = {
  project: {
    findMany: async () => (record ? [record] : []),
    findFirst: async (query) => {
      detailQuery = query;
      const matches =
        query.where.id !== undefined
          ? record?.id === query.where.id
          : query.where.OR?.some((clause) =>
              clause.slug
                ? record?.slug === clause.slug
                : record?.slugHistory?.includes(clause.slugHistory?.some?.slug),
            );
      return record && matches && record.isActive === query.where.isActive
        ? Object.fromEntries(Object.keys(query.select).map((key) => [key, record[key]]))
        : null;
    },
  },
};

function load(filename) {
  const path = resolve(root, filename);
  if (cache.has(path)) return cache.get(path).exports;
  const mod = { exports: {} };
  cache.set(path, mod);
  const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: path,
  });
  function resolveImport(specifier) {
    if (specifier === 'server-only') return {};
    if (specifier === 'next/cache')
      return {
        unstable_cache: (callback) => callback,
        unstable_noStore: () => {},
        revalidateTag: () => {},
        revalidatePath: () => {},
      };
    if (specifier === '@/libs/auth') return { requireAdmin: async () => ({ role: 'admin' }) };
    if (specifier === '@/libs/prisma') return { prisma };
    if (specifier.startsWith('@/')) return load(resolve(root, 'src', specifier.slice(2)) + '.ts');
    if (specifier.startsWith('.')) return load(resolve(dirname(path), specifier) + '.ts');
    return requirePackage(specifier);
  }
  Function('require', 'module', 'exports', outputText)(resolveImport, mod, mod.exports);
  return mod.exports;
}

const { classifyProjectLink } = load('src/features/projects/projectLinks.ts');
const { toShowcaseProject } = load('src/views/global/projects/showcase/publicProjects.ts');
const { getProjectDetail, getProjects } = load('src/app/actions/getProjects.ts');
const { projectSummary } = load('src/features/projects/projectSummary.ts');
const project = {
  id: 12,
  name: 'Demo',
  description: 'A real project summary',
  year: '2025',
  technologies: 'Next.js | TypeScript | Next.js',
  viewCount: '5',
  photo: '/images/cover.webp',
  category: 'website',
};

test('public cards use plain text while project details retain the original Markdown', async () => {
  const description =
    '**وضعیت فعلی پروژه:** نمونهٔ اولیه\n\n- [درو](https://example.com) و *نارنج*';
  record = { ...project, description, isActive: true, technologies: [], photos: [] };
  const [card] = await getProjects();
  assert.equal(card.description, 'وضعیت فعلی پروژه: نمونهٔ اولیه درو و نارنج');
  assert.equal((await getProjectDetail(project.id)).description, description);
});

test('summaries preserve punctuation and literal symbols and shorten only visible text', () => {
  assert.equal(projectSummary('**درو**، `a_b` و 2 * 3'), 'درو، a_b و 2 * 3');
  assert.equal(projectSummary('[طرح](https://example.com)\n\n![کاور](image.png)'), 'طرح کاور');
  assert.equal(projectSummary('## معرفی\n\n~~طرح~~ <b>جدید</b>'), 'معرفی طرح جدید');
  assert.equal(projectSummary('[درو](https://example.com/' + 'a'.repeat(400) + ')'), 'درو');
  assert.equal(
    projectSummary('**' + 'درو '.repeat(100).trimEnd() + '**'),
    'درو '.repeat(80).trimEnd() + '…',
  );
});

test('classifies valid project, GitHub and Figma links, rejecting unsafe URLs', () => {
  assert.equal(classifyProjectLink('example.com').kind, 'website');
  assert.equal(classifyProjectLink('https://github.com/example/demo').kind, 'github');
  assert.equal(classifyProjectLink('https://www.figma.com/design/demo').kind, 'figma');
  assert.equal(classifyProjectLink('https://github.com.example.com/demo').kind, 'website');
  for (const invalid of [
    '',
    null,
    'javascript:alert(1)',
    'data:text/html,hi',
    'https://user:pass@example.com',
  ]) {
    assert.equal(classifyProjectLink(invalid), undefined);
  }
});

test('public showcase uses configured photos, excludes invalid and duplicate URLs, and omits unknown details', () => {
  const result = toShowcaseProject({ ...project, projectLink: 'https://github.com/example/demo' }, [
    '/images/cover.webp',
    'https://res.cloudinary.com/demo/image/upload/example.webp',
    'https://other.example/image.png',
    '//example.com/evil.jpg',
    '/api/private.jpg/../image.jpg',
  ]);
  assert.equal(result.slug, 'project-12');
  assert.equal(result.cover.src, project.photo);
  assert.equal(result.gallery.length, 1);
  assert.deepEqual(result.technologies, ['Next.js', 'TypeScript']);
  assert.equal(result.links[0].kind, 'github');
  assert.equal(result.outcome, undefined);
  assert.equal(result.contributors, undefined);
  assert.equal(toShowcaseProject(project).links.length, 0);
  assert.equal(toShowcaseProject(project).gallery.length, 0);
  const longDescription = 'Project description. '.repeat(40);
  const long = toShowcaseProject({ ...project, description: longDescription });
  assert.ok(long.summary.length <= 321);
  assert.equal(long.overview[0].text, longDescription.trim());
});

test('detail reads only active records and returns configured gallery without private fields', async () => {
  record = {
    ...project,
    isActive: true,
    photos: [project.photo, '/images/second.webp'],
    technologies: ['Next.js'],
    projectLink: 'https://example.com',
    internalNote: 'not public',
  };
  const detail = await getProjectDetail(project.id);
  assert.deepEqual(detailQuery.where, { id: 12, isActive: true });
  assert.deepEqual(detail.photos, record.photos);
  assert.equal(detail.internalNote, undefined);
  record.isActive = false;
  assert.equal(await getProjectDetail(project.id), null);
  assert.equal(await getProjectDetail(999), null);
});

const { validateProjectInput, isAllowedProjectSlug, publicProjectLinks } = load(
  'src/features/projects/projectDetails.ts',
);
const { getProjectDetailBySlug } = load('src/app/actions/getProjects.ts');
const { toAdminProject } = load('src/features/projects/adminProject.ts');

const input = {
  name: 'عنوان فارسی',
  slug: 'dero',
  description: '**متن**',
  year: 2025,
  category: 'application',
  projectLink: 'https://example.com',
  githubLink: 'https://github.com/example/demo',
  figmaLink: 'https://www.figma.com/design/demo',
  requesterName: null,
  latinName: 'Dero',
  headline: 'Title',
  status: 'Prototype',
  technologies: ['React'],
  photos: ['/images/cover.webp', '/images/second.webp'],
  facts: [{ label: 'Duration', value: '3 months' }],
  overview: [{ title: 'Problem', text: '**Markdown**' }],
  outcome: 'Result',
  contributors: ['Designer'],
  galleryMeta: [
    { src: '/images/second.webp', title: 'Screen', alt: 'Second screen', caption: 'Caption' },
  ],
  isActive: false,
};

test('validates independent slug, links and gallery metadata', () => {
  const result = validateProjectInput(input);
  assert.equal(result.success, true);
  assert.equal(result.data.name, input.name);
  assert.equal(result.data.slug, 'dero');
  assert.equal(result.data.isActive, false);
  for (const slug of [
    'Dero',
    'درو',
    'a b',
    '-foo',
    'foo--bar',
    'preview',
    'admin-preview',
    'project-2',
    'a'.repeat(81),
  ]) {
    assert.equal(validateProjectInput({ ...input, slug }).success, false);
  }
  assert.equal(isAllowedProjectSlug('project-2', 2), true);
  assert.equal(isAllowedProjectSlug('project-2', 1), false);
  assert.equal(
    validateProjectInput({ ...input, githubLink: 'https://example.com' }).success,
    false,
  );
  assert.equal(
    validateProjectInput({ ...input, projectLink: 'javascript:alert(1)' }).success,
    false,
  );
  assert.equal(
    validateProjectInput({ ...input, figmaLink: 'https://github.com/example/demo' }).success,
    false,
  );
  assert.equal(
    validateProjectInput({ ...input, photos: [input.photos[0], input.photos[0]] }).success,
    false,
  );
  assert.equal(
    validateProjectInput({
      ...input,
      galleryMeta: [{ ...input.galleryMeta[0], src: '/images/unrelated.webp' }],
    }).success,
    false,
  );
});

test('uses saved content, all three independent links and matching gallery captions', () => {
  const result = toShowcaseProject(
    {
      ...project,
      ...input,
      detailSlug: input.slug,
      technologies: input.technologies.join(' | '),
      year: String(input.year),
    },
    input.photos,
  );
  assert.equal(result.slug, 'dero');
  assert.equal(result.name, input.name);
  assert.deepEqual(
    result.links.map((link) => link.kind),
    ['website', 'github', 'figma'],
  );
  assert.equal(result.gallery[0].caption, 'Caption');
  assert.equal(result.gallery[0].alt, 'Second screen');
  assert.equal(result.overview[0].text, '**Markdown**');
  assert.equal(result.outcome, 'Result');
  assert.deepEqual(result.contributors, ['Designer']);
  assert.equal(publicProjectLinks({ projectLink: input.githubLink })[0].kind, 'github');
});

test('canonical and old slugs resolve only published records', async () => {
  record = {
    ...input,
    id: 12,
    slug: 'dero-new',
    isActive: true,
    slugHistory: ['dero', 'project-12'],
  };
  assert.equal((await getProjectDetailBySlug('dero')).detailSlug, 'dero-new');
  assert.deepEqual(detailQuery.where, {
    OR: [{ slug: 'dero' }, { slugHistory: { some: { slug: 'dero' } } }],
    isActive: true,
  });
  assert.equal((await getProjectDetailBySlug('dero-new')).detailSlug, 'dero-new');
  assert.equal(await getProjectDetailBySlug('unknown'), null);
  record.isActive = false;
  assert.equal(await getProjectDetailBySlug('dero'), null);
  assert.equal(await getProjectDetail(12), null);
});

test('legacy admin records keep existing URL and classify existing repository links', () => {
  const legacy = toAdminProject({
    ...input,
    id: 2,
    slug: null,
    projectLink: input.githubLink,
    githubLink: null,
    figmaLink: null,
    facts: null,
    overview: null,
    galleryMeta: null,
  });
  assert.equal(legacy.slug, 'project-2');
  assert.equal(legacy.projectLink, null);
  assert.equal(legacy.githubLink, input.githubLink);
  assert.deepEqual(legacy.facts, []);
});
const reservations = new Map([
  ['project-1', 1],
  ['previous-name', 1],
  ['existing', 2],
]);
const stored = new Map([
  [1, { id: 1, slug: 'project-1' }],
  [2, { id: 2, slug: 'existing' }],
]);
let writes = 0;
const duplicate = () => Object.assign(new Error('Unique constraint'), { code: 'P2002' });
prisma.projectSlug = {
  findUnique: async ({ where }) =>
    reservations.has(where.slug) ? { projectId: reservations.get(where.slug) } : null,
};
prisma.project.findUnique = async ({ where }) => stored.get(where.id) ?? null;
prisma.project.create = async ({ data }) => {
  const slug = data.slugHistory.create.slug;
  if (reservations.has(slug)) throw duplicate();
  const id = 3;
  reservations.set(slug, id);
  stored.set(id, { id, ...data });
  writes++;
  return { id };
};
prisma.project.update = async ({ where, data }) => {
  const slug = data.slugHistory?.create.slug;
  if (slug && reservations.has(slug)) throw duplicate();
  if (slug) reservations.set(slug, where.id);
  stored.set(where.id, { ...stored.get(where.id), ...data });
  writes++;
  return stored.get(where.id);
};

test('admin creates drafts and cannot reuse another project’s canonical or historical slug', async () => {
  const { createProject } = load('src/app/actions/createProject.ts');
  const { updateProject } = load('src/app/actions/updateProject.ts');
  assert.equal((await createProject({ ...input, slug: 'previous-name' })).success, false);
  assert.equal((await updateProject({ ...input, id: 1, slug: 'existing' })).success, false);
  assert.equal(writes, 0);
  const created = await createProject({ ...input, slug: 'new-project' });
  assert.equal(created.success, true);
  assert.equal(stored.get(created.projectId).isActive, false);
  assert.equal(reservations.get('new-project'), created.projectId);
  assert.equal(
    (await updateProject({ ...input, id: 1, slug: 'updated-name', isActive: true })).success,
    true,
  );
  assert.equal(stored.get(1).slug, 'updated-name');
  assert.equal(reservations.get('updated-name'), 1);
  assert.equal(reservations.get('project-1'), 1);
  assert.equal(reservations.get('previous-name'), 1);
  assert.equal((await updateProject({ ...input, id: 1, slug: 'previous-name' })).success, true);
  assert.equal(stored.get(1).slug, 'previous-name');
  assert.equal(reservations.get('updated-name'), 1);
});

test('pre-migration database keeps actual projects readable without swallowing unrelated errors', async () => {
  const { getProjects, getProjectDetail, getProjectDetailBySlug } = load(
    'src/app/actions/getProjects.ts',
  );
  const { isMissingProjectSchema } = load('src/features/projects/projectSchemaCompatibility.ts');
  const missing = Object.assign(
    new Error('The column `Project.slug` does not exist in the current database.'),
    { code: 'P2022', meta: { modelName: 'Project', column: 'Project.slug' } },
  );
  const unrelated = Object.assign(new Error('Column missing'), {
    code: 'P2022',
    meta: { column: 'User.slug' },
  });
  const connectivity = Object.assign(new Error('Cannot contact server'), { code: 'P1001' });
  assert.equal(isMissingProjectSchema(missing), true);
  assert.equal(isMissingProjectSchema(unrelated), false);
  assert.equal(isMissingProjectSchema(connectivity), false);
  assert.equal(
    isMissingProjectSchema({ code: 'P2021', meta: { table: 'public.ProjectSlug' } }),
    true,
  );
  assert.equal(isMissingProjectSchema({ code: 'P2021', meta: { table: 'public.User' } }), false);
  const original = prisma.project.findFirst;
  const originalMany = prisma.project.findMany;
  record = {
    ...input,
    id: 12,
    isActive: true,
    slug: 'modern-name',
    photos: ['/images/cover.webp'],
  };
  const queries = [];
  prisma.project.findMany = async (query) => {
    queries.push(query);
    if (query.select.slug) throw missing;
    return [Object.fromEntries(Object.keys(query.select).map((key) => [key, record[key]]))];
  };
  prisma.project.findFirst = async (query) => {
    if (query.select.slug) throw missing;
    return original(query);
  };
  try {
    const list = await getProjects('application');
    assert.equal(list[0].detailSlug, 'project-12');
    assert.deepEqual(queries[1].where, { isActive: true, category: 'application' });
    assert.equal(queries[1].select.slug, undefined);
    const detail = await getProjectDetail(12);
    assert.equal(detail.detailSlug, 'project-12');
    assert.deepEqual(detail.galleryMeta, []);
    assert.equal(detail.githubLink, null);
    assert.equal(await getProjectDetailBySlug('modern-name'), null);
    record.isActive = false;
    assert.equal(await getProjectDetail(12), null);
    prisma.project.findMany = async () => {
      throw unrelated;
    };
    await assert.rejects(getProjects(), (error) => error === unrelated);
    prisma.project.findMany = async () => {
      throw connectivity;
    };
    await assert.rejects(getProjects(), (error) => error === connectivity);
  } finally {
    prisma.project.findFirst = original;
    prisma.project.findMany = originalMany;
  }
});

test('admin can inspect previous records while writes wait for the migration', async () => {
  const { getAdminProjects } = load('src/app/actions/getAdminProjects.ts');
  const { getProjectByIdAdmin } = load('src/app/actions/getProjectByIdAdmin.ts');
  const { createProject } = load('src/app/actions/createProject.ts');
  const missing = Object.assign(
    new Error('The column `Project.slug` does not exist in the current database.'),
    { code: 'P2022', meta: { column: 'Project.slug' } },
  );
  const entry = {
    ...input,
    id: 12,
    slug: null,
    isActive: true,
    projectLink: input.githubLink,
    viewCount: 5,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const old = {
    many: prisma.project.findMany,
    unique: prisma.project.findUnique,
    create: prisma.project.create,
  };
  const selectFields = (query) => {
    if (query.select.slug) throw missing;
    return Object.fromEntries(Object.keys(query.select).map((key) => [key, entry[key]]));
  };
  prisma.project.findMany = async (query) => [selectFields(query)];
  prisma.project.findUnique = async (query) => (query.where.id === 12 ? selectFields(query) : null);
  prisma.project.create = async () => {
    throw missing;
  };
  try {
    const list = await getAdminProjects();
    assert.equal(list[0].slug, 'project-12');
    assert.equal(list[0].schemaPending, true);
    assert.equal(list[0].githubLink, input.githubLink);
    assert.equal((await getProjectByIdAdmin(12)).schemaPending, true);
    assert.equal(await getProjectByIdAdmin(999), null);
    assert.match((await createProject(input)).message, /مهاجرت دیتابیس/);
  } finally {
    prisma.project.findMany = old.many;
    prisma.project.findUnique = old.unique;
    prisma.project.create = old.create;
  }
});

test('Dero import fixture matches the reviewed sample and uses stable images without inventing a year', () => {
  const { validateProjectInput } = load('src/features/projects/projectDetails.ts');
  const fixture = JSON.parse(readFileSync(resolve(root, 'prisma/data/dero-project.json'), 'utf8'));
  assert.equal(validateProjectInput(fixture).success, true);
  assert.equal(fixture.slug, 'dero');
  assert.equal(fixture.name, 'درو');
  assert.equal(fixture.year, 0);
  assert.equal(fixture.isActive, true);
  assert.equal(fixture.photos.length, 4);
  assert.equal(fixture.galleryMeta.length, 4);
  for (const path of fixture.photos) {
    assert.ok(readFileSync(resolve(root, 'public', path.slice(1))).length > 0);
  }
  const { toShowcaseProject } = load('src/views/global/projects/showcase/publicProjects.ts');
  const detail = toShowcaseProject(
    {
      ...fixture,
      id: 3,
      detailSlug: fixture.slug,
      year: '0',
      photo: fixture.photos[0],
      technologies: fixture.technologies.join(' | '),
      viewCount: '0',
    },
    fixture.photos,
  );
  assert.equal(detail.year, undefined);
  assert.equal(detail.gallery.length, 3);
  assert.equal(detail.links[0].href, fixture.githubLink);
});

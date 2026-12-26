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
    findFirst: async (query) => {
      detailQuery = query;
      return record?.id === query.where.id && record.isActive === query.where.isActive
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
    if (specifier === 'next/cache') return { unstable_cache: (callback) => callback };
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
const { getProjectDetail } = load('src/app/actions/getProjects.ts');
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

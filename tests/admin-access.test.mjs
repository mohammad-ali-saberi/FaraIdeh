import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import * as jose from 'jose';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const requirePackage = createRequire(import.meta.url);
const testSecret = 'local-admin-access-unit-test-secret-not-for-deployment';
const secret = new TextEncoder().encode(testSecret);
const adminSessionId = '99999999-8888-4777-8666-555555555555';
const now = new Date('2025-01-01T00:00:00Z');
const admin = {
  id: 11,
  username: 'demo_admin',
  role: 'admin',
  isActive: true,
  isProtected: false,
  email: 'demo@example.invalid',
  fullName: 'Demo Admin',
  photo: null,
  lastLogin: null,
  createdAt: now,
  updatedAt: now,
  password: 'synthetic-hash-not-a-real-credential',
};
const target = { ...admin, id: 12, username: 'demo_target', role: 'user' };
let cookie;
let currentUser;
let dbUnavailable;
let writes;
let reads;
let authReads;
let headerBannerRows;

function projectFields(row, select) {
  if (!row) return null;
  return select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : row;
}

const prisma = new Proxy(
  {},
  {
    get(_unused, model) {
      if (model === '$transaction') return async (run) => run(prisma);
      if (model === '$queryRaw') {
        return async (sql, sessionId, userId) => {
          if (sql[0].startsWith('SELECT set_config')) return [];
          authReads++;
          if (dbUnavailable) throw new Error('Test database unavailable');
          if (
            sessionId !== adminSessionId ||
            currentUser?.id !== userId ||
            !currentUser.isActive ||
            currentUser.role !== 'admin'
          )
            return [];
          return [projectFields(currentUser, { id: true, username: true, role: true })];
        };
      }
      return new Proxy(
        {},
        {
          get(_unused, operation) {
            return async (query = {}) => {
              if (
                model === 'user' &&
                operation === 'findUnique' &&
                query.select?.isActive &&
                query.select?.role &&
                !query.select?.email
              ) {
                authReads++;
                if (dbUnavailable) throw new Error('Test database unavailable');
                return projectFields(
                  currentUser?.id === query.where.id ? currentUser : null,
                  query.select,
                );
              }
              if (
                ['create', 'update', 'upsert', 'delete', 'updateMany', 'deleteMany'].includes(
                  operation,
                )
              ) {
                writes.push({ model, operation, query });
                return { id: model === 'headerBanner' ? (query.where?.id ?? 12) : 12 };
              }
              reads.push({ model, operation, query });
              if (model === 'user' && operation === 'findMany')
                return [projectFields(admin, query.select)];
              if (model === 'user' && operation === 'findUnique') {
                return projectFields(query.where.id === admin.id ? admin : target, query.select);
              }
              if (model === 'headerBanner' && operation === 'findMany') return headerBannerRows;
              if (operation === 'findMany' || operation === 'groupBy') return [];
              if (operation === 'count') return 0;
              return null;
            };
          },
        },
      );
    },
  },
);

// Transpile the actual project modules without a Next request or a real database.
// Only framework/runtime boundaries are stubbed; JWT signing and verification are real.
const cache = new Map();
function load(relativePath) {
  const filename = resolve(root, relativePath);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const source = readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  function resolveImport(specifier) {
    if (specifier === 'server-only') return {};
    if (specifier === 'jose') return jose;
    if (specifier === 'next/headers')
      return {
        cookies: async () => ({ get: () => (cookie ? { value: cookie } : undefined) }),
        headers: async () => new Headers(),
      };
    if (specifier === 'next/cache')
      return {
        revalidatePath() {},
        revalidateTag() {},
        unstable_cache(read) {
          return read;
        },
        unstable_noStore() {},
      };
    let file;
    if (specifier.startsWith('@/')) file = resolve(root, 'src', specifier.slice(2));
    else if (specifier.startsWith('.')) file = resolve(dirname(filename), specifier);
    else return requirePackage(specifier);
    if (file === resolve(root, 'src/libs/prisma')) return { prisma };
    if (file === resolve(root, 'src/libs/jwtSecret')) return { JWT_SECRET: secret };
    if (/\.[cm]js$/.test(file)) return requirePackage(file);
    return load(file.endsWith('.ts') ? file : file + '.ts');
  }
  // The test executes only version-controlled source modules.
  Function('require', 'module', 'exports', outputText)(resolveImport, mod, mod.exports);
  return mod.exports;
}
const auth = load('src/libs/auth.ts');
const actions = {
  createAchievement: ['createAchievement'],
  createBlog: ['createBlog'],
  createProject: ['createProject'],
  createSlider: ['createSlider'],
  createTeamMember: ['createTeamMember'],
  createUser: ['createUser'],
  deleteSlider: ['deleteSlider'],
  deleteTeamMember: ['deleteTeamMember'],
  deleteUser: ['deleteUser'],
  getAchievements: ['deleteAchievement', 'getAchievementById'],
  getAdminBlogs: ['getAdminBlogs'],
  getAdminProjects: ['getAdminProjects'],
  getBlogBySlugAdmin: ['getBlogBySlug'],
  getDashboardStats: ['getDashboardStats'],
  getFeedbacks: ['getFeedbacks'],
  getNewsletterSubscriptions: ['getLatestNewsletterSubscriptions'],
  getOrders: ['getOrders'],
  getProfile: ['getProfile'],
  getProjectByIdAdmin: ['getProjectByIdAdmin'],
  getSliders: ['getSliders'],
  getSocialMedia: ['getSocialMedia'],
  getTeamMembers: ['getTeamMemberById'],
  getTermsPage: ['getTermsPage'],
  getUserById: ['getUserById'],
  getUsers: ['getUsers'],
  toggleBlogPublish: ['toggleBlogPublish'],
  toggleProjectActive: ['toggleProjectActive'],
  toggleSliderActive: ['toggleSliderActive'],
  trackPageView: ['getTotalPageViews', 'getPageViewsStats'],
  updateAchievement: ['updateAchievement'],
  updateBlog: ['updateBlog'],
  updateProfile: ['updateProfile'],
  updateProject: ['updateProject'],
  updateSocialMedia: ['updateSocialMedia'],
  updateTeamMember: ['updateTeamMember'],
  updateTermsPage: ['updateTermsPage'],
  updateUser: ['updateUser'],
};
const entryPoints = Object.entries(actions).flatMap(([name, names]) =>
  names.map((fn) => [name + '.' + fn, load('src/app/actions/' + name + '.ts')[fn]]),
);
const normalToken = await auth.createToken({
  id: admin.id,
  username: admin.username,
  role: 'admin',
  sessionId: adminSessionId,
});
const writerToken = await auth.createToken({
  id: admin.id,
  username: admin.username,
  role: 'writer',
});
const expiredToken = await new jose.SignJWT({
  id: admin.id,
  username: admin.username,
  role: 'admin',
})
  .setProtectedHeader({ alg: 'HS256' })
  .setJti(adminSessionId)
  .setExpirationTime(1)
  .sign(secret);
const invalidClaims = await new jose.SignJWT({ id: '11', username: admin.username, role: 'admin' })
  .setProtectedHeader({ alg: 'HS256' })
  .setExpirationTime('1h')
  .sign(secret);
function reset(token, user = admin, unavailable = false) {
  cookie = token;
  currentUser = user;
  dbUnavailable = unavailable;
  reads = [];
  writes = [];
  authReads = 0;
  headerBannerRows = [];
}
const denied = [
  ['anonymous', undefined, admin, false, 0],
  ['invalid cookie', 'invalid', admin, false, 0],
  ['expired session', expiredToken, admin, false, 0],
  ['invalid claims', invalidClaims, admin, false, 0],
  ['non-admin', writerToken, { ...admin, role: 'writer' }, false, 1],
  ['inactive user', normalToken, { ...admin, isActive: false }, false, 1],
  ['deleted user', normalToken, null, false, 1],
  ['changed role', normalToken, { ...admin, role: 'writer' }, false, 1],
  ['database unavailable', normalToken, admin, true, 1],
];

for (const [name, fn] of entryPoints) {
  for (const [scenario, token, user, unavailable, expectedAuthReads] of denied) {
    test(name + ' rejects ' + scenario, async () => {
      reset(token, user, unavailable);
      await assert.rejects(() => fn(), /Access denied|Test database unavailable/);
      assert.equal(authReads, expectedAuthReads);
      assert.equal(reads.length, 0);
      assert.equal(writes.length, 0);
    });
  }
}

test('valid active administrator resolves current identity', async () => {
  reset(normalToken, { ...admin, username: 'renamed_admin' });
  assert.deepEqual(await auth.requireAdmin(), {
    id: admin.id,
    username: 'renamed_admin',
    role: 'admin',
  });
  assert.equal(authReads, 1);
});

test('administrative user reads select only display fields', async () => {
  reset(normalToken);
  const users = await load('src/app/actions/getUsers.ts').getUsers();
  const user = await load('src/app/actions/getUserById.ts').getUserById(target.id);
  const profile = await load('src/app/actions/getProfile.ts').getProfile();
  for (const row of [users[0], user, profile]) {
    assert.ok(row);
    assert.equal('password' in row, false);
    assert.ok(row.username);
  }
  assert.equal(profile.id, admin.id);
});

test('authorized user mutation reaches the database for a permitted target', async () => {
  reset(normalToken);
  const result = await load('src/app/actions/deleteUser.ts').deleteUser(target.id);
  assert.equal(result.success, true);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].model, 'user');
  assert.equal(writes[0].operation, 'delete');
});

test('public achievement and team lists remain accessible without a login', async () => {
  reset(undefined);
  assert.deepEqual(await load('src/app/actions/getAchievements.ts').getAchievements(), []);
  assert.deepEqual(await load('src/app/actions/getTeamMembers.ts').getTeamMembers(), []);
  assert.equal(authReads, 0);
  assert.equal(reads.length, 2);
});

test('verification requires expiry and accepts only valid signed claims', async () => {
  const claims = { id: admin.id, username: admin.username, role: 'admin' };
  const noExpiry = await new jose.SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).sign(secret);
  const wrongSignature = await new jose.SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode('different-synthetic-secret'));
  const unknownRole = await new jose.SignJWT({ ...claims, role: 'unknown' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret);
  const legacyAdmin = await new jose.SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret);
  const invalidSessionId = await new jose.SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .setJti('invalid-session-id')
    .sign(secret);
  assert.equal(await auth.verifyToken(noExpiry), null);
  assert.equal(await auth.verifyToken(wrongSignature), null);
  assert.equal(await auth.verifyToken(unknownRole), null);
  assert.equal(await auth.verifyToken(legacyAdmin), null);
  assert.equal(await auth.verifyToken(invalidSessionId), null);
  assert.deepEqual(await auth.verifyToken(normalToken), { ...claims, sessionId: adminSessionId });
  const issued = jose.decodeJwt(normalToken);
  assert.equal(issued.exp - issued.iat, 8 * 60 * 60);
});

const bannerActions = load('src/app/actions/projectBannerActions.ts');
const bannerData = load('src/features/projects/projectBannerData.ts');
const { projectBannerImageUrl } = load('src/features/projects/projectBanners.ts');
const { projectWebsite } = load('src/features/projects/projectLinks.ts');

for (const [scenario, token, user, unavailable] of denied) {
  test('project banner admin access rejects ' + scenario, async () => {
    reset(token, user, unavailable);
    assert.equal(
      (await bannerActions.createProjectBanner('https://example.com/banner.webp')).success,
      false,
    );
    assert.equal((await bannerActions.deleteProjectBanner(1)).success, false);
    assert.equal((await bannerActions.toggleProjectBannerActive(1, false)).success, false);
    assert.ok((await bannerData.getAdminProjectBanners()).error);
    assert.equal(reads.length, 0);
    assert.equal(writes.length, 0);
  });
}

test('project banner admin validation rejects unsafe input and allows valid writes', async () => {
  reset(normalToken);
  assert.equal(
    (await bannerActions.createProjectBanner('http://example.com/banner.webp')).success,
    false,
  );
  assert.equal((await bannerActions.deleteProjectBanner(-1)).success, false);
  assert.equal((await bannerActions.toggleProjectBannerActive(1, 'false')).success, false);
  assert.equal(writes.length, 0);
  assert.equal(
    (await bannerActions.createProjectBanner('https://example.com/banner.webp')).success,
    true,
  );
  assert.equal((await bannerActions.deleteProjectBanner(1)).success, true);
  assert.equal((await bannerActions.toggleProjectBannerActive(1, false)).success, true);
  assert.equal(writes.length, 3);
  assert.ok(writes.every((write) => write.model === 'projectBanner'));
});

test('public banner listing only queries active banners without an admin session', async () => {
  reset(undefined);
  assert.deepEqual(await bannerData.getPublicProjectBanners(), []);
  assert.equal(authReads, 0);
  assert.equal(writes.length, 0);
  assert.equal(reads[0].model, 'projectBanner');
  assert.deepEqual(reads[0].query.where, { isActive: true });
});

const { saveHeaderBanner } = load('src/app/actions/saveHeaderBanner.ts');
const { getAdminHeaderBanners, getPublicHeaderBanners } = load(
  'src/features/header-banners/headerBannerData.ts',
);

for (const [scenario, token, user, unavailable] of denied) {
  test('header banner admin access rejects ' + scenario, async () => {
    reset(token, user, unavailable);
    assert.ok((await saveHeaderBanner(1, {}, new FormData())).error);
    assert.ok((await saveHeaderBanner(null, {}, new FormData())).error);
    await assert.rejects(() => getAdminHeaderBanners(), /Access denied|Test database unavailable/);
    assert.equal(reads.length, 0);
    assert.equal(writes.length, 0);
  });
}

test('header banner writes validate both links and allow adding or updating banners', async () => {
  reset(normalToken);
  const form = new FormData();
  form.set('photo', 'http://example.com/banner.webp');
  form.set('linkUrl', 'https://fara-pet.ir/');
  assert.ok((await saveHeaderBanner(1, {}, form)).error);
  assert.ok((await saveHeaderBanner(null, {}, form)).error);
  form.set('photo', 'https://example.com/banner.webp');
  form.set('linkUrl', 'javascript:alert(1)');
  assert.ok((await saveHeaderBanner(1, {}, form)).error);
  assert.equal(writes.length, 0);

  form.set('linkUrl', 'https://fara-pet.ir/#features');
  assert.ok((await saveHeaderBanner(0, {}, form)).error);
  form.delete('photo');
  assert.ok((await saveHeaderBanner(null, {}, form)).error);
  form.set('photo', 'https://example.com/banner.webp');
  const banner = {
    id: 3,
    photo: 'https://example.com/banner.webp',
    linkUrl: 'https://fara-pet.ir/#features',
    isActive: false,
  };
  assert.deepEqual(await saveHeaderBanner(3, {}, form), { banner });
  assert.deepEqual(await saveHeaderBanner(null, {}, form), { banner: { ...banner, id: 12 } });
  const { id, ...data } = banner;
  assert.deepEqual(writes, [
    { model: 'headerBanner', operation: 'update', query: { where: { id }, data } },
    { model: 'headerBanner', operation: 'create', query: { data } },
  ]);
  assert.deepEqual(await getAdminHeaderBanners(), { banners: [] });
});

test('public header banners require an active slot with a valid image', async () => {
  reset(undefined);
  assert.deepEqual(await getPublicHeaderBanners(), []);
  const live = {
    id: 2,
    photo: 'https://example.com/banner.webp',
    linkUrl: 'https://fara-pet.ir/',
    isActive: true,
  };
  const third = { ...live, id: 3 };
  const fourth = { ...live, id: 4 };
  headerBannerRows = [{ ...live, id: 1, photo: null }, live, third, fourth];
  assert.deepEqual(await getPublicHeaderBanners(), [live, third, fourth]);
  headerBannerRows = [
    { ...live, id: 1, photo: 'http://example.com/banner.webp' },
    { ...live, isActive: false },
  ];
  assert.deepEqual(await getPublicHeaderBanners(), []);
  assert.equal(authReads, 0);
  assert.equal(writes.length, 0);
});

test('project image and website URL helpers reject unsafe schemes and credentials', () => {
  for (const input of [
    'javascript:alert(1)',
    'http://example.com/banner.webp',
    'https://user:pass@example.com/a',
    'https://127.0.0.1/a',
    'https://host.internal/a',
  ]) {
    assert.equal(projectBannerImageUrl(input), undefined);
  }
  assert.equal(
    projectBannerImageUrl('https://example.com/banner.webp'),
    'https://example.com/banner.webp',
  );
  for (const input of [
    'javascript:alert(1)',
    '//example.com',
    'https://user:pass@example.com',
    'https://example.com\\foo',
  ]) {
    assert.equal(projectWebsite(input), undefined);
  }
  assert.equal(projectWebsite('example.com'), 'https://example.com/');
});

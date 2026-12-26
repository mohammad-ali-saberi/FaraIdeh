import { PrismaClient } from '@prisma/client';
import { spawnSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apply = process.argv.includes('--apply');
const banner = '20261224124000_add_project_banners';
const showcase = '20261226133000_project_showcase_fields';
const approved = new Set([banner, showcase]);
const newFields = [
  'slug',
  'githubLink',
  'figmaLink',
  'latinName',
  'headline',
  'status',
  'facts',
  'overview',
  'outcome',
  'contributors',
  'galleryMeta',
];

if (process.argv.includes('--help')) {
  console.log('Usage: node scripts/repair-project-database.mjs [--apply]');
  console.log(
    'Without --apply: read-only preflight and disposable PostgreSQL tests. With --apply: test, backup, deploy only approved migrations, verify.',
  );
  process.exit(0);
}
if (process.argv.slice(2).some((arg) => arg !== '--apply')) {
  throw new Error('Unknown argument. Use --help.');
}

process.chdir(root);
const configured = parseEnv(readFileSync(join(root, '.env'), 'utf8')).DATABASE_URL;
if (!configured) throw new Error('DATABASE_URL is missing from the project .env.');
if (process.env.DATABASE_URL && process.env.DATABASE_URL !== configured)
  throw new Error(
    'The terminal has a different DATABASE_URL override. Open a clean project terminal.',
  );
for (const file of ['.env.local', '.env.development', '.env.development.local']) {
  const path = join(root, file);
  if (existsSync(path)) {
    const override = parseEnv(readFileSync(path, 'utf8')).DATABASE_URL;
    if (override && override !== configured)
      throw new Error(
        file +
          ' has a different database target. Review the active application database before applying.',
      );
  }
}
process.env.DATABASE_URL = configured;
const target = new URL(process.env.DATABASE_URL);
if (
  target.hostname !== 'db.prisma.io' ||
  (target.searchParams.get('schema') ?? 'public') !== 'public'
) {
  throw new Error(
    'Unexpected database target. This repair is limited to the existing Prisma PostgreSQL database and public schema.',
  );
}
const prisma = new PrismaClient();
const container = 'faraideh-migration-test-' + randomBytes(6).toString('hex');
let containerStarted = false;
let backupVerified = false;
const remoteUrl = target.toString();

function safeOutput(value) {
  return String(value ?? '')
    .replaceAll(remoteUrl, '[DATABASE_URL]')
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[DATABASE_URL]');
}
function run(command, args, { input, env = process.env, timeout = 180000, quiet = false } = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    input,
    env,
    timeout,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  if (!quiet) {
    if (result.stdout) process.stdout.write(safeOutput(result.stdout));
    if (result.stderr) process.stderr.write(safeOutput(result.stderr));
  }
  if (result.error || result.status !== 0)
    throw new Error(
      command +
        ' failed: ' +
        (result.error?.message || safeOutput(result.stderr)?.trim() || 'exit ' + result.status),
    );
  return result.stdout?.trim() || '';
}
const hash = (text) => createHash('sha256').update(text).digest('hex');
const prismaCli = join(root, 'node_modules', 'prisma', 'build', 'index.js');

async function preflight() {
  const migrations = readdirSync(join(root, 'prisma', 'migrations'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const rows = await prisma.$queryRawUnsafe(
    'SELECT migration_name, checksum, finished_at, rolled_back_at FROM public."_prisma_migrations" ORDER BY started_at',
  );
  if (rows.some((row) => !row.finished_at && !row.rolled_back_at))
    throw new Error(
      'There is an unresolved failed migration. Stop and review migration history, do not reset.',
    );
  const finished = rows.filter((row) => row.finished_at && !row.rolled_back_at);
  const applied = new Set(finished.map((row) => row.migration_name));
  for (const row of finished) {
    if (!migrations.includes(row.migration_name))
      throw new Error('Unexpected database migration: ' + row.migration_name);
    const sql = readFileSync(
      join(root, 'prisma', 'migrations', row.migration_name, 'migration.sql'),
      'utf8',
    );
    const lf = sql.replace(/\r\n/g, '\n');
    if (![hash(sql), hash(lf), hash(lf.replace(/\n/g, '\r\n'))].includes(row.checksum))
      throw new Error('Migration checksum differs: ' + row.migration_name);
  }
  const pending = migrations.filter((name) => !applied.has(name));
  if (pending.some((name) => !approved.has(name)))
    throw new Error('Unapproved pending migration: ' + pending.join(', '));
  if (migrations.slice(0, migrations.length - pending.length).some((name) => !applied.has(name)))
    throw new Error('Noncontiguous migration history. Stop and review.');
  const columns = await prisma.$queryRawUnsafe(
    "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Project'",
  );
  const colSet = new Set(columns.map((row) => row.column_name));
  if (!colSet.has('id') || !colSet.has('name'))
    throw new Error('Project table is not in the expected state.');
  const tables = await prisma.$queryRawUnsafe(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('ProjectSlug','ProjectBanner')",
  );
  const tableSet = new Set(tables.map((row) => row.table_name));
  if (pending.includes(showcase)) {
    if (newFields.some((field) => colSet.has(field)) || tableSet.has('ProjectSlug'))
      throw new Error('Showcase schema is partially or manually applied. Review before migrating.');
  } else if (newFields.some((field) => !colSet.has(field)) || !tableSet.has('ProjectSlug')) {
    throw new Error('Showcase migration history disagrees with database schema.');
  }
  if (pending.includes(banner) === tableSet.has('ProjectBanner'))
    throw new Error('Banner migration history disagrees with database schema.');
  const version = await prisma.$queryRawUnsafe(
    "SELECT current_setting('server_version_num') AS version",
  );
  const major = Math.floor(Number(version[0].version) / 10000);
  if (!Number.isInteger(major) || major < 13 || major > 30)
    throw new Error('Unsupported PostgreSQL version.');
  const before = await prisma.$queryRawUnsafe(
    'SELECT id, "isActive", md5((to_jsonb(p) - ARRAY[\'' +
      newFields.join("','") +
      '\'])::text) AS checksum FROM public."Project" p ORDER BY id',
  );
  console.log(
    'Existing projects:',
    before.length,
    '| Pending migrations:',
    pending.join(', ') || 'none',
    '| PostgreSQL:',
    major,
  );
  return { pending, major, before };
}

async function testMigration(major) {
  run('docker', ['info', '--format', '{{.ServerVersion}}'], { quiet: true });
  const password = randomBytes(18).toString('hex');
  run(
    'docker',
    [
      'run',
      '--detach',
      '--rm',
      '--name',
      container,
      '--publish',
      '127.0.0.1::5432',
      '--env',
      'POSTGRES_PASSWORD=' + password,
      'postgres:' + major + '-alpine',
    ],
    { timeout: 300000 },
  );
  containerStarted = true;
  let ready = false;
  for (let i = 0; i < 60; i++) {
    const status = spawnSync('docker', ['exec', container, 'pg_isready', '-U', 'postgres'], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: 5000,
    });
    if (status.status === 0) {
      ready = true;
      break;
    }
    await delay(1000);
  }
  if (!ready) throw new Error('Disposable PostgreSQL did not become ready.');
  const port = run('docker', ['port', container, '5432/tcp'], { quiet: true }).match(
    /127\.0\.0\.1:(\d+)/,
  )?.[1];
  if (!port) throw new Error('Could not identify isolated PostgreSQL port.');
  const env = {
    ...process.env,
    PROJECT_MIGRATION_TEST_DATABASE_URL:
      'postgresql://postgres:' + password + '@127.0.0.1:' + port + '/postgres',
  };
  run(process.execPath, ['--test', 'tests/project-migration.test.mjs'], { env });
  console.log('Disposable migration tests passed.');
}

function backup() {
  // pg_dump supports libpq parameters, not Prisma-specific query arguments. No URL is printed or passed as a CLI argument.
  const url = new URL(remoteUrl);
  for (const key of [
    'schema',
    'connection_limit',
    'pool_timeout',
    'pgbouncer',
    'statement_cache_size',
    'socket_timeout',
  ])
    url.searchParams.delete(key);
  const dir = join(process.env.LOCALAPPDATA || homedir(), 'FaraIdeh', 'database-backups');
  mkdirSync(dir, { recursive: true });
  const path = join(
    dir,
    'faraideh-before-project-migration-' + new Date().toISOString().replace(/[:.]/g, '-') + '.dump',
  );
  run(
    'docker',
    [
      'exec',
      '-i',
      container,
      'sh',
      '-ec',
      'IFS= read -r db_url; pg_dump --dbname="$db_url" --format=custom --no-owner --no-privileges --file=/tmp/faraideh-backup.dump; pg_restore --list /tmp/faraideh-backup.dump >/dev/null',
    ],
    { input: url.toString() + '\n', timeout: 300000, quiet: true },
  );
  run('docker', ['cp', container + ':/tmp/faraideh-backup.dump', path], { quiet: true });
  if (statSync(path).size === 0) throw new Error('Database backup is empty.');
  backupVerified = true;
  console.log('Verified database dump saved privately to:', path);
}

try {
  const initial = await preflight();
  if (!initial.pending.length) {
    console.log('Database schema is already current. No migration needed.');
  } else {
    await testMigration(initial.major);
    if (!apply) {
      console.log(
        'Read-only checks passed. To back up and apply the approved migrations, rerun with --apply.',
      );
    } else {
      const checked = await preflight();
      if (JSON.stringify(checked.pending) !== JSON.stringify(initial.pending))
        throw new Error('Pending migrations changed during test. Re-run preflight.');
      backup();
      if (!backupVerified) throw new Error('Backup not verified.');
      run(process.execPath, [prismaCli, 'migrate', 'deploy'], { timeout: 180000 });
      run(process.execPath, [prismaCli, 'migrate', 'status']);
      const after = await preflight();
      if (after.pending.length) throw new Error('Some migrations remain pending.');
      if (initial.pending.includes(showcase)) {
        const missingAliases = await prisma.$queryRawUnsafe(
          'SELECT p.id FROM public."Project" p LEFT JOIN public."ProjectSlug" s ON s.slug = p.slug AND s."projectId" = p.id WHERE p.slug IS NULL OR s.slug IS NULL',
        );
        const originalIds = new Set(checked.before.map((row) => row.id));
        if (missingAliases.some((row) => originalIds.has(row.id)))
          throw new Error('Some legacy projects are missing their slug or registry entry.');
      }
      const beforeMap = new Map(checked.before.map((row) => [row.id, row.checksum]));
      const afterMap = new Map(after.before.map((row) => [row.id, row.checksum]));
      const changed = [...beforeMap].filter(([id, sum]) => afterMap.get(id) !== sum);
      if (changed.length)
        throw new Error(
          'Existing project rows changed (including possible concurrent edits). Review the backup; do not reset.',
        );
      console.log(
        'SUCCESS: approved migrations applied; all prior projects preserved. Refresh localhost.',
      );
    }
  }
} catch (error) {
  console.error('REPAIR STOPPED:', safeOutput(error.message));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  if (containerStarted) {
    try {
      run('docker', ['stop', container], { quiet: true, timeout: 30000 });
    } catch {
      console.error(
        'Disposable container cleanup failed; stop only ' + container + ' in Docker Desktop.',
      );
    }
  }
}

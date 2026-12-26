import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import pg from 'pg';

// Supply an explicit disposable PostgreSQL database. Never fall back to DATABASE_URL.
const url = process.env.PROJECT_MIGRATION_TEST_DATABASE_URL;
test(
  'project showcase migration preserves legacy rows and enforces slug ownership',
  { skip: !url },
  async () => {
    const client = new pg.Client({ connectionString: url });
    const schema = 'showcase_test_' + randomUUID().replaceAll('-', '');
    await client.connect();
    let created = false;
    try {
      await client.query('CREATE SCHEMA "' + schema + '"');
      created = true;
      await client.query('SET search_path TO "' + schema + '"');
      const oldMigration = readFileSync(
        new URL('../prisma/migrations/20260715104000_init_postgres/migration.sql', import.meta.url),
        'utf8',
      );
      const oldTable = oldMigration
        .match(/CREATE TABLE "public"\."Project" \([\s\S]*?\);/)[0]
        .replace('"public".', '');
      await client.query(oldTable);
      await client.query(`INSERT INTO "Project" ("name", "description", "year", "category", "photos", "technologies", "projectLink", "viewCount", "isActive", "updatedAt") VALUES
      ('First', 'Legacy content', 2024, 'website', '["/images/old.webp"]', '["React"]', 'https://example.com', 9, true, now()),
      ('Second', 'Draft content', 2025, 'application', '[]', '[]', 'https://github.com/example/test', 3, false, now())`);
      const oldFields =
        'id, name, description, year, category, photos, technologies, "projectLink", "viewCount", "isActive", "createdAt", "updatedAt"';
      const before = (await client.query('SELECT ' + oldFields + ' FROM "Project" ORDER BY id'))
        .rows;
      const bannerMigration = readFileSync(
        new URL(
          '../prisma/migrations/20261224124000_add_project_banners/migration.sql',
          import.meta.url,
        ),
        'utf8',
      );
      await client.query(bannerMigration);
      assert.equal(
        (await client.query('SELECT count(*)::int AS count FROM "ProjectBanner"')).rows[0].count,
        0,
      );
      assert.deepEqual(
        (await client.query('SELECT ' + oldFields + ' FROM "Project" ORDER BY id')).rows,
        before,
      );
      const migration = readFileSync(
        new URL(
          '../prisma/migrations/20261226133000_project_showcase_fields/migration.sql',
          import.meta.url,
        ),
        'utf8',
      );
      await client.query(migration);
      assert.deepEqual(
        (await client.query('SELECT ' + oldFields + ' FROM "Project" ORDER BY id')).rows,
        before,
      );
      assert.deepEqual(
        (
          await client.query(
            'SELECT id, slug, facts, overview, contributors, "galleryMeta" FROM "Project" ORDER BY id',
          )
        ).rows,
        [
          { id: 1, slug: 'project-1', facts: [], overview: [], contributors: [], galleryMeta: [] },
          { id: 2, slug: 'project-2', facts: [], overview: [], contributors: [], galleryMeta: [] },
        ],
      );
      assert.deepEqual(
        (await client.query('SELECT slug, "projectId" FROM "ProjectSlug" ORDER BY slug')).rows,
        [
          { slug: 'project-1', projectId: 1 },
          { slug: 'project-2', projectId: 2 },
        ],
      );
      await client.query('BEGIN');
      await client.query('UPDATE "Project" SET slug = $1 WHERE id = 1', ['dero']);
      await client.query('INSERT INTO "ProjectSlug" (slug, "projectId") VALUES ($1, 1)', ['dero']);
      await client.query('COMMIT');
      await assert.rejects(client.query('UPDATE "Project" SET slug = $1 WHERE id = 2', ['dero']), {
        code: '23505',
      });
      await assert.rejects(
        client.query('INSERT INTO "ProjectSlug" (slug, "projectId") VALUES ($1, 2)', ['project-1']),
        { code: '23505' },
      );
      await assert.rejects(
        client.query('INSERT INTO "ProjectSlug" (slug, "projectId") VALUES ($1, 999)', ['unknown']),
        { code: '23503' },
      );
      assert.equal(
        (await client.query('SELECT "projectId" FROM "ProjectSlug" WHERE slug = $1', ['project-1']))
          .rows[0].projectId,
        1,
      );
    } finally {
      if (created) {
        await client.query('ROLLBACK');
        await client.query('DROP SCHEMA "' + schema + '" CASCADE');
      }
      await client.end();
    }
  },
);

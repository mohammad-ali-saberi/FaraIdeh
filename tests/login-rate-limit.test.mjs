import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { loadSource } from './helpers/load-source.mjs';

const testSecret = new TextEncoder().encode('synthetic-login-rate-limit-test-key');

function loadLimiter(prisma) {
  return loadSource(new URL('../src/libs/loginRateLimit.ts', import.meta.url), {
    'server-only': {},
    './prisma': { prisma },
    './jwtSecret': { JWT_SECRET: testSecret },
  });
}

function requestHeaders(ip) {
  return new Headers({ 'x-vercel-forwarded-for': ip });
}

const admin = {
  id: 1,
  username: 'admin',
  password: 'synthetic-hash',
  role: 'admin',
  isActive: true,
};
const reservation = { key: 'reservation', attempts: 1, expiresAt: new Date() };
const sourceKey = 'c1'.repeat(32);
const redirected = new Error('redirected');

function setupLogin(t) {
  const calls = [];
  const events = [];
  const state = {
    user: admin,
    attempt: reservation,
    passwordMatches: true,
    sessionId: 'admin-session',
  };
  const headers = requestHeaders('192.0.2.3');
  const login = loadSource(new URL('../src/app/actions/login.ts', import.meta.url), {
    '@/libs/auth': {
      isUserRole: (role) => role === 'admin',
      comparePassword: async (password, hash) => {
        calls.push(['compare', password, hash]);
        return state.passwordMatches;
      },
      createToken: async (claims) => {
        calls.push(['token', claims]);
        return 'synthetic-token';
      },
      setAuthCookie: async (token, role) => calls.push(['cookie', token, role]),
    },
    '@/libs/adminSession': {
      startAdminSession: async (id, passwordHash, factor, receivedAttempt, source) => {
        calls.push(['session', id, passwordHash, factor, receivedAttempt, source]);
        if (state.clearError) throw state.clearError;
        return state.sessionId;
      },
    },
    '@/libs/loginRateLimit': {
      getLoginSourceKey: () => sourceKey,
      reserveLoginAttempt: async (username, receivedHeaders) => {
        calls.push(['reserve', username, receivedHeaders]);
        if (state.storeError) throw state.storeError;
        return state.attempt;
      },
      clearLoginFailures: async (attempt) => {
        calls.push(['clear', attempt]);
        if (state.clearError) throw state.clearError;
      },
    },
    '@/libs/adminSecurityAudit': {
      recordAdminEvent: async (event) => events.push(event),
      recordAdminThrottle: async (source, reason) => events.push({ sourceKey: source, reason }),
    },
    '@/libs/prisma': {
      prisma: {
        adminMfa: { findUnique: async () => ({ userId: admin.id }) },
        user: {
          findUnique: async () => {
            calls.push(['lookup']);
            return state.user;
          },
          update: async () => calls.push(['lastLogin']),
        },
      },
    },
    'next/headers': { headers: async () => headers },
    'next/navigation': {
      redirect: (path) => {
        calls.push(['redirect', path]);
        throw redirected;
      },
    },
  });
  t.mock.method(console, 'error', () => {});
  return { login: login.loginUser, calls, events, state, headers };
}

test('login rejects malformed inputs and checks throttling before looking up a user', async (t) => {
  const { login, calls, events, state, headers } = setupLogin(t);
  assert.equal((await login({}, 'password')).error, 'INVALID_INPUT');
  assert.equal((await login('admin', null)).error, 'INVALID_INPUT');
  assert.deepEqual(calls, []);

  state.attempt = null;
  assert.equal((await login('admin', 'password')).error, 'RATE_LIMITED');
  assert.deepEqual(calls, [['reserve', 'admin', headers]]);
  assert.deepEqual(events, [{ sourceKey, reason: 'LOGIN' }]);
});

test('unknown, inactive and incorrect-password accounts get the same response', async (t) => {
  const { login, calls, events, state } = setupLogin(t);
  state.passwordMatches = false;
  const invalid = await login('admin', 'password');
  assert.equal(invalid.error, 'INVALID_CREDENTIALS');

  state.user = { ...admin, isActive: false };
  state.passwordMatches = true;
  assert.deepEqual(await login('admin', 'password'), invalid);
  state.user = null;
  assert.deepEqual(await login('unknown', 'password'), invalid);
  const comparisons = calls.filter(([operation]) => operation === 'compare');
  assert.equal(comparisons.length, 3);
  assert.match(comparisons[2][2], /^\$2b\$10\$/);
  assert.ok(calls.every(([name]) => ['reserve', 'lookup', 'compare'].includes(name)));
  assert.deepEqual(
    events.map(({ targetUserId }) => targetUserId),
    [1, 1, undefined],
  );
  assert.ok(
    events.every(({ kind, reason }) => kind === 'LOGIN_FAILED' && reason === 'INVALID_CREDENTIALS'),
  );
});

test('successful admin login passes its reservation to the session transaction before issuing the cookie', async (t) => {
  const { login, calls } = setupLogin(t);
  await assert.rejects(login('admin', 'password', '123456'), (error) => error === redirected);
  assert.deepEqual(calls.slice(-4), [
    ['session', admin.id, admin.password, '123456', reservation, sourceKey],
    [
      'token',
      { id: admin.id, username: admin.username, role: 'admin', sessionId: 'admin-session' },
    ],
    ['cookie', 'synthetic-token', 'admin'],
    ['redirect', '/admin/dashboard'],
  ]);
});

test('login does not issue a session cookie if the shared store is unavailable', async (t) => {
  const { login, calls, state } = setupLogin(t);
  state.storeError = new Error('unavailable');
  assert.equal((await login('admin', 'password', '123456')).error, 'SERVER_ERROR');
  assert.deepEqual(
    calls.map(([name]) => name),
    ['reserve'],
  );

  state.storeError = null;
  state.clearError = new Error('unavailable after reservation');
  assert.equal((await login('admin', 'password', '123456')).error, 'SERVER_ERROR');
  assert.ok(calls.every(([name]) => name !== 'cookie' && name !== 'redirect'));
});

test('login rejects a missing or invalid second factor without issuing a cookie', async (t) => {
  const { login, calls, state } = setupLogin(t);
  assert.equal((await login('admin', 'password')).error, 'MFA_REQUIRED');
  assert.deepEqual(
    calls.map(([name]) => name),
    ['reserve', 'lookup', 'compare'],
  );
  calls.length = 0;
  state.sessionId = null;
  assert.equal((await login('admin', 'password', '123456')).error, 'INVALID_FACTOR');
  assert.deepEqual(
    calls.map(([name]) => name),
    ['reserve', 'lookup', 'compare', 'session'],
  );
});

test('IP keys use trusted Vercel headers and normalize IPv6 aliases', async (t) => {
  const keys = [];
  const { reserveLoginAttempt } = loadLimiter({
    $queryRaw: async (_sql, key) => {
      keys.push(key);
      return [];
    },
  });
  const originalVercel = process.env.VERCEL;
  t.after(() => {
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
  });

  process.env.VERCEL = '1';
  await reserveLoginAttempt('admin', requestHeaders('2001:0DB8:0:0:0:0:0:1'));
  await reserveLoginAttempt('admin', requestHeaders('2001:db8::1'));
  assert.equal(keys[0], keys[1]);

  await reserveLoginAttempt('admin', requestHeaders('::ffff:192.0.2.5'));
  await reserveLoginAttempt('admin', new Headers({ 'x-forwarded-for': '192.0.2.5' }));
  assert.equal(keys[2], keys[3]);
  assert.notEqual(keys[2], keys[0]);

  await reserveLoginAttempt('admin', requestHeaders('192.0.2.5, 192.0.2.9'));
  delete process.env.VERCEL;
  await reserveLoginAttempt('admin', requestHeaders('192.0.2.5'));
  await reserveLoginAttempt('admin', new Headers({ 'x-forwarded-for': '192.0.2.9' }));
  assert.equal(keys[4], keys[5]);
  assert.equal(keys[5], keys[6]);
  assert.notEqual(keys[4], keys[2]);
});

// Use only an explicitly supplied disposable database, following the project's migration tests.
const databaseUrl = process.env.LOGIN_RATE_LIMIT_TEST_DATABASE_URL;
test('login limits are shared and atomic in PostgreSQL', { skip: !databaseUrl }, async (t) => {
  const schema = 'login_limit_test_' + randomUUID().replaceAll('-', '');
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  const url = new URL(databaseUrl);
  url.searchParams.set('schema', schema);
  url.searchParams.set('connection_limit', '4');
  const stores = Array.from({ length: 2 }, () => new PrismaClient({ datasourceUrl: url.href }));
  t.after(async () => {
    try {
      await Promise.all(stores.map((store) => store.$disconnect()));
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await client.end();
    }
  });
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  const migration = new URL(
    '../prisma/migrations/20261228031000_add_login_rate_limits/migration.sql',
    import.meta.url,
  );
  await client.query(readFileSync(migration, 'utf8'));

  const originalVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  t.after(() => {
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
  });
  const [a, b] = stores.map(loadLimiter);

  await t.test('the same account allows only five concurrent requests across IPs', async () => {
    const attempts = await Promise.all(
      Array.from({ length: 16 }, (_, index) =>
        (index % 2 ? a : b).reserveLoginAttempt(
          'shared-admin',
          requestHeaders('198.51.100.' + (index + 1)),
        ),
      ),
    );
    const admitted = attempts.filter(Boolean);
    assert.deepEqual(admitted.map((attempt) => attempt.attempts).sort(), [1, 2, 3, 4, 5]);
    assert.ok(await b.reserveLoginAttempt('another-admin', requestHeaders('198.51.100.1')));
  });

  await t.test(
    'one IP gets thirty requests across accounts without locking other IPs out',
    async () => {
      const attempts = await Promise.all(
        Array.from({ length: 40 }, (_, index) =>
          (index % 2 ? a : b).reserveLoginAttempt('account-' + index, requestHeaders('192.0.2.7')),
        ),
      );
      assert.equal(attempts.filter(Boolean).length, 30);
      const {
        rows: [ipBucket],
      } = await client.query(
        'SELECT "key", "expiresAt" FROM "LoginRateLimit" WHERE "attempts" = 30',
      );
      assert.equal(
        await a.reserveLoginAttempt('new-account', requestHeaders('::ffff:192.0.2.7')),
        null,
      );
      const {
        rows: [stillBlocked],
      } = await client.query('SELECT "expiresAt" FROM "LoginRateLimit" WHERE "key" = $1', [
        ipBucket.key,
      ]);
      assert.deepEqual(stillBlocked.expiresAt, ipBucket.expiresAt);
      assert.equal(
        (await b.reserveLoginAttempt('new-account', requestHeaders('192.0.2.8'))).attempts,
        1,
      );
      await client.query(
        `UPDATE "LoginRateLimit" SET "expiresAt" = statement_timestamp() - INTERVAL '1 second'
          WHERE "key" = $1`,
        [ipBucket.key],
      );
      assert.equal(
        (await a.reserveLoginAttempt('new-account', requestHeaders('192.0.2.7'))).attempts,
        2,
      );
    },
  );

  await t.test(
    'successful login clears earlier account attempts and leaves the IP quota intact',
    async () => {
      const headers = requestHeaders('192.0.2.9');
      const oldest = await a.reserveLoginAttempt('returning-admin', headers);
      const verified = await b.reserveLoginAttempt('returning-admin', headers);
      await a.reserveLoginAttempt('returning-admin', headers);
      await b.reserveLoginAttempt('returning-admin', headers);
      await a.clearLoginFailures(verified);
      await b.clearLoginFailures(oldest);
      for (let count = 0; count < 3; count++) {
        assert.ok(await a.reserveLoginAttempt('returning-admin', headers));
      }
      assert.equal(await b.reserveLoginAttempt('returning-admin', headers), null);
      for (let count = 0; count < 22; count++) {
        const success = await b.reserveLoginAttempt('different-admin', headers);
        assert.ok(success);
        await a.clearLoginFailures(success);
      }
      assert.equal(await a.reserveLoginAttempt('third-admin', headers), null);
    },
  );

  await t.test(
    'expired rows are pruned and an old reservation cannot clear a new window',
    async () => {
      const headers = requestHeaders('192.0.2.10');
      const old = await a.reserveLoginAttempt('expired-admin', headers);
      const unused = await a.reserveLoginAttempt('unused-admin', headers);
      await client.query(
        `UPDATE "LoginRateLimit" SET "expiresAt" = statement_timestamp() - INTERVAL '1 second'
        WHERE "key" IN ($1, $2)`,
        [old.key, unused.key],
      );

      assert.equal((await b.reserveLoginAttempt('expired-admin', headers)).attempts, 1);
      await a.clearLoginFailures(old);
      for (let count = 0; count < 4; count++) {
        assert.ok(await a.reserveLoginAttempt('expired-admin', headers));
      }
      assert.equal(await b.reserveLoginAttempt('expired-admin', headers), null);
      assert.equal(
        (await client.query('SELECT 1 FROM "LoginRateLimit" WHERE "key" = $1', [unused.key]))
          .rowCount,
        0,
      );
    },
  );
});

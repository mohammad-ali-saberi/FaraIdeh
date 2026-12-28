import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { PrismaClient } from '@prisma/client';
import * as jose from 'jose';
import { Secret, TOTP } from 'otpauth';
import pg from 'pg';
import { generateAdminMfa } from '../src/libs/adminMfaSecrets.mjs';
import { loadSource } from './helpers/load-source.mjs';

const secret = new TextEncoder().encode('synthetic-admin-session-test-secret');
const load = (path, imports) => loadSource(new URL(`../src/${path}.ts`, import.meta.url), imports);
const roles = load('features/users/roles', {});
const userSchema = load('features/users/userSchema', { './roles': roles });
const { newPasswordSchema } = userSchema;
const tokens = load('libs/sessionToken', {
  '@/features/users/roles': roles,
  './jwtSecret': { JWT_SECRET: secret },
  jose,
});

class Redirect extends Error {
  constructor(path) {
    super(path);
    this.path = path;
  }
}

let nextAddress = 1;
function browser(prisma, token) {
  const headers = async () => new Headers({ 'x-vercel-forwarded-for': '198.51.100.' + address });
  const address = nextAddress++;
  const cookieStore = {
    get: () => (token ? { value: token } : undefined),
    set: (name, value, options) => {
      assert.equal(name, 'auth_token');
      assert.equal(options.httpOnly, true);
      assert.equal(options.sameSite, 'strict');
      assert.equal(options.maxAge, 8 * 60 * 60);
      token = value;
    },
    delete: () => {
      token = undefined;
    },
  };
  const mfa = load('libs/adminMfa', { 'server-only': {} });
  const audit = load('libs/adminSecurityAudit', { 'server-only': {}, './prisma': { prisma } });
  const limiter = load('libs/loginRateLimit', {
    'server-only': {},
    './prisma': { prisma },
    './jwtSecret': { JWT_SECRET: secret },
  });
  const sessions = load('libs/adminSession', {
    'server-only': {},
    './prisma': { prisma },
    './sessionToken': tokens,
    './adminMfa': mfa,
    './adminSecurityAudit': audit,
    './loginRateLimit': limiter,
  });
  const auth = load('libs/auth', {
    'server-only': {},
    'next/headers': { cookies: async () => cookieStore },
    './prisma': { prisma },
    './sessionToken': tokens,
    './adminSession': sessions,
  });
  const reauthentication = load('libs/adminReauthentication', {
    'server-only': {},
    'next/headers': { headers },
    './auth': auth,
    './adminMfa': mfa,
    './adminSession': sessions,
    './adminSecurityAudit': audit,
    './loginRateLimit': limiter,
    './prisma': { prisma },
  });
  const imports = {
    '@/libs/auth': auth,
    '@/libs/prisma': { prisma },
    '@/libs/adminSecurityAudit': audit,
    '@/libs/adminReauthentication': reauthentication,
    '@/features/users/userSchema': userSchema,
    'next/navigation': {
      redirect(path) {
        throw new Redirect(path);
      },
    },
  };
  const login = load('app/actions/login', {
    ...imports,
    'next/headers': { headers },
    '@/libs/adminSession': sessions,
    '@/libs/loginRateLimit': limiter,
  });
  return {
    auth,
    sessions,
    login: login.loginUser,
    logout: load('app/actions/logout', imports).logoutUser,
    updateProfile: load('app/actions/updateProfile', {
      ...imports,
      'next/cache': { revalidatePath() {} },
    }).updateProfile,
    updateUser: load('app/actions/updateUser', imports).updateUser,
    createUser: load('app/actions/createUser', imports).createUser,
    deleteUser: load('app/actions/deleteUser', imports).deleteUser,
    get token() {
      return token;
    },
  };
}

const redirectsTo = (path) => (error) => error instanceof Redirect && error.path === path;
const password = 'synthetic-password-integration';

test('new passwords use the same character minimum and bcrypt byte limit', () => {
  assert.equal(newPasswordSchema.safeParse('a'.repeat(14)).success, false);
  assert.equal(newPasswordSchema.safeParse('a'.repeat(15)).success, true);
  assert.equal(newPasswordSchema.safeParse(' '.repeat(15)).success, false);
  assert.equal(newPasswordSchema.safeParse('ا'.repeat(36)).success, true);
  assert.equal(newPasswordSchema.safeParse('ا'.repeat(37)).success, false);
});

test('logout reports a revocation failure before discarding the admin cookie', async () => {
  const token = await tokens.createToken({
    id: 1,
    username: 'admin',
    role: 'admin',
    sessionId: randomUUID(),
  });
  const user = browser(
    {
      async $transaction() {
        throw new Error('unavailable');
      },
    },
    token,
  );
  await assert.rejects(user.logout(), /unavailable/);
  assert.equal(user.token, token);
});

// This test requires an explicitly disposable PostgreSQL database.
const databaseUrl = process.env.ADMIN_SESSION_TEST_DATABASE_URL;
test('admin sessions enforce their lifecycle in PostgreSQL', { skip: !databaseUrl }, async (t) => {
  const schema = 'admin_session_test_' + randomUUID().replaceAll('-', '');
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  const url = new URL(databaseUrl);
  url.searchParams.set('schema', schema);
  const a = new PrismaClient({ datasourceUrl: url.href });
  const b = new PrismaClient({ datasourceUrl: url.href });
  t.after(async () => {
    try {
      await Promise.all([a.$disconnect(), b.$disconnect()]);
      await client.query('ROLLBACK');
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await client.end();
    }
  });
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);

  function migration(name) {
    return readFileSync(
      new URL(`../prisma/migrations/${name}/migration.sql`, import.meta.url),
      'utf8',
    );
  }
  const initial = migration('20260715104000_init_postgres');
  const users = initial.match(/CREATE TABLE "public"\."User" \([\s\S]*?\);/)[0];
  await client.query(users.replace('"public".', ''));
  await client.query(migration('20261228031000_add_login_rate_limits'));
  await client.query(migration('20261228120000_add_admin_sessions'));
  await client.query(migration('20261228123000_add_admin_mfa'));
  await client.query(migration('20261228130000_add_admin_security_events'));

  const originalMfaKey = process.env.ADMIN_MFA_KEY;
  const originalVercel = process.env.VERCEL;
  process.env.ADMIN_MFA_KEY = '8a'.repeat(32);
  process.env.VERCEL = '1';
  t.after(() => {
    if (originalMfaKey === undefined) delete process.env.ADMIN_MFA_KEY;
    else process.env.ADMIN_MFA_KEY = originalMfaKey;
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
  });
  const realNow = Date.now.bind(Date);
  let clock = realNow();
  t.mock.method(Date, 'now', () => clock);
  const enrollment = new Map();

  const hash = await browser(a).auth.hashPassword(password);
  async function createUser(username, provision = true) {
    const user = await a.user.create({
      data: { username, fullName: 'Synthetic Admin', password: hash },
    });
    if (provision) {
      const kit = generateAdminMfa(user.id, username);
      await a.adminMfa.create({
        data: {
          userId: user.id,
          encryptedSecret: kit.encryptedSecret,
          recoveryCodeDigests: kit.recoveryCodeDigests,
        },
      });
      enrollment.set(user.id, kit);
    }
    return user;
  }
  function codeFor(user) {
    clock += 30_000;
    const totp = new TOTP({ secret: Secret.fromBase32(enrollment.get(user.id).setupKey) });
    return totp.generate({ timestamp: clock });
  }
  const proofFor = (actor) => ({ currentPassword: password, authenticatorCode: codeFor(actor) });
  async function login(store, user, secret = password) {
    const app = browser(store);
    await assert.rejects(
      app.login(user.username, secret, codeFor(user)),
      redirectsTo('/admin/dashboard'),
    );
    const { sessionId } = await tokens.verifyToken(app.token);
    return { app, sessionId };
  }

  function eventsFor(user) {
    return b.adminSecurityEvent.findMany({
      where: { targetUserId: user.id },
      orderBy: { id: 'asc' },
    });
  }

  await t.test(
    'login audit distinguishes failure, success, logout and deduplicated throttling without storing credentials',
    async () => {
      const user = await createUser('audit_login_admin');
      const failed = browser(a);
      const wrongPassword = 'synthetic-password-audit-probe';
      for (let index = 0; index < 5; index++) {
        assert.equal(
          (await failed.login(user.username, wrongPassword)).error,
          'INVALID_CREDENTIALS',
        );
      }
      for (let index = 0; index < 2; index++) {
        assert.equal((await failed.login(user.username, wrongPassword)).error, 'RATE_LIMITED');
      }

      const failures = await eventsFor(user);
      assert.equal(failures.length, 5);
      const [{ sourceKey }] = failures;
      assert.match(sourceKey, /^[\da-f]{64}$/);
      assert.ok(
        failures.every(
          (event) =>
            event.kind === 'LOGIN_FAILED' &&
            event.reason === 'INVALID_CREDENTIALS' &&
            event.actorId === null &&
            event.sourceKey === sourceKey,
        ),
      );
      const blocked = await b.adminSecurityEvent.findMany({
        where: { kind: 'ACCESS_THROTTLED', reason: 'LOGIN', sourceKey },
      });
      assert.equal(blocked.length, 1);

      // Reopen the account window without waiting for the rate limiter in real time.
      await a.loginRateLimit.updateMany({ data: { expiresAt: new Date(realNow() - 30_000) } });
      const { app, sessionId } = await login(a, user);
      const cookie = app.token;
      await assert.rejects(app.logout(), redirectsTo('/login'));
      const ledger = await eventsFor(user);
      const [success, revocation] = ledger.slice(-2);
      assert.equal(success.kind, 'LOGIN_SUCCEEDED');
      assert.equal(success.actorId, user.id);
      assert.equal(revocation.kind, 'SESSION_REVOKED');
      assert.equal(revocation.reason, 'LOGOUT');
      assert.equal(revocation.revokedSessions, 1);

      const saved = JSON.stringify([...blocked, ...ledger], (_, value) =>
        typeof value === 'bigint' ? value.toString() : value,
      );
      for (const secretValue of [password, wrongPassword, user.username, hash, sessionId, cookie]) {
        assert.equal(saved.includes(secretValue), false);
      }
    },
  );

  await t.test(
    'logout revokes one signed session across instances and preserves other sessions',
    async () => {
      const user = await createUser('logout_admin');
      const first = await login(a, user);
      const second = await login(b, user);
      const formerCookie = first.app.token;
      assert.notEqual(first.sessionId, second.sessionId);
      assert.equal((await browser(b, formerCookie).auth.requireAdmin()).id, user.id);
      const mismatchedToken = await tokens.createToken({
        id: user.id + 1,
        username: user.username,
        role: 'admin',
        sessionId: first.sessionId,
      });
      assert.equal(await browser(b, mismatchedToken).auth.getAuthUser(), null);

      await assert.rejects(first.app.logout(), redirectsTo('/login'));
      assert.equal(first.app.token, undefined);
      assert.equal(await browser(b, formerCookie).auth.getAuthUser(), null);
      assert.equal((await second.app.auth.requireAdmin()).id, user.id);
    },
  );

  await t.test(
    'active requests refresh idle time while idle and absolute expiry cannot be renewed',
    async () => {
      const user = await createUser('expiry_admin');
      const first = await login(a, user);
      const recentlyActive = new Date(realNow() - 10 * 60_000);
      await a.adminSession.update({
        where: { id: first.sessionId },
        data: { lastSeenAt: recentlyActive },
      });
      assert.equal((await browser(b, first.app.token).auth.requireAdmin()).id, user.id);
      const activeRow = await a.adminSession.findUniqueOrThrow({ where: { id: first.sessionId } });
      assert.ok(activeRow.lastSeenAt > recentlyActive);

      const idleAt = new Date(realNow() - 16 * 60_000);
      await a.adminSession.update({ where: { id: first.sessionId }, data: { lastSeenAt: idleAt } });
      assert.equal(await first.app.auth.getAuthUser(), null);
      const idleRow = await b.adminSession.findUniqueOrThrow({ where: { id: first.sessionId } });
      assert.deepEqual(idleRow.lastSeenAt, idleAt);

      const second = await login(b, user);
      await a.adminSession.update({
        where: { id: second.sessionId },
        data: { createdAt: new Date(realNow() - 9 * 60 * 60_000) },
      });
      assert.ok(await tokens.verifyToken(second.app.token));
      assert.equal(await second.app.auth.getAuthUser(), null);
    },
  );

  await t.test('changing a profile password revokes all of that admin’s sessions', async () => {
    const user = await createUser('profile_admin');
    const other = await createUser('other_admin');
    const first = await login(a, user);
    const second = await login(b, user);
    const unaffected = await login(b, other);
    const oldCookie = first.app.token;
    const profile = { username: user.username, fullName: 'Updated Test Admin' };
    assert.equal((await first.app.updateProfile(profile)).success, true);
    assert.equal((await second.app.auth.requireAdmin()).id, user.id);
    assert.equal((await first.app.updateProfile({ ...profile, password: 'short' })).success, false);
    assert.equal(
      (await first.app.updateProfile({ ...profile, password: password + '-new' })).success,
      false,
    );

    await assert.rejects(
      first.app.updateProfile({ ...profile, password: password + '-new' }, proofFor(user)),
      redirectsTo('/login'),
    );
    assert.equal(first.app.token, undefined);
    assert.equal(await browser(a, oldCookie).auth.getAuthUser(), null);
    assert.equal(await second.app.auth.getAuthUser(), null);
    assert.equal((await unaffected.app.auth.requireAdmin()).id, other.id);
    assert.equal((await browser(a).login(user.username, password)).error, 'INVALID_CREDENTIALS');
    assert.ok((await login(b, user, password + '-new')).app.token);
    const events = await eventsFor(user);
    assert.ok(
      events.some((event) => event.kind === 'PASSWORD_CHANGED' && event.actorId === user.id),
    );
    assert.ok(
      events.some(
        (event) =>
          event.kind === 'SESSION_REVOKED' &&
          event.reason === 'ACCOUNT_CHANGED' &&
          event.revokedSessions === 2,
      ),
    );
  });

  await t.test('a password reset from user management revokes the target sessions', async () => {
    const actor = await createUser('reset_operator');
    const target = await createUser('reset_target');
    const operator = await login(a, actor);
    const subject = await login(b, target);
    const secondSubject = await login(a, target);
    assert.equal(
      (
        await operator.app.updateUser(
          target.id,
          {
            username: target.username,
            fullName: target.fullName,
            password: password + '-reset',
            role: 'admin',
            isActive: true,
          },
          proofFor(actor),
        )
      ).success,
      true,
    );
    assert.equal(await subject.app.auth.getAuthUser(), null);
    assert.equal(await secondSubject.app.auth.getAuthUser(), null);
    assert.equal((await operator.app.auth.requireAdmin()).id, actor.id);
    assert.ok(
      (await eventsFor(target)).some(
        (event) => event.kind === 'PASSWORD_CHANGED' && event.actorId === actor.id,
      ),
    );
  });

  await t.test(
    'a racing login cannot keep an old-password session and a rollback preserves sessions',
    async () => {
      const user = await createUser('concurrent_admin');
      const existing = await login(a, user);
      await assert.rejects(
        a.$transaction(async (transaction) => {
          await transaction.user.update({
            where: { id: user.id },
            data: { password: 'rolled-back-hash' },
          });
          throw new Error('rollback');
        }),
        /rollback/,
      );
      assert.equal((await existing.app.auth.requireAdmin()).id, user.id);

      const nextHash = await browser(b).auth.hashPassword(password + '-concurrent');
      const [racingId] = await Promise.all([
        browser(a).sessions.startAdminSession(user.id, hash, codeFor(user)),
        b.user.update({ where: { id: user.id }, data: { password: nextHash } }),
      ]);
      if (racingId)
        assert.equal(await browser(b).sessions.getAdminSessionUser(user.id, racingId), null);
      assert.equal(await existing.app.auth.getAuthUser(), null);
      assert.equal(await browser(a).sessions.startAdminSession(user.id, hash, codeFor(user)), null);
      assert.ok(await browser(a).sessions.startAdminSession(user.id, nextHash, codeFor(user)));
    },
  );

  await t.test('restoring an account or admin role does not revive old sessions', async () => {
    const user = await createUser('permissions_admin');
    const original = await login(a, user);
    await b.user.update({ where: { id: user.id }, data: { isActive: false } });
    await b.user.update({ where: { id: user.id }, data: { isActive: true } });
    assert.equal(await original.app.auth.getAuthUser(), null);
    const events = await eventsFor(user);
    assert.ok(events.some((event) => event.kind === 'ACCOUNT_DISABLED' && event.actorId === null));
    assert.ok(events.some((event) => event.kind === 'ACCOUNT_ENABLED' && event.actorId === null));

    const active = await login(a, user);
    await b.user.update({ where: { id: user.id }, data: { role: 'writer' } });
    await b.user.update({ where: { id: user.id }, data: { role: 'admin' } });
    assert.equal(await active.app.auth.getAuthUser(), null);
  });

  await t.test(
    'password alone issues no cookie and a TOTP can be used only once across servers',
    async () => {
      const user = await createUser('mfa_login');
      const app = browser(a);
      assert.equal((await app.login(user.username, password)).error, 'MFA_REQUIRED');
      assert.equal(app.token, undefined);
      const code = codeFor(user);
      const other = browser(b);
      const results = await Promise.allSettled([
        app.login(user.username, password, code),
        other.login(user.username, password, code),
      ]);
      assert.equal(
        results.filter(
          (result) =>
            result.status === 'rejected' && redirectsTo('/admin/dashboard')(result.reason),
        ).length,
        1,
      );
      assert.equal(
        results.filter(
          (result) => result.status === 'fulfilled' && result.value.error === 'INVALID_FACTOR',
        ).length,
        1,
      );
      assert.equal([app.token, other.token].filter(Boolean).length, 1);
    },
  );

  await t.test(
    'a recovery code requires the password, is single-use and revokes prior sessions',
    async () => {
      const user = await createUser('recovery_admin');
      const old = await login(a, user);
      const [code] = enrollment.get(user.id).recoveryCodes;
      const recovered = browser(b);
      assert.equal(
        (await recovered.login(user.username, 'wrong', code)).error,
        'INVALID_CREDENTIALS',
      );
      await assert.rejects(
        recovered.login(user.username, password, code),
        redirectsTo('/admin/dashboard'),
      );
      assert.equal((await recovered.auth.requireAdmin()).id, user.id);
      assert.equal(await old.app.auth.getAuthUser(), null);
      assert.equal((await browser(a).login(user.username, password, code)).error, 'INVALID_FACTOR');
      const events = await eventsFor(user);
      assert.equal(events.filter((event) => event.kind === 'RECOVERY_CODE_USED').length, 1);
      assert.ok(
        events.some(
          (event) => event.kind === 'SESSION_REVOKED' && event.reason === 'ACCOUNT_RECOVERY',
        ),
      );
      assert.ok(
        events.some((event) => event.kind === 'LOGIN_FAILED' && event.reason === 'INVALID_FACTOR'),
      );
      assert.ok(
        events.every((event) =>
          Object.values(event).every((value) => typeof value !== 'string' || !value.includes(code)),
        ),
      );
    },
  );

  await t.test(
    'changing a role requires the acting admin’s password and a fresh authenticator code',
    async () => {
      const actor = await createUser('role_operator');
      const target = await createUser('role_target');
      const { app } = await login(a, actor);
      const roleEdit = {
        username: target.username,
        fullName: target.fullName,
        role: 'writer',
        isActive: true,
      };
      assert.equal((await app.updateUser(target.id, roleEdit)).success, false);
      assert.equal(
        (
          await app.updateUser(target.id, roleEdit, {
            currentPassword: password,
            authenticatorCode: enrollment.get(actor.id).recoveryCodes[0],
          })
        ).success,
        false,
      );
      const proof = proofFor(actor);
      assert.equal(
        (await app.updateUser(target.id, roleEdit, { ...proof, currentPassword: 'wrong' })).success,
        false,
      );
      assert.equal((await b.user.findUniqueOrThrow({ where: { id: target.id } })).role, 'admin');
      assert.equal((await app.updateUser(target.id, roleEdit, proof)).success, true);
      assert.equal(
        (await app.updateUser(target.id, { ...roleEdit, role: 'admin' }, proof)).success,
        false,
      );
      assert.equal((await b.user.findUniqueOrThrow({ where: { id: target.id } })).role, 'writer');
      const changes = (await eventsFor(target)).filter((event) => event.kind === 'ROLE_CHANGED');
      assert.deepEqual(
        changes.map(({ actorId, previousRole, newRole }) => [actorId, previousRole, newRole]),
        [[actor.id, 'admin', 'writer']],
      );
      const denials = await b.adminSecurityEvent.findMany({
        where: { kind: 'REAUTHENTICATION_FAILED', actorId: actor.id },
      });
      assert.ok(denials.some((event) => event.reason === 'INVALID_CREDENTIALS'));
      assert.ok(denials.some((event) => event.reason === 'INVALID_FACTOR'));
    },
  );

  await t.test(
    'creating an admin requires reauthentication and the standard password policy',
    async () => {
      const actor = await createUser('create_operator');
      const { app } = await login(a, actor);
      const form = new FormData();
      for (const [field, value] of Object.entries({
        userName: 'created_admin',
        fullName: 'New Admin',
        password: 'short',
        role: 'admin',
        isActive: 'true',
      }))
        form.set(field, value);
      assert.equal((await app.createUser(form)).success, false);
      form.set('password', password);
      assert.equal((await app.createUser(form)).success, false);
      const proof = proofFor(actor);
      form.set('currentPassword', proof.currentPassword);
      form.set('authenticatorCode', proof.authenticatorCode);
      assert.equal((await app.createUser(form)).success, true);
      assert.equal((await browser(b).login('created_admin', password)).error, 'MFA_SETUP_REQUIRED');
      const created = await b.user.findFirstOrThrow({ where: { username: 'created_admin' } });
      assert.ok(
        (await eventsFor(created)).some(
          (event) => event.kind === 'ADMIN_CREATED' && event.actorId === actor.id,
        ),
      );
    },
  );

  await t.test(
    'the operator CLI enrolls, rotates recovery codes and resets a forgotten password',
    async () => {
      const user = await createUser('operator_recovery', false);
      const app = browser(a);
      const legacyId = randomUUID();
      await a.adminSession.create({ data: { id: legacyId, userId: user.id } });
      const legacy = await tokens.createToken({
        id: user.id,
        username: user.username,
        role: 'admin',
        sessionId: legacyId,
      });
      assert.equal(await browser(b, legacy).auth.getAuthUser(), null);

      const script = fileURLToPath(new URL('../scripts/admin-mfa.mjs', import.meta.url));
      const run = (...options) =>
        promisify(execFile)(process.execPath, [script, user.username, ...options], {
          env: {
            ...process.env,
            DATABASE_URL: url.href,
            ADMIN_RESET_PASSWORD: password + '-restored',
          },
        });
      const { stdout } = await run();
      const firstCode = stdout.match(/^[\da-f]{8}(?:-[\da-f]{8}){3}$/m)?.[0];
      assert.ok(firstCode);
      await assert.rejects(
        app.login(user.username, password, firstCode),
        redirectsTo('/admin/dashboard'),
      );
      const { stdout: reset } = await run('--reset', '--reset-password');
      const nextCode = reset.match(/^[\da-f]{8}(?:-[\da-f]{8}){3}$/m)?.[0];
      assert.ok(nextCode && nextCode !== firstCode);
      assert.equal(await app.auth.getAuthUser(), null);
      assert.equal(
        (await browser(b).login(user.username, password, nextCode)).error,
        'INVALID_CREDENTIALS',
      );
      await assert.rejects(
        browser(b).login(user.username, password + '-restored', nextCode),
        redirectsTo('/admin/dashboard'),
      );
      const events = await eventsFor(user);
      assert.ok(events.some((event) => event.kind === 'MFA_ENROLLED' && event.actorId === null));
      assert.ok(events.some((event) => event.kind === 'MFA_RESET' && event.actorId === null));
      assert.ok(
        events.some((event) => event.kind === 'PASSWORD_CHANGED' && event.actorId === null),
      );
    },
  );

  await t.test(
    'account deletion preserves its audit history and records the authenticated actor',
    async () => {
      const actor = await createUser('delete_auditor');
      const target = await createUser('deleted_admin');
      const operator = await login(a, actor);
      const subject = await login(b, target);
      assert.equal((await operator.app.deleteUser(target.id)).success, true);
      assert.equal(await subject.app.auth.getAuthUser(), null);
      const ledger = await eventsFor(target);
      const [deleted, revoked] = ledger.slice(-2);
      assert.equal(deleted.kind, 'ACCOUNT_DELETED');
      assert.equal(deleted.actorId, actor.id);
      assert.equal(revoked.kind, 'SESSION_REVOKED');
      assert.equal(revoked.revokedSessions, 1);
    },
  );

  await t.test('an audit write failure rolls back session revocation', async () => {
    const user = await createUser('audit_failure_admin');
    const { app } = await login(a, user);
    const cookie = app.token;
    await client.query(`ALTER TABLE "AdminSecurityEvent" ADD CONSTRAINT "test_reject_revocation"
      CHECK ("kind" <> 'SESSION_REVOKED') NOT VALID`);
    try {
      await assert.rejects(app.logout());
      assert.equal(app.token, cookie);
      assert.equal((await browser(b, cookie).auth.requireAdmin()).id, user.id);
    } finally {
      await client.query(
        'ALTER TABLE "AdminSecurityEvent" DROP CONSTRAINT "test_reject_revocation"',
      );
    }
  });
});

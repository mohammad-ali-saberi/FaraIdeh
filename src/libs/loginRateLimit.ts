import 'server-only';

import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import type { Prisma } from '@prisma/client';
import { JWT_SECRET } from './jwtSecret';
import { prisma } from './prisma';

const WINDOW_MINUTES = 15;
const ACCOUNT_LIMIT = 5;
const IP_LIMIT = 30;

export interface LoginAttempt {
  key: string;
  attempts: number;
  expiresAt: Date;
}

function getClientIp(headers: Pick<Headers, 'get'>): string {
  // Vercel sets these headers at ingress. Outside Vercel, use a shared fallback
  // because a forwarded header may come directly from the client.
  const address =
    process.env.VERCEL === '1'
      ? (headers.get('x-vercel-forwarded-for') ?? headers.get('x-forwarded-for'))?.trim()
      : undefined;
  if (!address || address.includes('%')) return 'unknown';

  const family = isIP(address);
  if (family === 4) return address;
  if (family !== 6) return 'unknown';

  const normalized = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const mapped = normalized.match(/^::ffff:([\da-f]+):([\da-f]+)$/);
  if (!mapped) return normalized;

  const high = Number.parseInt(mapped[1], 16);
  const low = Number.parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

function bucketKey(scope: 'account' | 'ip', value: string): string {
  return createHmac('sha256', JWT_SECRET)
    .update(`faraideh:login-rate-limit:v1:${scope}:${value}`)
    .digest('hex');
}

export function getLoginSourceKey(headers: Pick<Headers, 'get'>): string {
  return bucketKey('ip', getClientIp(headers));
}

async function reserveBucket(key: string, limit: number): Promise<LoginAttempt | null> {
  // The conditional upsert reserves a slot before password verification, even
  // when concurrent requests reach different application instances.
  const [attempt] = await prisma.$queryRaw<LoginAttempt[]>`
    INSERT INTO "LoginRateLimit" AS bucket ("key", "attempts", "expiresAt")
    VALUES (${key}, 1, statement_timestamp() + ${WINDOW_MINUTES}::integer * INTERVAL '1 minute')
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE WHEN bucket."expiresAt" <= statement_timestamp()
        THEN 1 ELSE bucket."attempts" + 1 END,
      "clearedThrough" = CASE WHEN bucket."expiresAt" <= statement_timestamp()
        THEN 0 ELSE bucket."clearedThrough" END,
      "expiresAt" = CASE WHEN bucket."expiresAt" <= statement_timestamp()
        THEN EXCLUDED."expiresAt" ELSE bucket."expiresAt" END
    WHERE bucket."expiresAt" <= statement_timestamp()
      OR bucket."attempts" - bucket."clearedThrough" < ${limit}::integer
    RETURNING "key", "attempts", "expiresAt"
  `;
  return attempt ?? null;
}

export async function reserveLoginAttempt(
  username: string,
  headers: Pick<Headers, 'get'>,
): Promise<LoginAttempt | null> {
  // Check IP first so an over-limit source cannot consume other accounts' slots.
  const source = await reserveBucket(getLoginSourceKey(headers), IP_LIMIT);
  if (!source) return null;

  await prisma.$executeRaw`
    DELETE FROM "LoginRateLimit"
    WHERE "key" IN (
      SELECT "key" FROM "LoginRateLimit"
      WHERE "expiresAt" <= statement_timestamp()
      ORDER BY "expiresAt"
      LIMIT 20
      FOR UPDATE SKIP LOCKED
    )
  `;

  return reserveBucket(bucketKey('account', username), ACCOUNT_LIMIT);
}

export async function clearLoginFailures(
  attempt: LoginAttempt,
  database: Pick<Prisma.TransactionClient, '$executeRaw'> = prisma,
): Promise<void> {
  // Preserve attempts reserved after this successful login. A delayed success
  // cannot clear a newer window or undo a more recent successful login.
  await database.$executeRaw`
    UPDATE "LoginRateLimit" SET "clearedThrough" = ${attempt.attempts}::integer
    WHERE "key" = ${attempt.key} AND "expiresAt" = ${attempt.expiresAt}
      AND "clearedThrough" < ${attempt.attempts}::integer
  `;
}

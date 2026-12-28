import 'server-only';

import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { consumeAdminFactor, lockAdminAccount } from './adminMfa';
import { recordAdminEvent } from './adminSecurityAudit';
import { clearLoginFailures, type LoginAttempt } from './loginRateLimit';
import { prisma } from './prisma';
import { ADMIN_SESSION_MAX_AGE_SECONDS, type JWTPayload } from './sessionToken';

const ADMIN_SESSION_IDLE_SECONDS = 15 * 60;

export async function startAdminSession(
  userId: number,
  passwordHash: string,
  code: string,
  attempt?: LoginAttempt,
  sourceKey?: string,
): Promise<string | null> {
  // Clean up old rows outside the transaction that locks the user record.
  await prisma.$executeRaw`
    DELETE FROM "AdminSession"
    WHERE "id" IN (
      SELECT "id" FROM "AdminSession"
      WHERE "createdAt" <= statement_timestamp() - ${ADMIN_SESSION_MAX_AGE_SECONDS}::integer * INTERVAL '1 second'
      ORDER BY "createdAt"
      LIMIT 100
      FOR UPDATE SKIP LOCKED
    )
  `;

  return prisma.$transaction(async (transaction) => {
    if (!(await lockAdminAccount(transaction, userId, passwordHash))) return null;
    const factor = await consumeAdminFactor(transaction, userId, code, true);
    if (!factor) return null;
    if (factor === 'recovery') {
      const { count } = await transaction.adminSession.deleteMany({ where: { userId } });
      await recordAdminEvent(
        { kind: 'RECOVERY_CODE_USED', actorId: userId, targetUserId: userId, sourceKey },
        transaction,
      );
      if (count > 0) {
        await recordAdminEvent(
          {
            kind: 'SESSION_REVOKED',
            reason: 'ACCOUNT_RECOVERY',
            actorId: userId,
            targetUserId: userId,
            revokedSessions: count,
          },
          transaction,
        );
      }
    }

    const now = new Date();
    const id = randomUUID();
    await transaction.user.update({ where: { id: userId }, data: { lastLogin: now } });
    await transaction.adminSession.create({ data: { id, userId, mfaVerifiedAt: now } });
    if (attempt) await clearLoginFailures(attempt, transaction);
    await recordAdminEvent(
      { kind: 'LOGIN_SUCCEEDED', actorId: userId, targetUserId: userId, sourceKey },
      transaction,
    );
    return id;
  });
}

export async function getAdminSessionUser(
  userId: number,
  sessionId: string,
  database: Pick<Prisma.TransactionClient, '$queryRaw'> = prisma,
): Promise<JWTPayload | null> {
  // Check both deadlines and refresh activity on the same row in one statement.
  const [user] = await database.$queryRaw<JWTPayload[]>`
    UPDATE "AdminSession" AS session
    SET "lastSeenAt" = GREATEST(session."lastSeenAt", statement_timestamp())
    FROM "User" AS account
    WHERE session."id" = ${sessionId}::uuid AND session."userId" = ${userId}::integer
      AND session."mfaVerifiedAt" IS NOT NULL
      AND account."id" = session."userId" AND account."role" = 'admin' AND account."isActive"
      AND session."createdAt" > statement_timestamp() - ${ADMIN_SESSION_MAX_AGE_SECONDS}::integer * INTERVAL '1 second'
      AND session."lastSeenAt" > statement_timestamp() - ${ADMIN_SESSION_IDLE_SECONDS}::integer * INTERVAL '1 second'
    RETURNING account."id", account."username", account."role"
  `;
  return user ?? null;
}

export async function revokeAdminSession(userId: number, sessionId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const { count } = await transaction.adminSession.deleteMany({
      where: { id: sessionId, userId },
    });
    if (count > 0) {
      await recordAdminEvent(
        {
          kind: 'SESSION_REVOKED',
          reason: 'LOGOUT',
          actorId: userId,
          targetUserId: userId,
          revokedSessions: count,
        },
        transaction,
      );
    }
  });
}

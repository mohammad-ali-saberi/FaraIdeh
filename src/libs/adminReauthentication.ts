import 'server-only';

import type { Prisma } from '@prisma/client';
import { headers } from 'next/headers';
import { z } from 'zod';
import { consumeAdminFactor, lockAdminAccount } from './adminMfa';
import { getAdminSessionUser } from './adminSession';
import { recordAdminEvent, recordAdminThrottle, setAdminAuditActor } from './adminSecurityAudit';
import { comparePassword, getAuthCookie, verifyToken } from './auth';
import { clearLoginFailures, getLoginSourceKey, reserveLoginAttempt } from './loginRateLimit';
import { prisma } from './prisma';
import type { JWTPayload } from './sessionToken';

const proofSchema = z.object({
  currentPassword: z.string().min(1),
  authenticatorCode: z
    .string()
    .max(16)
    .trim()
    .regex(/^\d{6}$/),
});

export const reauthenticationError =
  'رمز عبور فعلی و یک کد تازه از برنامهٔ احراز هویت خود را وارد کنید.';

export async function confirmAdminChange(
  actor: JWTPayload,
  proof: unknown,
  change: (transaction: Prisma.TransactionClient) => Promise<boolean>,
): Promise<boolean> {
  const cookie = await getAuthCookie();
  const session = cookie ? await verifyToken(cookie) : null;
  if (session?.role !== 'admin' || session.id !== actor.id) return false;

  const requestHeaders = await headers();
  const sourceKey = getLoginSourceKey(requestHeaders);
  const attempt = await reserveLoginAttempt(actor.username, requestHeaders);
  if (!attempt) {
    await recordAdminThrottle(sourceKey, 'REAUTHENTICATION', actor.id);
    return false;
  }

  async function deny(
    reason: 'INVALID_PROOF' | 'INVALID_CREDENTIALS' | 'INACTIVE_SESSION' | 'INVALID_FACTOR',
    database: Pick<Prisma.TransactionClient, 'adminSecurityEvent'> = prisma,
  ): Promise<false> {
    await recordAdminEvent(
      { kind: 'REAUTHENTICATION_FAILED', actorId: actor.id, reason, sourceKey },
      database,
    );
    return false;
  }

  const parsed = proofSchema.safeParse(proof);
  if (!parsed.success) return deny('INVALID_PROOF');
  const account = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { password: true },
  });
  if (!account || !(await comparePassword(parsed.data.currentPassword, account.password)))
    return deny('INVALID_CREDENTIALS');

  return prisma.$transaction(async (transaction) => {
    if (!(await lockAdminAccount(transaction, actor.id, account.password)))
      return deny('INVALID_CREDENTIALS', transaction);
    if (!(await getAdminSessionUser(actor.id, session.sessionId, transaction)))
      return deny('INACTIVE_SESSION', transaction);
    if (!(await consumeAdminFactor(transaction, actor.id, parsed.data.authenticatorCode)))
      return deny('INVALID_FACTOR', transaction);

    await setAdminAuditActor(transaction, actor.id);
    const changed = await change(transaction);
    if (changed) await clearLoginFailures(attempt, transaction);
    return changed;
  });
}

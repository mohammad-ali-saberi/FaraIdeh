import 'server-only';

import type { Prisma } from '@prisma/client';
import { recoveryCodeDigest, totpCounter } from './adminMfaSecrets.mjs';

export async function lockAdminAccount(
  transaction: Prisma.TransactionClient,
  userId: number,
  passwordHash: string,
): Promise<boolean> {
  const [user] = await transaction.$queryRaw<{ password: string }[]>`
    SELECT "password" FROM "User"
    WHERE "id" = ${userId}::integer AND "role" = 'admin' AND "isActive"
    FOR UPDATE
  `;
  return user?.password === passwordHash;
}

// Call within a transaction that holds the account lock. Factor use and any
// resulting session or sensitive change commit or roll back together.
export async function consumeAdminFactor(
  transaction: Prisma.TransactionClient,
  userId: number,
  code: string,
  allowRecovery = false,
): Promise<'totp' | 'recovery' | null> {
  const settings = await transaction.adminMfa.findUnique({ where: { userId } });
  if (!settings) return null;

  if (/^\d{6}$/.test(code)) {
    const counter = totpCounter(userId, settings.encryptedSecret, code);
    if (counter === null || counter <= (settings.lastTotpCounter ?? -1)) return null;
    await transaction.adminMfa.update({ where: { userId }, data: { lastTotpCounter: counter } });
    return 'totp';
  }

  if (!allowRecovery) return null;
  const digest = recoveryCodeDigest(userId, code);
  if (!digest || !settings.recoveryCodeDigests.includes(digest)) return null;
  await transaction.adminMfa.update({
    where: { userId },
    data: {
      recoveryCodeDigests: settings.recoveryCodeDigests.filter((stored) => stored !== digest),
    },
  });
  return 'recovery';
}

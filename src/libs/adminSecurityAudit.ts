import 'server-only';

import type { AdminSecurityEventKind, Prisma } from '@prisma/client';
import { prisma } from './prisma';

type AuditStore = Pick<Prisma.TransactionClient, 'adminSecurityEvent'>;
type AuditReason =
  | 'INVALID_CREDENTIALS'
  | 'INVALID_FACTOR'
  | 'MFA_SETUP_REQUIRED'
  | 'INVALID_PROOF'
  | 'INACTIVE_SESSION'
  | 'LOGOUT'
  | 'ACCOUNT_RECOVERY';

interface AuditEvent {
  kind: AdminSecurityEventKind;
  actorId?: number;
  targetUserId?: number;
  reason?: AuditReason;
  sourceKey?: string;
  revokedSessions?: number;
}

export async function recordAdminEvent(
  event: AuditEvent,
  database: AuditStore = prisma,
): Promise<void> {
  const { kind, actorId, targetUserId, reason, sourceKey, revokedSessions } = event;
  await database.adminSecurityEvent.create({
    data: { kind, actorId, targetUserId, reason, sourceKey, revokedSessions },
  });
}

export async function recordAdminThrottle(
  sourceKey: string,
  reason: 'LOGIN' | 'REAUTHENTICATION',
  actorId?: number,
): Promise<void> {
  // Repeated denials from a source share one row per type and time window.
  const window = Math.floor(Date.now() / (15 * 60_000));
  await prisma.adminSecurityEvent.createMany({
    data: {
      kind: 'ACCESS_THROTTLED',
      reason,
      sourceKey,
      actorId,
      deduplicationKey: `${reason}:${sourceKey}:${window}`,
    },
    skipDuplicates: true,
  });
}

export async function setAdminAuditActor(
  transaction: Prisma.TransactionClient,
  actorId: number,
): Promise<void> {
  await transaction.$queryRaw`SELECT set_config('faraideh.admin_audit_actor', ${String(actorId)}, true)`;
}

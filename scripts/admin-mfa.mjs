import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { checkNewPassword } from '../src/features/users/passwordPolicy.cjs';
import { generateAdminMfa } from '../src/libs/adminMfaSecrets.mjs';

const [username, ...options] = process.argv.slice(2);
const resetMfa = options.includes('--reset');
const resetPassword = options.includes('--reset-password');

if (
  !username ||
  username.startsWith('-') ||
  options.some((option) => !['--reset', '--reset-password'].includes(option))
) {
  throw new Error('Usage: pnpm admin:mfa <username> [--reset] [--reset-password]');
}

const newPassword = process.env.ADMIN_RESET_PASSWORD;
const passwordError = resetPassword ? checkNewPassword(newPassword) : null;
if (passwordError) throw new Error(passwordError);
const passwordHash = resetPassword ? await bcrypt.hash(newPassword, 10) : undefined;
const provisionMfa = resetMfa || !resetPassword;
const prisma = new PrismaClient();

try {
  const enrollment = await prisma.$transaction(async (transaction) => {
    const [user] = await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "username" = ${username} AND "role" = 'admin' AND "isActive"
      FOR UPDATE
    `;
    if (!user) throw new Error('Active administrator not found');

    const existing = await transaction.adminMfa.findUnique({ where: { userId: user.id } });
    if (existing && provisionMfa && !resetMfa)
      throw new Error('MFA already exists. Use --reset to replace it.');
    if (!existing && !provisionMfa)
      throw new Error('Enroll the administrator in MFA as part of recovery.');

    if (passwordHash)
      await transaction.user.update({ where: { id: user.id }, data: { password: passwordHash } });
    if (!provisionMfa) return null;

    const kit = generateAdminMfa(user.id, username);
    const settings = {
      encryptedSecret: kit.encryptedSecret,
      recoveryCodeDigests: kit.recoveryCodeDigests,
      lastTotpCounter: null,
    };
    await transaction.adminMfa.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...settings },
      update: settings,
    });
    const { count } = await transaction.adminSession.deleteMany({ where: { userId: user.id } });
    await transaction.adminSecurityEvent.create({
      data: { kind: existing ? 'MFA_RESET' : 'MFA_ENROLLED', targetUserId: user.id },
    });
    if (count > 0) {
      await transaction.adminSecurityEvent.create({
        data: {
          kind: 'SESSION_REVOKED',
          reason: 'MFA_CHANGED',
          targetUserId: user.id,
          revokedSessions: count,
        },
      });
    }
    return kit;
  });

  if (enrollment) {
    console.log('Authenticator setup key:', enrollment.setupKey);
    console.log('Authenticator URI:', enrollment.uri);
    console.log('One-time recovery codes:\n' + enrollment.recoveryCodes.join('\n'));
  }
  if (resetPassword) console.log('Password reset. Existing sessions were revoked.');
} finally {
  await prisma.$disconnect();
}

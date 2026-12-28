'use server';

import { comparePassword, createToken, isUserRole, setAuthCookie } from '@/libs/auth';
import { startAdminSession } from '@/libs/adminSession';
import { recordAdminEvent, recordAdminThrottle } from '@/libs/adminSecurityAudit';
import { clearLoginFailures, getLoginSourceKey, reserveLoginAttempt } from '@/libs/loginRateLimit';
import { prisma } from '@/libs/prisma';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

interface LoginResponse {
  success: boolean;
  message: string;
  error?: string;
}

// Keep the bcrypt work comparable for an existing and an unknown username.
const DUMMY_PASSWORD_HASH = '$2b$10$dJmoshnAr8eHCOi.VLsCweRwx7MurxoaKfgZezf1k4mzATZi41toO';
const invalidCredentials: LoginResponse = {
  success: false,
  message: 'نام کاربری یا رمز عبور اشتباه است',
  error: 'INVALID_CREDENTIALS',
};

const roleDashboards = {
  admin: '/admin/dashboard',
  writer: '/writer/dashboard',
  editor: '/editor/dashboard',
  user: '/user/dashboard',
};

export async function loginUser(
  username: string,
  password: string,
  verificationCode?: string,
): Promise<LoginResponse> {
  let dashboardPath: string;
  try {
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return {
        success: false,
        message: 'فیلدهای نام کاربری و رمز عبور الزامی است',
        error: 'INVALID_INPUT',
      };
    }

    const requestHeaders = await headers();
    const sourceKey = getLoginSourceKey(requestHeaders);
    const attempt = await reserveLoginAttempt(username, requestHeaders);
    if (!attempt) {
      await recordAdminThrottle(sourceKey, 'LOGIN');
      return {
        success: false,
        message: 'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
        error: 'RATE_LIMITED',
      };
    }

    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, role: true, isActive: true, password: true },
    });

    const passwordMatch = await comparePassword(password, user?.password ?? DUMMY_PASSWORD_HASH);
    if (!user?.isActive || !isUserRole(user.role) || !passwordMatch) {
      await recordAdminEvent({
        kind: 'LOGIN_FAILED',
        reason: 'INVALID_CREDENTIALS',
        targetUserId: user?.id,
        sourceKey,
      });
      return invalidCredentials;
    }

    const identity = { id: user.id, username: user.username };
    let token: string;
    if (user.role === 'admin') {
      if (verificationCode === undefined) {
        const settings = await prisma.adminMfa.findUnique({
          where: { userId: user.id },
          select: { userId: true },
        });
        if (!settings) {
          await recordAdminEvent({
            kind: 'LOGIN_FAILED',
            reason: 'MFA_SETUP_REQUIRED',
            targetUserId: user.id,
            sourceKey,
          });
          return {
            success: false,
            error: 'MFA_SETUP_REQUIRED',
            message: 'برای راه‌اندازی ورود دومرحله‌ای با مسئول سامانه تماس بگیرید.',
          };
        }
        return {
          success: false,
          error: 'MFA_REQUIRED',
          message: 'کد برنامهٔ احراز هویت یا کد بازیابی را وارد کنید.',
        };
      }
      const sessionId =
        typeof verificationCode === 'string' && verificationCode.length <= 64
          ? await startAdminSession(
              user.id,
              user.password,
              verificationCode.trim(),
              attempt,
              sourceKey,
            )
          : null;
      if (!sessionId) {
        await recordAdminEvent({
          kind: 'LOGIN_FAILED',
          reason: 'INVALID_FACTOR',
          targetUserId: user.id,
          sourceKey,
        });
        return {
          success: false,
          error: 'INVALID_FACTOR',
          message: 'کد ورود معتبر نیست یا قبلاً استفاده شده است.',
        };
      }
      token = await createToken({ ...identity, role: 'admin', sessionId });
    } else {
      token = await createToken({ ...identity, role: user.role });
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      });
      await clearLoginFailures(attempt);
    }
    await setAuthCookie(token, user.role);
    dashboardPath = roleDashboards[user.role];
  } catch (error) {
    console.error(
      'Login could not be completed',
      error instanceof Error ? error.name : 'UnknownError',
    );
    return {
      success: false,
      message: 'خطای سرور رخ داده است',
      error: 'SERVER_ERROR',
    };
  }
  redirect(dashboardPath);
}

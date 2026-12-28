import 'server-only';
import { cookies } from 'next/headers';
import bcryptjs from 'bcryptjs';
import { getAdminSessionUser, revokeAdminSession } from './adminSession';
import {
  ADMIN_SESSION_MAX_AGE_SECONDS,
  STANDARD_SESSION_MAX_AGE_SECONDS,
  verifyToken,
  type JWTPayload,
} from './sessionToken';
import { prisma } from './prisma';

export { createToken, verifyToken, isUserRole } from './sessionToken';
export type { JWTPayload } from './sessionToken';

// ---------------------------------------------------------------------------
// Password Hashing
// ---------------------------------------------------------------------------

/** Hash a plain-text password before storing it in the database. */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcryptjs.genSalt(10);
  return bcryptjs.hash(password, salt);
}

/** Compare a plain-text password against a stored bcrypt hash. */
export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcryptjs.compare(password, hashedPassword);
}

// ---------------------------------------------------------------------------
// Auth Cookie Management
// ---------------------------------------------------------------------------

/** Store the JWT in an httpOnly cookie after a successful login. */
export async function setAuthCookie(token: string, role: JWTPayload['role']): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: role === 'admin' ? ADMIN_SESSION_MAX_AGE_SECONDS : STANDARD_SESSION_MAX_AGE_SECONDS,
    path: '/',
  });
}

/** Remove the browser cookie after the session has been invalidated. */
export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
}

/** Read the raw auth token from the cookie, if present. */
export async function getAuthCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('auth_token')?.value;
}

export async function endAuthSession(): Promise<void> {
  const token = await getAuthCookie();
  const session = token ? await verifyToken(token) : null;
  if (session?.role === 'admin') await revokeAdminSession(session.id, session.sessionId);
  await removeAuthCookie();
}

// ---------------------------------------------------------------------------
// Current User Helper
// ---------------------------------------------------------------------------

/**
 * Resolve a verified cookie against the live user record on every protected request.
 * Deleted, inactive, or role-changed accounts cannot use an old cookie.
 * Database failures propagate so protected operations fail closed.
 */
export async function getAuthUser(): Promise<JWTPayload | null> {
  const token = await getAuthCookie();
  if (!token) return null;
  const session = await verifyToken(token);
  if (!session) return null;
  if (session.role === 'admin') return getAdminSessionUser(session.id, session.sessionId);

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, username: true, role: true, isActive: true },
  });
  if (!user?.isActive || user.role !== session.role) return null;

  return { id: user.id, username: user.username, role: session.role };
}

/** Every admin action and data access entry point must call this before accessing data. */
export async function requireAdmin(): Promise<JWTPayload> {
  const user = await getAuthUser();
  if (!user || user.role !== 'admin') throw new Error('Access denied');
  return user;
}

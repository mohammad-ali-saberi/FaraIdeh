import 'server-only';
import { cookies } from 'next/headers';
import bcryptjs from 'bcryptjs';
import { verifyToken, type JWTPayload } from './sessionToken';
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
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  });
}

/** Remove the auth cookie (used on logout). */
export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('auth_token');
}

/** Read the raw auth token from the cookie, if present. */
export async function getAuthCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('auth_token')?.value;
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

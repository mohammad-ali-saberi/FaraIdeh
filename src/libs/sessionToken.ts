import { SignJWT, jwtVerify } from 'jose';
import { USER_ROLES, type UserRole } from '@/features/users/roles';
import { JWT_SECRET } from './jwtSecret';

export const ADMIN_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
export const STANDARD_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface JWTPayload {
  id: number;
  username: string;
  role: UserRole;
}

type SessionTokenClaims = JWTPayload &
  ({ role: 'admin'; sessionId: string } | { role: Exclude<UserRole, 'admin'> });

const sessionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && (Object.values(USER_ROLES) as string[]).includes(role);
}

export async function createToken(payload: SessionTokenClaims): Promise<string> {
  const jwt = new SignJWT({ id: payload.id, username: payload.username, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt();

  if (payload.role === 'admin') {
    jwt.setJti(payload.sessionId).setExpirationTime(`${ADMIN_SESSION_MAX_AGE_SECONDS}s`);
  } else {
    jwt.setExpirationTime(`${STANDARD_SESSION_MAX_AGE_SECONDS}s`);
  }

  return jwt.sign(JWT_SECRET);
}

/** Edge-compatible verification; the database remains authoritative for access. */
export async function verifyToken(token: string): Promise<SessionTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      requiredClaims: ['exp'],
    });
    if (
      typeof payload.id !== 'number' ||
      !Number.isSafeInteger(payload.id) ||
      payload.id <= 0 ||
      typeof payload.username !== 'string' ||
      !payload.username ||
      !isUserRole(payload.role)
    ) {
      return null;
    }

    if (payload.role === 'admin') {
      if (typeof payload.jti !== 'string' || !sessionIdPattern.test(payload.jti)) return null;
      return { id: payload.id, username: payload.username, role: 'admin', sessionId: payload.jti };
    }
    return { id: payload.id, username: payload.username, role: payload.role };
  } catch {
    return null;
  }
}

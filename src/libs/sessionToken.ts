import { SignJWT, jwtVerify } from 'jose';
import { USER_ROLES, type UserRole } from '@/features/users/roles';
import { JWT_SECRET } from './jwtSecret';

export interface JWTPayload {
  id: number;
  username: string;
  role: UserRole;
}

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && (Object.values(USER_ROLES) as string[]).includes(role);
}

export async function createToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ id: payload.id, username: payload.username, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

/** Edge-compatible verification; the database remains authoritative for access. */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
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

    return { id: payload.id, username: payload.username, role: payload.role };
  } catch {
    return null;
  }
}

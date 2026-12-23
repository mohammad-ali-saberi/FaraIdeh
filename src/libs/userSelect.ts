import 'server-only';
import type { Prisma } from '@prisma/client';

/** Only the fields used by the admin user list, editor and own profile. */
export const adminUserSelect = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  photo: true,
  role: true,
  isActive: true,
  isProtected: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.UserSelect;

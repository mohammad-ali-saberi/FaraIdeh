'use server';

import { endAuthSession } from '@/libs/auth';
import { redirect } from 'next/navigation';

export async function logoutUser(): Promise<void> {
  await endAuthSession();
  redirect('/login');
}

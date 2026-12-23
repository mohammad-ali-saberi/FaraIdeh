'use server';

import { prisma } from '@/libs/prisma';
import { requireAdmin } from '@/libs/auth';

export const getSocialMedia = async () => {
  await requireAdmin();
  let socialMedia = await prisma.socialMedia.findFirst();

  if (!socialMedia) {
    socialMedia = await prisma.socialMedia.create({
      data: {
        githubLink: '',
        linkedinLink: '',
        instagramLink: '',
        telegramLink: '',
      },
    });
  }

  return socialMedia;
};

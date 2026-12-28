import { getPublicSocialMedia } from '@/app/actions/getPublicSocialMedia';
import { SocialMediaProvider } from '@/context/SocialMediaContext';
import { getPublicHeaderBanners } from '@/features/header-banners/headerBannerData';
import { HeaderBannerProvider } from './header-banner/HeaderBanner';

export default async function PublicSiteProviders({ children }: { children: React.ReactNode }) {
  const [socialMedia, banners] = await Promise.all([
    getPublicSocialMedia(),
    getPublicHeaderBanners(),
  ]);

  return (
    <SocialMediaProvider socialMedia={socialMedia}>
      <HeaderBannerProvider banners={banners}>{children}</HeaderBannerProvider>
    </SocialMediaProvider>
  );
}

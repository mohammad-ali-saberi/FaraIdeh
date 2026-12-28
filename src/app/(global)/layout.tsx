import PublicSiteProviders from '@/components/PublicSiteProviders';

export default function GlobalLayout({ children }: { children: React.ReactNode }) {
  return <PublicSiteProviders>{children}</PublicSiteProviders>;
}

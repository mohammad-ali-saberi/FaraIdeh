// Components
import SliderPageWrapper from '@/views/dashboard/admin/slider/SliderPage';

// Actions
import { getSliders } from '@/app/actions/getSliders';
import { getAdminHeaderBanners } from '@/features/header-banners/headerBannerData';
import { getAdminProjectBanners } from '@/features/projects/projectBannerData';

const SliderPage = async ({ searchParams }: { searchParams: Promise<{ section?: string }> }) => {
  const { section } = await searchParams;
  if (section === 'header') {
    const { banners, error } = await getAdminHeaderBanners();
    return <SliderPageWrapper banners={banners ?? []} section={section} error={error} />;
  }
  if (section === 'projects') {
    const { sliders, error } = await getAdminProjectBanners();
    return <SliderPageWrapper sliders={sliders} section={section} error={error} />;
  }
  const sliders = await getSliders();

  return <SliderPageWrapper sliders={sliders} section="about" />;
};

export default SliderPage;

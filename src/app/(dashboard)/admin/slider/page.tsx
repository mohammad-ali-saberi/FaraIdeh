// Components
import SliderPageWrapper from '@/views/dashboard/admin/slider/SliderPage';

// Actions
import { getSliders } from '@/app/actions/getSliders';
import { getAdminProjectBanners } from '@/features/projects/projectBannerData';

const SliderPage = async ({ searchParams }: { searchParams: Promise<{ section?: string }> }) => {
  const section = (await searchParams).section === 'projects' ? 'projects' : 'about';
  if (section === 'projects') {
    const { sliders, error } = await getAdminProjectBanners();
    return <SliderPageWrapper sliders={sliders} section={section} error={error} />;
  }
  const sliders = await getSliders();

  return <SliderPageWrapper sliders={sliders} section={section} />;
};

export default SliderPage;

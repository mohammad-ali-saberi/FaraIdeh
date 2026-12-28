import Link from 'next/link';
// Components
import HeaderBannerManagement from './HeaderBannerManagement';
import SliderManagement from './SliderManagement';

// Types
import type { HeaderBanner } from '@/features/header-banners/headerBanners';
import type { Slide } from '@/types/SlidesType';

type SliderPageWrapperProps = (
  | { section: 'about' | 'projects'; sliders: Slide[] }
  | { section: 'header'; banners: HeaderBanner[] }
) & {
  error?: string;
};

const SliderPageWrapper = (props: SliderPageWrapperProps) => {
  const { section, error } = props;
  const tabs = [
    { key: 'about', label: 'اسلایدر درباره ما', href: '/admin/slider' },
    { key: 'projects', label: 'اسلایدر پروژه‌ها', href: '/admin/slider?section=projects' },
    { key: 'header', label: 'بنر بالای هدر', href: '/admin/slider?section=header' },
  ] as const;
  return (
    <>
      <nav
        aria-label="مدیریت اسلایدرها"
        className="font-iranYekan mx-4 mt-7 flex flex-wrap gap-x-6 border-b border-divider sm:mx-12"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={section === tab.key ? 'page' : undefined}
            className={`border-b-2 px-2 pb-3 transition-colors hover:text-primary ${section === tab.key ? 'border-primary text-primary font-extrabold' : 'border-transparent text-text-description'}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {error ? (
        <p
          role="alert"
          className="font-iranYekan mx-4 mt-7 rounded-lg border border-divider bg-white px-5 py-4 text-text-description sm:mx-12"
        >
          {error}
        </p>
      ) : props.section === 'header' ? (
        <HeaderBannerManagement banners={props.banners} />
      ) : (
        <SliderManagement
          key={props.section}
          initialSliders={props.sliders}
          section={props.section}
        />
      )}
    </>
  );
};

export default SliderPageWrapper;

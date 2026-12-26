'use client';

import Link from 'next/link';
// Components
import SliderManagement from './SliderManagement';

// Types
import type { Slide } from '@/types/SlidesType';

type SliderPageWrapperProps = {
  sliders: Slide[];
  section: 'about' | 'projects';
  error?: string;
};

const SliderPageWrapper = ({ sliders, section, error }: SliderPageWrapperProps) => {
  const tabs = [
    { key: 'about', label: 'اسلایدر درباره ما', href: '/admin/slider' },
    { key: 'projects', label: 'اسلایدر پروژه‌ها', href: '/admin/slider?section=projects' },
  ] as const;
  return (
    <>
      <nav
        aria-label="مدیریت اسلایدرها"
        className="font-iranYekan mx-12 mt-7 flex gap-6 border-b border-divider"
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
          className="font-iranYekan mx-12 mt-7 rounded-lg border border-divider bg-white px-5 py-4 text-text-description"
        >
          {error}
        </p>
      ) : (
        <SliderManagement key={section} initialSliders={sliders} section={section} />
      )}
    </>
  );
};

export default SliderPageWrapper;

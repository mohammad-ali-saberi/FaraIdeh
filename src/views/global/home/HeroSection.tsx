'use client';

// React Imports
import { useEffect, useRef, useState } from 'react';

// Next Imports
import Image from 'next/image';

// Components
import SplitCtaLink from '@/components/ui/SplitCtaLink';
import Header from '@/components/Header';
import CustomIconEmoji from '@/components/icons/CustomIconEmoji';

// Images
import heroImage from '@/assets/images/bg-HeroSection.png';

const HeroSection = () => {
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroHeight, setHeroHeight] = useState(800);

  useEffect(() => {
    if (heroRef.current) {
      setHeroHeight(heroRef.current.offsetTop + heroRef.current.offsetHeight);
    }
  }, []);

  return (
    <div ref={heroRef} className="relative min-h-screen w-full">
      <Image
        src={heroImage}
        alt="تیم فراایده در حال طراحی و توسعه وب‌سایت و اپلیکیشن"
        fill
        priority
        sizes="100vw"
        className="object-cover"
        placeholder="empty"
      />

      <div className="absolute inset-y-0 right-0 bg-hero-overlay/75 w-full sm:w-3/4 md:w-2/3 lg:w-1/2 sm:rounded-tl-[35px] md:rounded-tl-[45px] flex items-center justify-center px-4 sm:px-6 md:px-8">
        <div className="flex flex-col items-end justify-end">
          <h1 className="font-iranYekan font-extrabold text-white text-right text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-relaxed sm:leading-relaxed md:leading-relaxed lg:leading-16">
            ایده بسپار؛ اجرا با ما
          </h1>
          <p className="text-text font-iranYekan text-sm sm:text-base md:text-lg mt-3 sm:mt-4 rtl leading-6.5">
            در فراایده، ایده‌ها به تجربۀ واقعی کاربر تبدیل می‌شوند؛ از استراتژی تا اجرا در کنار شما
            هستیم.
          </p>

          <SplitCtaLink
            href="/order-form"
            variant="hero"
            label="شروع همکاری"
            ariaLabel="شروع همکاری — رفتن به فرم سفارش"
            icon={<CustomIconEmoji size={20} className="sm:w-6 sm:h-6 md:w-7 md:h-7" />}
          />

          <div className="mt-4 sm:mt-5 text-[11px] sm:text-xs text-white/70 font-iranYekan flex flex-row-reverse gap-2 sm:gap-3">
            <span>پاسخگویی سریع</span>
            <span>•</span>
            <span>تحویل به‌موقع</span>
            <span>•</span>
            <span>پشتیبانی</span>
          </div>
        </div>
      </div>

      <Header colorIcon="white" heroSectionHeight={heroHeight} />
    </div>
  );
};

export default HeroSection;

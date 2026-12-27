'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Keyboard, Pagination } from 'swiper/modules';
import Container from '@/components/Container';
import type { ProjectBanner } from '@/features/projects/projectBanners';
import 'swiper/css';
import 'swiper/css/pagination';
import styles from './ProjectBannerSlider.module.css';

export default function ProjectBannerSlider({ banners }: { banners: ProjectBanner[] }) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [mouseOver, setMouseOver] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const multiple = banners.length > 1;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!swiper || swiper.destroyed) return;
    if (multiple && !mouseOver && !keyboardFocus && !reducedMotion) swiper.autoplay.start();
    else swiper.autoplay.stop();
  }, [swiper, multiple, mouseOver, keyboardFocus, reducedMotion]);

  if (!banners.length) return null;

  return (
    <Container className="mt-8 lg:mt-12">
      <section
        aria-label="بنرهای نمونه‌کارها"
        dir="rtl"
        className={styles.slider}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setMouseOver(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setMouseOver(false);
        }}
        onFocusCapture={(event) => {
          if (event.target.matches(':focus-visible')) setKeyboardFocus(true);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setKeyboardFocus(false);
          }
        }}
      >
        <Swiper
          modules={[A11y, Autoplay, Keyboard, Pagination]}
          onSwiper={setSwiper}
          slidesPerView={1}
          rewind={multiple}
          speed={reducedMotion ? 0 : 300}
          autoplay={multiple ? { delay: 1500, disableOnInteraction: false } : false}
          pagination={multiple ? { clickable: true, el: `.${styles.pagination}` } : false}
          keyboard={{ enabled: multiple, onlyInViewport: true }}
          a11y={{
            paginationBulletMessage: 'نمایش بنر {{index}}',
            slideLabelMessage: '{{index}} از {{slidesLength}}',
          }}
        >
          {banners.map((banner, index) => {
            const image = (
              <Image
                src={banner.image}
                alt={banner.alt}
                fill
                sizes="100vw"
                unoptimized={banner.unoptimized}
                className={banner.fit === 'contain' ? 'object-contain' : 'object-cover'}
              />
            );
            return (
              <SwiperSlide key={`${banner.image}-${index}`}>
                {banner.href ? (
                  <Link href={banner.href} className={styles.banner}>
                    {image}
                  </Link>
                ) : (
                  <div className={styles.banner}>{image}</div>
                )}
              </SwiperSlide>
            );
          })}
          {multiple && (
            <div slot="container-end" className={styles.controls}>
              <div className={styles.pagination} />
            </div>
          )}
        </Swiper>
      </section>
    </Container>
  );
}

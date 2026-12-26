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
  const [paused, setPaused] = useState(false);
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
    if (multiple && !paused && !reducedMotion) swiper.autoplay.start();
    else swiper.autoplay.stop();
  }, [swiper, multiple, paused, reducedMotion]);

  if (!banners.length) return null;

  return (
    <Container className="mt-8 lg:mt-12">
      <section
        aria-label="بنرهای نمونه‌کارها"
        dir="rtl"
        className={styles.slider}
        onFocusCapture={(event) => {
          if (
            event.target.matches(':focus-visible') &&
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setPaused(true);
          }
        }}
      >
        <Swiper
          modules={[A11y, Autoplay, Keyboard, Pagination]}
          onSwiper={setSwiper}
          slidesPerView={1}
          rewind={multiple}
          speed={reducedMotion ? 0 : 300}
          autoplay={
            multiple ? { delay: 1500, disableOnInteraction: false, pauseOnMouseEnter: true } : false
          }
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
              {!reducedMotion && (
                <button
                  type="button"
                  className={styles.pause}
                  aria-label={paused ? 'پخش خودکار اسلایدر' : 'توقف پخش خودکار اسلایدر'}
                  onClick={() => setPaused((previous) => !previous)}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="currentColor"
                  >
                    {paused ? (
                      <path d="M8 5v14l12-7-12-7Z" />
                    ) : (
                      <path d="M7 5h4v14H7zM14 5h4v14h-4z" />
                    )}
                  </svg>
                </button>
              )}
            </div>
          )}
        </Swiper>
      </section>
    </Container>
  );
}

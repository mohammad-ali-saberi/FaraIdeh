'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { PublishedHeaderBanner } from '@/features/header-banners/headerBanners';
import HeaderBannerImage from './HeaderBannerImage';
import styles from './HeaderBanner.module.css';

const HeaderBannerContext = createContext<{
  banners: PublishedHeaderBanner[];
  onImageError: (photo: string) => void;
}>({ banners: [], onImageError: () => {} });
const ROTATION_INTERVAL_MS = 6000;

export function HeaderBannerProvider({
  banners,
  children,
}: {
  banners: PublishedHeaderBanner[];
  children: React.ReactNode;
}) {
  const [unavailablePhotos, setUnavailablePhotos] = useState<string[]>([]);
  const visibleBanners = banners.filter((banner) => !unavailablePhotos.includes(banner.photo));

  const onImageError = (photo: string) => {
    setUnavailablePhotos((photos) => (photos.includes(photo) ? photos : [...photos, photo]));
  };

  return (
    <HeaderBannerContext.Provider value={{ banners: visibleBanners, onImageError }}>
      {visibleBanners.length > 0 && <div className={styles.spacer} aria-hidden="true" />}
      {children}
    </HeaderBannerContext.Provider>
  );
}

export default function HeaderBanner() {
  const { banners, onImageError } = useContext(HeaderBannerContext);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (count < 2 || hovered || focused) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;

    const syncTimer = () => {
      window.clearInterval(timer);
      if (!motion.matches && !document.hidden) {
        timer = window.setInterval(() => {
          setIndex((current) => (current + 1) % count);
        }, ROTATION_INTERVAL_MS);
      }
    };

    syncTimer();
    motion.addEventListener('change', syncTimer);
    document.addEventListener('visibilitychange', syncTimer);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener('change', syncTimer);
      document.removeEventListener('visibilitychange', syncTimer);
    };
  }, [count, hovered, focused]);

  const active = banners[index % count];
  if (!active) return null;

  return (
    <a
      className={styles.banner}
      href={active.linkUrl}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {banners.map((banner) => (
        <div key={banner.id} hidden={banner.id !== active.id} className={styles.frame}>
          <HeaderBannerImage photo={banner.photo} onError={() => onImageError(banner.photo)} />
        </div>
      ))}
    </a>
  );
}

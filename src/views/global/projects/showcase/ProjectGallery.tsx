'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';
import type { ShowcaseImage } from './types';
import styles from './showcase.module.css';

export default function ProjectGallery({ images }: { images: ShowcaseImage[] }) {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const active = images[selected] ?? images[0];
  const move = (direction: number) =>
    setSelected((index) => (index + direction + images.length) % images.length);

  if (!active) return null;

  return (
    <section className={styles.gallery} aria-label="گالری تصاویر پروژه">
      <div className={styles.galleryPanel}>
        <div className={styles.galleryTop}>
          <h2>تصاویر پروژه</h2>
          {images.length > 1 && (
            <span className="font-yekanBakhFaNum" dir="ltr">
              {selected + 1} / {images.length}
            </span>
          )}
        </div>
        <figure>
          <button
            type="button"
            className={styles.visualFrame}
            onClick={() => {
              setExpanded(true);
              dialogRef.current?.showModal();
            }}
            aria-label={`بزرگ‌نمایی ${active.title}`}
          >
            <Image
              src={active.src}
              alt={active.alt}
              fill
              priority={selected === 0}
              sizes="(max-width: 639px) 90vw, (max-width: 1023px) 520px, 500px"
              className={styles.visualImage}
            />
            <span className={styles.expand} aria-hidden="true">
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6" />
              </svg>
            </span>
          </button>
          <figcaption className={styles.caption} aria-live="polite">
            <strong>{active.title}</strong>
            {active.caption && <span>{active.caption}</span>}
          </figcaption>
        </figure>
        {images.length > 1 && (
          <div className={styles.thumbnails} aria-label="انتخاب تصویر">
            {images.map((image, index) => (
              <button
                key={index}
                type="button"
                className={styles.thumbnail}
                aria-label={`نمایش ${image.title}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
              >
                <Image src={image.src} alt="" fill sizes="84px" className={styles.thumbnailImage} />
              </button>
            ))}
          </div>
        )}
      </div>
      <dialog
        ref={dialogRef}
        className={styles.lightbox}
        aria-label="نمای بزرگ تصویر پروژه"
        onClose={() => setExpanded(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        onKeyDown={(event) => {
          if (images.length < 2) return;
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            move(-1);
          }
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            move(1);
          }
        }}
      >
        <button
          type="button"
          className={`${styles.lightboxControl} ${styles.close}`}
          aria-label="بستن تصویر"
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
        {images.length > 1 && (
          <>
            <button
              type="button"
              className={`${styles.lightboxControl} ${styles.previous}`}
              aria-label="تصویر قبلی"
              onClick={() => move(-1)}
            >
              <ArrowRightIcon size={24} />
            </button>
            <button
              type="button"
              className={`${styles.lightboxControl} ${styles.next}`}
              aria-label="تصویر بعدی"
              onClick={() => move(1)}
            >
              <ArrowRightIcon size={24} className="rotate-180" />
            </button>
          </>
        )}
        {expanded && (
          <figure className={styles.lightboxFigure}>
            <div className={styles.lightboxImage}>
              <Image
                src={active.src}
                alt={active.alt}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
            <figcaption aria-live="polite">
              {active.title}
              {images.length > 1 && (
                <span className="font-yekanBakhFaNum" dir="ltr">
                  {' '}
                  — {selected + 1} / {images.length}
                </span>
              )}
            </figcaption>
          </figure>
        )}
      </dialog>
    </section>
  );
}

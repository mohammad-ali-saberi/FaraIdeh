'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import Container from '@/components/Container';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';
import type { ProjectShowcaseData, ShowcaseImage } from './types';

interface ProjectShowcaseProps {
  project: ProjectShowcaseData;
  backHref?: string;
}

function GalleryLightbox({
  images,
  selected,
  onClose,
}: {
  images: ShowcaseImage[];
  selected: number;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(selected);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const image = images[current];

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const goNext = () => setCurrent((prev) => (prev + 1) % images.length);
  const goPrev = () => setCurrent((prev) => (prev - 1 + images.length) % images.length);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center overflow-hidden overscroll-contain bg-black/90 backdrop-blur-sm open:flex"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') goPrev();
        if (e.key === 'ArrowLeft') goNext();
      }}
      aria-modal="true"
      aria-label="گالری تصاویر"
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-6 left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        aria-label="بستن"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      {/* Navigation */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute right-6 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="تصویر قبلی"
          >
            <ArrowRightIcon size={24} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute left-6 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 rotate-180 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="تصویر بعدی"
          >
            <ArrowRightIcon size={24} />
          </button>
        </>
      )}

      {/* Image */}
      <div className="relative max-h-[85vh] max-w-[90vw]">
        <Image
          src={image.src}
          alt={image.alt}
          width={1200}
          height={800}
          className="max-h-[85vh] w-auto rounded-2xl object-contain"
          sizes="90vw"
        />
        {image.caption && (
          <p className="font-iranYekan mt-4 text-center text-sm text-white/80">{image.caption}</p>
        )}
      </div>

      {/* Counter */}
      {images.length > 1 && (
        <div
          aria-live="polite"
          className="font-yekanBakhFaNum absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-2 text-sm text-white"
        >
          {current + 1} / {images.length}
        </div>
      )}
    </dialog>
  );
}

export default function ProjectShowcase({ project, backHref = '/projects' }: ProjectShowcaseProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  const {
    name,
    latinName,
    category,
    headline,
    summary,
    year,
    requesterName,
    cover,
    overview,
    gallery,
    technologies,
    links,
  } = project;

  const hasGallery = gallery && gallery.length > 0;
  const hasOverview = overview && overview.length > 0;

  const openLightbox = (index: number) => {
    setSelectedImage(index);
    setLightboxOpen(true);
  };

  return (
    <>
      <div className="relative w-full bg-white pt-4 sm:pt-6 md:pt-8">
        <Container>
          <Header colorIcon="black" />

          <main className="mt-32 pb-16 lg:mt-44 lg:pb-24" dir="rtl">
            {/* Back link */}
            <Link
              href={backHref}
              className="font-iranYekan group mb-8 inline-flex items-center gap-2 text-sm text-ink-muted transition-colors hover:text-primary"
            >
              <ArrowRightIcon
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
              بازگشت به نمونه‌کارها
            </Link>

            {/* Header */}
            <div className="mb-6 lg:mb-8">
              <div className="mb-4 h-1 w-12 rounded-full bg-orange lg:mb-5" />

              <h1 className="font-iranYekan text-2xl font-extrabold leading-relaxed text-ink sm:text-3xl lg:text-4xl lg:leading-normal">
                {name}
                {latinName && (
                  <span
                    lang="en"
                    dir="ltr"
                    className="mr-3 text-lg font-semibold text-ink-muted sm:text-xl lg:text-2xl"
                  >
                    {latinName}
                  </span>
                )}
              </h1>

              {/* Meta */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-5">
                <span className="font-iranYekan inline-flex items-center gap-1.5 rounded-full border border-[#dbe6ff] bg-[#f0f5ff] px-3 py-1.5 text-xs font-extrabold text-primary">
                  {category}
                </span>

                {year && (
                  <span className="font-iranYekan inline-flex items-center gap-1.5 text-sm text-meta-ink">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="shrink-0 text-meta-muted"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                    <span className="font-yekanBakhFaNum">{year}</span>
                  </span>
                )}

                {requesterName && (
                  <span className="font-iranYekan inline-flex items-center gap-1.5 text-sm text-meta-ink">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="shrink-0 text-meta-muted"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    {requesterName}
                  </span>
                )}
              </div>
            </div>

            {/* Cover image */}
            <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-2xl lg:mt-8 lg:rounded-3xl">
              <Image
                src={cover.src}
                alt={cover.alt}
                fill
                priority
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-black/5 lg:rounded-3xl" />
            </div>

            {/* Summary / Headline */}
            {(headline || summary) && (
              <div className="mt-8 lg:mt-12">
                {headline && (
                  <h2 className="font-iranYekan text-xl font-extrabold leading-relaxed text-ink sm:text-2xl">
                    {headline}
                  </h2>
                )}
                {summary && (
                  <p className="font-iranYekan mt-3 text-base leading-8 text-ink-muted lg:text-lg lg:leading-9">
                    {summary}
                  </p>
                )}
              </div>
            )}

            {/* Overview cards */}
            {hasOverview && (
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-6">
                {overview.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-border-subtle bg-white p-5 shadow-sm transition-shadow hover:shadow-md lg:p-6"
                  >
                    <h3 className="font-iranYekan text-base font-extrabold text-ink lg:text-lg">
                      {item.title}
                    </h3>
                    <p className="font-iranYekan mt-2 text-sm leading-7 text-ink-muted">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Gallery */}
            {hasGallery && (
              <section className="mt-12 lg:mt-16">
                <div className="mb-6 flex items-center gap-3">
                  <div className="h-0.5 w-6 rounded-full bg-orange" />
                  <h2 className="font-iranYekan text-lg font-extrabold text-ink lg:text-xl">
                    گالری تصاویر
                  </h2>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
                  {gallery.map((image, index) => (
                    <button
                      key={image.title || index}
                      type="button"
                      onClick={() => openLightbox(index)}
                      className="group relative aspect-video overflow-hidden rounded-xl transition-transform hover:scale-[1.02] lg:rounded-2xl"
                    >
                      <Image
                        src={image.src}
                        alt={image.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/5 lg:rounded-2xl" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                          className="opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <circle cx="11" cy="11" r="8" />
                          <path d="m21 21-4.35-4.35M11 8v6M8 11h6" />
                        </svg>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Technologies & Links */}
            {(technologies?.length || links?.length) && (
              <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16">
                {/* Technologies */}
                {technologies && technologies.length > 0 && (
                  <div>
                    <h3 className="font-iranYekan mb-4 text-base font-extrabold text-ink">
                      فناوری‌ها
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {technologies.map((tech) => (
                        <span
                          key={tech}
                          dir="ltr"
                          className="font-iranYekan rounded-full border border-tag-border bg-tag-surface px-4 py-2 text-sm font-semibold text-meta-ink transition-colors hover:border-primary/40 hover:bg-white hover:text-primary"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Links */}
                {links && links.length > 0 && (
                  <div>
                    <h3 className="font-iranYekan mb-4 text-base font-extrabold text-ink">
                      لینک‌ها
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-iranYekan inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-white px-5 py-3 text-sm font-semibold text-primary shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                        >
                          {link.label}
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M7 17L17 7M17 7H7M17 7v10" />
                          </svg>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CTA */}
            <div className="mt-14 flex flex-col items-center justify-between gap-5 rounded-2xl border border-border-subtle bg-cover-surface px-6 py-8 sm:flex-row sm:gap-4 lg:mt-20 lg:rounded-3xl lg:px-10 lg:py-10">
              <div>
                <h2 className="font-iranYekan text-xl font-extrabold text-ink lg:text-2xl">
                  پروژه‌ای مشابه در ذهن دارید؟
                </h2>
                <p className="font-iranYekan mt-2 text-sm text-ink-muted lg:text-base">
                  درباره نیازتان با تیم فراایده صحبت کنید.
                </p>
              </div>
              <Link
                href="/order-form"
                className="font-iranYekan inline-flex shrink-0 items-center gap-3 rounded-xl bg-primary px-6 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-ink lg:px-8 lg:py-4 lg:text-base"
              >
                گفت‌وگو با فراایده
                <ArrowRightIcon size={18} className="rotate-180" />
              </Link>
            </div>
          </main>
        </Container>
      </div>

      <Footer />

      {/* Lightbox */}
      {lightboxOpen && gallery && (
        <GalleryLightbox
          images={gallery}
          selected={selectedImage}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}

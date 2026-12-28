'use client';

import { useActionState, useState } from 'react';
import { saveHeaderBanner } from '@/app/actions/saveHeaderBanner';
import HeaderBannerImage from '@/components/header-banner/HeaderBannerImage';
import bannerStyles from '@/components/header-banner/HeaderBanner.module.css';
import type { HeaderBanner } from '@/features/header-banners/headerBanners';

const urlInputClass =
  'mt-2 block w-full rounded-lg border border-divider bg-surface-muted px-3 py-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-primary';

function BannerPreview({ photo }: { photo: string | null }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={bannerStyles.preview}>
      {photo && !failed ? (
        <HeaderBannerImage photo={photo} onError={() => setFailed(true)} />
      ) : (
        <p className="grid h-full place-items-center px-3 text-sm text-ink-muted">
          {failed ? 'تصویر بارگیری نشد.' : 'تصویری برای این بنر ثبت نشده است.'}
        </p>
      )}
    </div>
  );
}

function BannerForm({ banner }: { banner: HeaderBanner }) {
  const [result, formAction, pending] = useActionState(saveHeaderBanner.bind(null, banner.id), {});
  const [photo, setPhoto] = useState(banner.photo ?? '');
  const [linkUrl, setLinkUrl] = useState(banner.linkUrl);
  const [isActive, setIsActive] = useState(banner.isActive);
  const saved = result.banner ?? banner;
  const name = banner.id === 1 ? 'بنر اول' : 'بنر دوم';

  return (
    <form
      action={formAction}
      aria-label={name}
      className="rounded-xl border border-divider bg-white p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="font-extrabold text-ink">{name}</h2>
        <span className="text-xs font-semibold text-ink-muted">
          {saved.photo ? (saved.isActive ? 'فعال در سایت' : 'غیرفعال') : 'بدون تصویر'}
        </span>
      </div>
      <BannerPreview key={saved.photo} photo={saved.photo} />

      <fieldset disabled={pending} className="mt-4 space-y-4 disabled:opacity-60">
        <label
          className="block text-sm font-semibold text-ink"
          htmlFor={`banner-photo-${banner.id}`}
        >
          لینک مستقیم تصویر
          <input
            id={`banner-photo-${banner.id}`}
            name="photo"
            type="url"
            dir="ltr"
            maxLength={2048}
            value={photo}
            onChange={(event) => setPhoto(event.target.value)}
            placeholder="https://…"
            className={urlInputClass}
          />
        </label>
        <label
          className="block text-sm font-semibold text-ink"
          htmlFor={`banner-link-${banner.id}`}
        >
          لینک مقصد بنر
          <input
            id={`banner-link-${banner.id}`}
            name="linkUrl"
            type="url"
            dir="ltr"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            maxLength={2048}
            required
            className={urlInputClass}
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              name="isActive"
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="size-4 accent-primary"
            />
            نمایش در سایت
          </label>
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {pending ? 'در حال ذخیره…' : 'ذخیرهٔ بنر'}
          </button>
        </div>
      </fieldset>
      {result.error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {result.error}
        </p>
      )}
      {result.banner && (
        <p className="mt-3 text-sm text-green-800" role="status">
          بنر ذخیره شد.
        </p>
      )}
    </form>
  );
}

export default function HeaderBannerManagement({ banners }: { banners: HeaderBanner[] }) {
  return (
    <section className="font-iranYekan max-h-[min(42rem,calc(100vh-15rem))] overflow-y-auto px-4 py-5 sm:px-12">
      <p className="mb-4 text-sm leading-7 text-ink-muted">
        لینک مستقیم HTTPS یک تصویر عریض را وارد کنید. بنر فقط وقتی در سایت نمایش داده می‌شود که
        تصویر داشته باشد و فعال باشد.
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        {banners.map((banner) => (
          <BannerForm key={banner.id} banner={banner} />
        ))}
      </div>
    </section>
  );
}

import Image from 'next/image';
import Container from '@/components/Container';
import LargeLabel from '@/components/LargeLabel';
import SmallLabel from '@/components/SmallLabel';
import { FARAPET_URL } from '@/features/header-banners/headerBanners';
import cover from '@/assets/images/farapet/farapet-cover.webp';
import logo from '@/assets/images/farapet/farapet-logo.webp';
import FaraPetDecoration from './FaraPetDecoration';

const features = ['یادآوری واکسن و دارو', 'ثبت سوابق دامپزشکی', 'پیگیری هزینه‌های مراقبت'];

export default function FaraPetSection() {
  return (
    <section id="fara-pet" aria-label="فراپت" className="mt-10 scroll-mt-52 sm:mt-16 md:mt-20">
      <Container className="relative isolate">
        <FaraPetDecoration />

        <div className="flex flex-col items-center">
          <div lang="en">
            <SmallLabel title="FARA PET" variant="orange" />
          </div>
          <LargeLabel label="FARA PET" subLabel="مراقبت منظم‌تر از حیوان خانگی" />
        </div>

        <div
          className="mx-auto mt-5 grid max-w-6xl items-center gap-6 sm:mt-8 sm:gap-8 lg:mt-1 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14 xl:-mt-8 xl:gap-20"
          dir="rtl"
        >
          <div className="relative aspect-content-cover overflow-hidden rounded-content-cover bg-surface-muted lg:col-start-2 lg:row-start-1">
            <Image
              src={cover}
              alt="فهرست مراقبت‌های امروز در فراپت روی گوشی، بین گربهٔ نارنجی و سگ گلدن"
              fill
              sizes="(min-width: 1280px) 620px, (min-width: 1024px) 52vw, 100vw"
              className="object-cover"
              placeholder="blur"
            />
            <Image
              src={logo}
              alt=""
              className="absolute top-4 left-4 h-auto w-20 sm:top-6 sm:left-6 sm:w-28"
              sizes="(min-width: 640px) 112px, 80px"
            />
          </div>

          <div className="font-iranYekan lg:col-start-1 lg:row-start-1">
            <p className="text-sm leading-7 text-ink-muted sm:text-base sm:leading-8">
              <strong className="font-bold text-ink">فراپت، محصول تیم فراایده،</strong> به شما کمک
              می‌کند کارهای مراقبت از حیوان خانگی‌تان را یک‌جا ثبت و پیگیری کنید.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm font-medium text-ink sm:text-base">
              {features.map((feature) => (
                <li key={feature} className="flex items-center gap-3">
                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-orange" />
                  {feature}
                </li>
              ))}
            </ul>

            <a
              href={FARAPET_URL}
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none sm:text-base"
            >
              مشاهده سایت فراپت
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}

import type { ProjectShowcaseData } from './types';
import deroCover from '@/assets/images/showcase/dero-cover.webp';
import deroIntro from '@/assets/images/showcase/dero-1.webp';
import deroExplore from '@/assets/images/showcase/dero-2.webp';
import deroDetails from '@/assets/images/showcase/dero-3.webp';
import faraidehCover from '@/assets/images/showcase/faraideh-cover.webp';
import faraidehDesktop from '@/assets/images/showcase/faraideh-desktop.webp';
import faraidehMobile from '@/assets/images/showcase/faraideh-mobile.webp';
import narenjCover from '@/assets/images/showcase/narenj-cover.webp';

// Synthetic review content. Public project records and publication permissions
// will be connected in the next implementation phase.
export const reviewProjects: ProjectShowcaseData[] = [
  {
    slug: 'dero',
    name: 'درو',
    latinName: 'Dero',
    category: 'طراحی اپلیکیشن موبایل',
    categoryKey: 'application',
    headline: 'راهی برای مشارکت در تولید',
    summary:
      'نمونه اولیه یک اپلیکیشن برای آشنایی با فرصت‌های مشارکت در کشاورزی، دامداری و صنایع‌دستی.',
    facts: [
      { label: 'نوع پروژه', value: 'نمونه اولیه مسابقاتی' },
      { label: 'حوزه', value: 'کشاورزی و مشارکت در تولید' },
    ],
    cover: {
      src: deroCover,
      alt: 'دو موکاپ موبایل از ایده درو',
      title: 'معرفی درو',
      caption: 'بازسازی مفهومی با تصاویر معرفی موجود در مخزن درو',
    },
    overview: [
      {
        title: 'مسئله',
        text: 'کشاورزی که برای برداشت محصول به کمک نیاز دارد، چطور می‌تواند طرح خود را به سرمایه‌گذار معرفی کند؟ درو با همین سؤال شکل گرفت.',
      },
      {
        title: 'راهکار طراحی',
        text: 'ایده پروژه این بود که کاربر بتواند موضوع یک درخواست را بشناسد، جزئیات آن را مرور کند و راه ارتباط با تولیدکننده را بیابد.',
      },
    ],
    gallery: [
      {
        src: deroIntro,
        alt: 'موکاپ صفحه معرفی درو با تصویر کشاورز',
        title: 'آشنایی با ایده',
        caption: 'نمای معرفی به کاربر توضیح می‌دهد مشارکت میان چه کسانی شکل می‌گیرد.',
      },
      {
        src: deroExplore,
        alt: 'موکاپ یک درخواست باغ سیب با داده نمونه',
        title: 'مرور فرصت‌ها',
        caption: 'خلاصه موضوع، نوع فعالیت و محصول به شناخت سریع درخواست کمک می‌کند.',
      },
      {
        src: deroDetails,
        alt: 'موکاپ معرفی درخواست و تصویر ارتباط دو نفر',
        title: 'شناخت تولیدکننده',
        caption:
          'نمای مفهومی جزئیات برای توضیح نیاز تولیدکننده طراحی شده است. اطلاعات نمونه هستند.',
      },
    ],
    outcome:
      'درو در حد یک نمونه اولیه مسابقاتی باقی مانده و در حال حاضر برنامه‌ای برای ادامه توسعه آن وجود ندارد.',
    contributors: ['سید محمد علی صابری', 'سید محمد مهدی صابری'],
    technologies: ['React Native', 'Expo', 'JavaScript'],
    links: [{ kind: 'github', href: 'https://github.com/mohammad-ali-saberi/dero' }],
  },
  {
    slug: 'narenj',
    name: 'نارنج',
    category: 'طراحی سایت',
    categoryKey: 'website',
    headline: 'نمونه‌کار طراحی وب‌سایت',
    summary: 'نمونه‌کاری از آرشیو پروژه‌های فراایده.',
    facts: [{ label: 'نوع پروژه', value: 'طراحی وب' }],
    cover: {
      src: narenjCover,
      alt: 'تصویر مفهومی نمونه‌کار نارنج',
      title: 'کاور مفهومی نارنج',
      caption: 'کاور آزمایشی؛ تصاویر و جزئیات اصلی هنوز تأیید نشده‌اند.',
    },
    overview: [],
  },
  {
    slug: 'faraideh-ui',
    name: 'رابط کاربری فراایده',
    latinName: 'FaraIdeh',
    category: 'طراحی UI/UX',
    categoryKey: 'uiux',
    headline: 'مسیر ساده‌تر برای شناخت نمونه‌کارها',
    summary:
      'مروری بر طرح پیشنهادی صفحه نمونه‌کارهای فراایده با تمرکز بر نظم بصری، هویت فارسی و دسترسی به جزئیات پروژه.',
    status: 'طرح پیشنهادی',
    facts: [
      { label: 'نوع پروژه', value: 'طراحی رابط وب' },
      { label: 'حوزه', value: 'معرفی نمونه‌کارها' },
    ],
    cover: {
      src: faraidehCover,
      alt: 'موکاپ مرورگر با پیش‌نمایش نمونه‌کارهای فراایده',
      title: 'طرح صفحه پروژه‌ها',
      caption: 'پیش‌نمایش طراحی پیشنهادی، قبل از استقرار',
    },
    overview: [
      {
        title: 'مسئله',
        text: 'بازدیدکننده باید بتواند نمونه‌کارها را سریع پیدا کند و تفاوت پروژه‌ها را درک کند.',
      },
      {
        title: 'راهکار طراحی',
        text: 'سربرگ کوتاه، فیلتر دسته‌بندی، چیدمان سه‌ستونه پلکانی فعلی و مسیر ورود به مطالعه موردی هر پروژه.',
      },
    ],
    gallery: [
      {
        src: faraidehDesktop,
        alt: 'نمای پیشنهادی دسکتاپ با سه ستون پلکانی',
        title: 'نسخه دسکتاپ',
        caption: 'سه ستون با فاصله عمودی متفاوت، کاورهای بزرگ و فیلترهای دسته‌بندی.',
      },
      {
        src: faraidehMobile,
        alt: 'نمای پیشنهادی تک‌ستونه در موبایل',
        title: 'نسخه موبایل',
        caption: 'کارت‌ها در یک ستون قرار دارند تا مرور و انتخاب پروژه راحت باشد.',
      },
    ],
    outcome: 'این طرح برای بررسی تجربه کاربری صفحه نمونه‌کارها آماده شده است.',
  },
];

export function findReviewProject(slug: string) {
  return reviewProjects.find((project) => project.slug === slug);
}

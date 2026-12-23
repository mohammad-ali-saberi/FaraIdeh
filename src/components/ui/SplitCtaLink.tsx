import type { ReactNode } from 'react';
import Link from 'next/link';

type SplitCtaVariant = 'hero' | 'order';

interface SplitCtaLinkProps {
  href: string;
  label: string;
  icon: ReactNode;
  variant: SplitCtaVariant;
  ariaLabel?: string;
}

const linkBase =
  'bg-orange text-white font-iranYekan font-semibold rounded group hover:bg-orange/90 transition-colors duration-200 flex flex-row-reverse items-center gap-2 sm:gap-3';
const iconBase =
  'bg-cta-icon py-3 px-4 rounded-l mr-1 group-hover:bg-cta-icon-hover transition-colors duration-200';

const variants = {
  hero: {
    link: 'pr-4 mt-4 sm:mt-6 md:mt-7',
    icon: 'md:px-5',
    text: 'text-sm sm:text-base',
  },
  order: {
    link: 'pr-3 sm:pr-4',
    icon: 'sm:py-4 sm:px-5',
    text: 'text-sm sm:text-base text-nowrap',
  },
} as const;

/** The existing split-orange navigation CTA, with its original order and responsive sizes. */
const SplitCtaLink = ({ href, label, icon, variant, ariaLabel }: SplitCtaLinkProps) => {
  const styles = variants[variant];
  const text = <span className={styles.text}>{label}</span>;
  const iconSurface = <div className={`${iconBase} ${styles.icon}`}>{icon}</div>;

  return (
    <Link href={href} aria-label={ariaLabel} className={`${linkBase} ${styles.link}`}>
      {variant === 'hero' ? (
        <>
          {text}
          {iconSurface}
        </>
      ) : (
        <>
          {iconSurface}
          {text}
        </>
      )}
    </Link>
  );
};

export default SplitCtaLink;

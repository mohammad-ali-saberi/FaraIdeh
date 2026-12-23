import type { ReactNode } from 'react';

type ContentCardVariant = 'project' | 'blog' | 'team';

interface ContentCardProps {
  children: ReactNode;
  variant?: ContentCardVariant;
}

const shell =
  'group relative rounded-content-card border border-border-subtle bg-white p-3 shadow-content-card transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-primary/30';

const variants: Record<ContentCardVariant, string> = {
  project: 'hover:shadow-content-card-hover',
  blog: 'h-full hover:shadow-content-card-hover',
  team: 'flex h-full flex-col overflow-hidden hover:shadow-content-card-hover-soft',
};

export const contentCardStyles = {
  linkFocus:
    'rounded-content-link focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none',
  cover: 'relative aspect-content-cover w-full overflow-hidden rounded-content-cover',
  hairline: 'pointer-events-none absolute inset-0 rounded-content-cover ring-1 ring-black/5',
  image:
    'object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]',
  heading:
    'font-iranYekan text-lg font-extrabold text-ink transition-colors duration-300 group-hover:text-primary sm:text-xl',
  summary: 'font-iranYekan mt-2 line-clamp-2 text-sm leading-7 font-medium text-text-description',
  arrow:
    'absolute -bottom-7 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white ring-4 ring-white transition-all duration-500 ease-out group-hover:scale-110',
  arrowIcon:
    'rotate-[-135deg] transition-transform duration-500 ease-out group-hover:rotate-[-180deg]',
} as const;

/** Shared shell; variants intentionally retain the existing per-card layout and hover shadow. */
const ContentCard = ({ children, variant = 'project' }: ContentCardProps) => (
  <div className={`${shell} ${variants[variant]}`}>{children}</div>
);

export default ContentCard;

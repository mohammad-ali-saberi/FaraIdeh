import type { StaticImageData } from 'next/image';
import type { ProjectCategory } from '@/features/projects/categories';

export type ShowcaseImage = {
  src: StaticImageData | string;
  alt: string;
  title: string;
  caption: string;
};

export type ProjectShowcaseData = {
  slug: string;
  name: string;
  latinName?: string;
  category: string;
  categoryKey: ProjectCategory;
  headline?: string;
  summary: string;
  status?: string;
  year?: string;
  requesterName?: string;
  localDraft?: boolean;
  facts: { label: string; value: string }[];
  cover: ShowcaseImage;
  overview: { title: string; text: string }[];
  gallery?: ShowcaseImage[];
  outcome?: string;
  contributors?: string[];
  technologies?: string[];
  links?: { label: string; href: string }[];
};

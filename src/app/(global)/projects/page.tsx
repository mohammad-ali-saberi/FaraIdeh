import type { Metadata } from 'next';
import BreadcrumbSchema from '@/components/BreadcrumbSchema';
import ItemListSchema from '@/components/ItemListSchema';
import ProjectsPageWrapper from '@/views/global/projects/ProjectsPage';
import { OG_DEFAULTS, SITE_URL } from '@/libs/siteConfig';
import { getListingProjects } from '@/views/global/projects/showcase/showcaseData';
import { categoryLabels, type ProjectCategory } from '@/features/projects/categories';
import { getPublicProjectBanners } from '@/features/projects/projectBannerData';

interface PageProps {
  searchParams: Promise<{ category?: string }>;
}

export const metadata: Metadata = {
  title: 'پروژه‌ها',
  description: 'نمونه‌کارهای فراایده در طراحی و توسعه نرم‌افزار، وب‌سایت و اپلیکیشن.',
  openGraph: {
    ...OG_DEFAULTS,
    title: 'پروژه‌های فراایده',
    description: 'مرور نمونه‌کارها و مشاهده جزئیات پروژه‌های فراایده.',
    url: '/projects',
    images: ['/images/og-image.png'],
  },
  alternates: { canonical: '/projects' },
};

export default async function ProjectsPage({ searchParams }: PageProps) {
  const { category } = await searchParams;
  const selectedCategory: ProjectCategory =
    category && Object.hasOwn(categoryLabels, category) ? (category as ProjectCategory) : 'all';
  const [projects, banners] = await Promise.all([getListingProjects(), getPublicProjectBanners()]);
  const live = projects.filter(
    (project) =>
      !project.localDraft && (selectedCategory === 'all' || project.category === selectedCategory),
  );
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'خانه', url: SITE_URL },
          { name: 'پروژه‌ها', url: `${SITE_URL}/projects` },
        ]}
      />
      <ItemListSchema
        path="/projects"
        items={live.map((project) => ({
          name: project.name,
          url: `${SITE_URL}/projects/${project.detailSlug ?? `project-${project.id}`}`,
        }))}
      />
      <ProjectsPageWrapper
        projects={projects}
        selectedCategory={selectedCategory}
        banners={banners}
      />
    </>
  );
}

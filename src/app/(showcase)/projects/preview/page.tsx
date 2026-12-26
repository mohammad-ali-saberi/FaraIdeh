import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectsPageWrapper from '@/views/global/projects/ProjectsPage';
import { reviewProjects } from '@/views/global/projects/showcase/reviewData';
import { reviewProjectCard } from '@/views/global/projects/showcase/showcaseData';
import { categoryLabels, type ProjectCategory } from '@/features/projects/categories';

export const metadata: Metadata = {
  title: 'پیش‌نمایش نمونه‌کارها',
  robots: { index: false, follow: false },
};
export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { category } = await searchParams;
  const selectedCategory: ProjectCategory =
    category && Object.hasOwn(categoryLabels, category) ? (category as ProjectCategory) : 'all';
  return (
    <ProjectsPageWrapper
      projects={reviewProjects.map((project, index) => reviewProjectCard(project, -index - 1))}
      selectedCategory={selectedCategory}
      preview
    />
  );
}

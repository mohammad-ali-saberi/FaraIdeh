import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ProjectShowcase from '@/views/global/projects/showcase/ProjectShowcase';
import { getShowcaseProject } from '@/views/global/projects/showcase/showcaseData';
import { categoryLabels } from '@/features/projects/categories';
import { projectSummary } from '@/features/projects/projectSummary';
import { getPublicSocialMedia } from '@/app/actions/getPublicSocialMedia';
import { SocialMediaProvider } from '@/context/SocialMediaContext';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string; preview?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const project = await getShowcaseProject(
    (await params).slug,
    (await searchParams).preview === '1',
  );
  if (!project) return { robots: { index: false, follow: false } };
  return {
    title: project.name,
    description: projectSummary(project.summaryMarkdown ?? project.summary),
    ...(project.localDraft
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `/projects/${project.slug}` } }),
  };
}

export default async function ProjectPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { category, preview } = await searchParams;
  const project = await getShowcaseProject(slug, preview === '1');
  if (!project) notFound();
  const listPath =
    process.env.NODE_ENV === 'development' && preview === '1' ? '/projects/preview' : '/projects';
  const backHref =
    category && category !== 'all' && Object.hasOwn(categoryLabels, category)
      ? `${listPath}?category=${category}`
      : listPath;
  if (!project.localDraft && project.slug !== slug) {
    redirect(`/projects/${project.slug}${backHref.includes('?') ? `?category=${category}` : ''}`);
  }

  const content = <ProjectShowcase project={project} backHref={backHref} />;

  if (project.localDraft) return content;
  return (
    <SocialMediaProvider socialMedia={await getPublicSocialMedia()}>{content}</SocialMediaProvider>
  );
}

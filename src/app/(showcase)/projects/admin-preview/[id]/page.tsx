import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAuthUser } from '@/libs/auth';
import { getProjectByIdAdmin } from '@/app/actions/getProjectByIdAdmin';
import { toShowcaseProject } from '@/views/global/projects/showcase/publicProjects';
import ProjectShowcase from '@/views/global/projects/showcase/ProjectShowcase';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'پیش‌نمایش پروژه',
  robots: { index: false, follow: false },
};

export default async function AdminProjectPreview({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user || user.role !== 'admin') notFound();
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  const project = await getProjectByIdAdmin(Number(id));
  if (!project) notFound();
  const showcase = toShowcaseProject(
    {
      ...project,
      detailSlug: project.slug,
      technologies: project.technologies.join(' | '),
      year: String(project.year),
      viewCount: String(project.viewCount),
      photo: project.photos[0] ?? '',
    },
    project.photos,
  );
  return (
    <>
      <div dir="rtl" className="bg-primary p-3 text-center font-iranYekan text-sm text-white">
        پیش‌نمایش خصوصی نسخه ذخیره‌شده · فقط مدیر
      </div>
      <ProjectShowcase
        project={{ ...showcase, localDraft: true }}
        backHref={`/admin/projects/edit/${project.id}`}
      />
    </>
  );
}

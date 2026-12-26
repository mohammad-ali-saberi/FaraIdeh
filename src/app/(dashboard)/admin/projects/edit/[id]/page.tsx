import { notFound } from 'next/navigation';

// Components
import EditProjectsPageWrapper from '@/views/dashboard/admin/projects/edit/EditProjectPage';

// Actions
import { getProjectByIdAdmin } from '@/app/actions/getProjectByIdAdmin';
import { updateProject } from '@/app/actions/updateProject';

interface EditProjectsPageProps {
  params: Promise<{
    id: string;
  }>;
}

const EditProjectsPage = async ({ params }: EditProjectsPageProps) => {
  const { id } = await params;
  const projectId = Number(id);

  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(projectId) || projectId > 2147483647) {
    notFound();
  }

  const project = await getProjectByIdAdmin(projectId);

  if (!project) {
    notFound();
  }

  return <EditProjectsPageWrapper project={project} updateProjectAction={updateProject} />;
};

export default EditProjectsPage;

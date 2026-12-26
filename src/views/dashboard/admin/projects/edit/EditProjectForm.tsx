'use client';

import ProjectForm from '../ProjectForm';
import type { AdminProject, UpdateProjectInput, UpdateProjectResponse } from '@/types/ProjectsType';

export default function EditProjectForm({
  project,
  updateProjectAction,
}: {
  project: AdminProject;
  updateProjectAction: (data: UpdateProjectInput) => Promise<UpdateProjectResponse>;
}) {
  return (
    <ProjectForm
      key={project.id}
      project={project}
      onSave={(data) => updateProjectAction({ ...data, id: project.id })}
    />
  );
}

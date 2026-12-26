'use client';

import ProjectForm from '../ProjectForm';
import type { CreateProjectInput, CreateProjectResponse } from '@/types/ProjectsType';

export default function AddProjectForm({
  createProjectAction,
}: {
  createProjectAction: (data: CreateProjectInput) => Promise<CreateProjectResponse>;
}) {
  return <ProjectForm onSave={createProjectAction} />;
}

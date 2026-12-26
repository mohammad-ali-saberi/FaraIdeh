export type ProjectFact = { label: string; value: string };
export type ProjectSection = { title: string; text: string };
export type ProjectPhotoMeta = { src: string; title: string; alt: string; caption: string };

export type ProjectDetails = {
  latinName: string | null;
  headline: string | null;
  status: string | null;
  githubLink: string | null;
  figmaLink: string | null;
  facts: ProjectFact[];
  overview: ProjectSection[];
  outcome: string | null;
  contributors: string[];
  galleryMeta: ProjectPhotoMeta[];
};

export type ProjectsType = {
  id: number;
  name: string;
  description: string;
  requesterName?: string | null;
  technologies: string; // the display label (joined by " | ")
  year: string;
  viewCount: string;
  projectLink?: string | null;
  detailSlug?: string;
  localDraft?: boolean;
  photo: string;
  category: string;
};

export type PublicProjectDetail = ProjectsType & ProjectDetails & { photos: string[] };

export type AdminProject = ProjectDetails & {
  schemaPending?: boolean;
  id: number;
  slug: string;
  name: string;
  description: string;
  requesterName: string | null;
  technologies: string[];
  year: number;
  viewCount: number;
  projectLink: string | null;
  photos: string[];
  category: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export interface CreateProjectInput extends ProjectDetails {
  name: string;
  slug: string;
  description: string;
  year: number;
  category: string;
  projectLink: string | null;
  requesterName: string | null;
  technologies: string[];
  photos: string[];
  isActive: boolean;
}

export interface CreateProjectResponse {
  success: boolean;
  message: string;
  projectId?: number;
}

export interface UpdateProjectInput extends CreateProjectInput {
  id: number;
}

export interface UpdateProjectResponse {
  success: boolean;
  message: string;
}

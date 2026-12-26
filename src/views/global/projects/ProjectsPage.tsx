import Footer from '@/components/Footer';
import PlaceAnOrder from '@/components/PlaceAnOrder';
import HeroSection from './HeroSection';
import Projects from './Projects';
import ProjectBannerSlider from './ProjectBannerSlider';
import type { ProjectCategory } from '@/features/projects/categories';
import type { ProjectsType } from '@/types/ProjectsType';
import { getProjectBanners, type ProjectBanner } from '@/features/projects/projectBanners';

interface ProjectsPageWrapperProps {
  projects: ProjectsType[];
  selectedCategory: ProjectCategory;
  preview?: boolean;
  banners?: ProjectBanner[] | null;
}

export default function ProjectsPageWrapper({
  projects,
  selectedCategory,
  preview = false,
  banners,
}: ProjectsPageWrapperProps) {
  const filtered =
    selectedCategory === 'all'
      ? projects
      : projects.filter((project) => project.category === selectedCategory);
  return (
    <>
      <HeroSection />
      <ProjectBannerSlider banners={banners ?? getProjectBanners(projects)} />
      <Projects projects={filtered} selectedCategory={selectedCategory} preview={preview} />
      <PlaceAnOrder />
      <Footer />
    </>
  );
}

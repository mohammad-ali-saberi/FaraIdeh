import Link from 'next/link';
import Container from '@/components/Container';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';
import GitHubIcon from '@/components/icons/GitHubIcon';
import TickCircleIcon from '@/components/icons/blogs/TickCircleIcon';
import ProjectsCircleDecoration from '@/components/icons/SVG/ProjectsCircleDecoration';
import ThreeWingsSVG from '@/components/icons/SVG/ThreeWingsSVG';
import PlaceAnOrder from '@/components/PlaceAnOrder';
import { classifyProjectLink, type ProjectLink } from '@/features/projects/projectLinks';
import ProjectGallery from './ProjectGallery';
import ProjectCaseStudy from './ProjectCaseStudy';
import ShowcaseMarkdown from './ShowcaseMarkdown';
import type { ProjectShowcaseData } from './types';
import styles from './showcase.module.css';

const linkLabels: Record<ProjectLink['kind'], string> = {
  website: 'مشاهده پروژه',
  github: 'GitHub',
  figma: 'Figma',
};

function LinkIcon({ kind }: { kind: ProjectLink['kind'] }) {
  if (kind === 'github')
    return (
      <span aria-hidden="true">
        <GitHubIcon size={19} />
      </span>
    );
  if (kind === 'figma') {
    return (
      <svg
        aria-hidden="true"
        className={styles.linkIcon}
        width="18"
        height="22"
        viewBox="0 0 38 57"
      >
        <path fill="#F24E1E" d="M9.5 19a9.5 9.5 0 0 1 0-19H19v19z" />
        <path fill="#FF7262" d="M19 0h9.5a9.5 9.5 0 0 1 0 19H19z" />
        <path fill="#A259FF" d="M9.5 38a9.5 9.5 0 0 1 0-19H19v19z" />
        <circle fill="#1ABCFE" cx="28.5" cy="28.5" r="9.5" />
        <path fill="#0ACF83" d="M9.5 57a9.5 9.5 0 0 1 0-19H19v9.5A9.5 9.5 0 0 1 9.5 57z" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className={styles.linkIcon}
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9.5" />
      <ellipse cx="12" cy="12" rx="4" ry="9.5" />
      <path d="M2.5 12h19M4.4 6.4a18 18 0 0 0 15.2 0M4.4 17.6a18 18 0 0 1 15.2 0" />
    </svg>
  );
}

export default function ProjectShowcase({
  project,
  backHref = '/projects',
}: {
  project: ProjectShowcaseData;
  backHref?: string;
}) {
  const images = [project.cover, ...(project.gallery ?? [])];
  const links = (project.links ?? []).flatMap((link) => {
    const validated = classifyProjectLink(link.href);
    return validated?.kind === link.kind ? [validated] : [];
  });

  return (
    <>
      <div className="relative w-full bg-white pt-4 sm:pt-6 md:pt-8">
        <Container>
          <Header colorIcon="black" />
        </Container>
        <main className={`font-iranYekan ${styles.page}`} dir="rtl">
          <Container>
            <Link href={backHref} className={styles.back}>
              <ArrowRightIcon size={17} /> بازگشت به نمونه‌کارها
            </Link>
            <section className={styles.hero} aria-labelledby="project-title">
              <div className={styles.intro}>
                <p className={styles.category}>{project.category}</p>
                <h1 id="project-title">
                  {project.name}
                  {project.latinName && (
                    <span lang="en" dir="ltr">
                      {project.latinName}
                    </span>
                  )}
                </h1>
                {project.headline && <p className={styles.headline}>{project.headline}</p>}
                {project.summary && (
                  <ShowcaseMarkdown
                    className={styles.lead}
                    source={project.summaryMarkdown ?? project.summary}
                    excerpt={Boolean(project.summaryMarkdown)}
                  />
                )}
                {(project.status || project.year || project.requesterName) && (
                  <ul className={styles.highlights}>
                    {[
                      project.status,
                      project.year && `سال اجرا: ${project.year}`,
                      project.requesterName && `درخواست‌کننده: ${project.requesterName}`,
                    ]
                      .filter(Boolean)
                      .map((text, index) => (
                        <li key={index}>
                          <span aria-hidden="true">
                            <TickCircleIcon size="18" className="shrink-0 text-orange" />
                          </span>
                          {text}
                        </li>
                      ))}
                  </ul>
                )}
                {links.length > 0 && (
                  <div className={styles.links} aria-label="پیوندهای پروژه">
                    {links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={
                          link.kind === 'website' ? styles.primaryLink : styles.externalLink
                        }
                        aria-label={`${linkLabels[link.kind]} (زبانه جدید)`}
                      >
                        <LinkIcon kind={link.kind} />
                        <span>{linkLabels[link.kind]}</span>
                        <svg
                          aria-hidden="true"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M7 17 17 7M7 7h10v10" />
                        </svg>
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.heroDecoration} aria-hidden="true">
                <ProjectsCircleDecoration />
                <ThreeWingsSVG />
              </div>
              <ProjectGallery key={project.slug} images={images} />
            </section>
          </Container>
          <ProjectCaseStudy project={project} />
          <PlaceAnOrder />
        </main>
      </div>
      <Footer />
    </>
  );
}

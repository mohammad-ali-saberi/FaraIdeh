import Container from '@/components/Container';
import ProjectsShortcutIcon from '@/components/icons/contact/ProjectsShortcutIcon';
import ShowcaseMarkdown from './ShowcaseMarkdown';
import type { ProjectShowcaseData } from './types';
import styles from './showcase.module.css';

function ProfileIcon({ kind }: { kind: 'facts' | 'technology' | 'people' }) {
  return (
    <span className={styles.profileIcon} aria-hidden="true">
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind === 'facts' ? (
          <>
            <rect x="4" y="3" width="16" height="18" rx="3" />
            <path d="M8 7h8M8 12h8M8 17h5" />
          </>
        ) : kind === 'technology' ? (
          <>
            <path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16" />
          </>
        ) : (
          <>
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2" />
          </>
        )}
      </svg>
    </span>
  );
}

export default function ProjectCaseStudy({ project }: { project: ProjectShowcaseData }) {
  const narrative = [
    ...project.overview,
    ...(project.outcome ? [{ title: 'خروجی پروژه', text: project.outcome }] : []),
  ];
  const hasTechnologies = Boolean(project.technologies?.length);
  const hasContributors = Boolean(project.contributors?.length);
  const facts = project.facts.filter(({ label, value }) => label !== 'دسته‌بندی' && value.trim());
  const hasProfile = facts.length > 0 || hasTechnologies || hasContributors;
  if (!narrative.length && !hasProfile) return null;

  return (
    <section className={styles.details} aria-labelledby="project-details-title">
      <Container>
        <div className={styles.detailsHeading}>
          <span className={styles.detailsIcon} aria-hidden="true">
            <ProjectsShortcutIcon size="23" />
          </span>
          <h2 id="project-details-title">جزئیات پروژه</h2>
          <span aria-hidden="true" />
        </div>
        <div className={styles.detailsGrid}>
          {narrative.length > 0 && (
            <div className={`${styles.narrative} ${!hasProfile ? styles.narrativeWide : ''}`}>
              {narrative.map((item, index) => (
                <section key={`${item.title}-${index}`} className={styles.story}>
                  <h3>{item.title}</h3>
                  <ShowcaseMarkdown className={styles.storyText} source={item.text} />
                </section>
              ))}
            </div>
          )}
          {hasProfile && (
            <div className={`${styles.profile} ${!narrative.length ? styles.profileWide : ''}`}>
              {facts.length > 0 && (
                <section>
                  <h3>
                    <ProfileIcon kind="facts" /> شناسنامه پروژه
                  </h3>
                  <dl className={styles.facts}>
                    {facts.map(({ label, value }, index) => (
                      <div key={`${label}-${index}`}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {hasTechnologies && (
                <section>
                  <h3>
                    <ProfileIcon kind="technology" /> فناوری‌های استفاده‌شده
                  </h3>
                  <ul className={styles.tags}>
                    {project.technologies?.map((tech) => (
                      <li key={tech} dir="auto">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {hasContributors && (
                <section>
                  <h3>
                    <ProfileIcon kind="people" /> اعضای تیم
                  </h3>
                  <ul className={styles.people}>
                    {project.contributors?.map((person) => (
                      <li key={person}>{person}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

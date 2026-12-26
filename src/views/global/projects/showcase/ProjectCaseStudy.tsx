import Link from 'next/link';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';
import ProjectGallery from './ProjectGallery';
import ShowcaseMedia from './ShowcaseMedia';
import type { ProjectShowcaseData } from './types';
import styles from './showcase.module.css';

export default function ProjectCaseStudy({
  project,
  backHref = '/projects',
}: {
  project: ProjectShowcaseData;
  backHref?: string;
}) {
  const {
    name,
    latinName,
    category,
    headline,
    summary,
    status,
    cover,
    facts,
    overview,
    gallery,
    outcome,
    contributors,
    technologies,
    links,
  } = project;
  const hasGallery = Boolean(gallery?.length);
  return (
    <main className={`font-iranYekan ${styles.page}`} dir="rtl">
      <Link href={backHref} className={styles.back}>
        <ArrowRightIcon size={17} /> بازگشت به نمونه‌کارها
      </Link>
      <article>
        <div className={styles.hero}>
          <div>
            <p className={styles.label}>{category}</p>
            <h1>
              {name}
              {latinName && (
                <span lang="en" dir="ltr">
                  {latinName}
                </span>
              )}
            </h1>
            {headline && <h2>{headline}</h2>}
            {summary && <p className={styles.lead}>{summary}</p>}
            {hasGallery && (
              <a className={styles.button} href="#design">
                مرور طراحی <ArrowRightIcon className="rotate-90" size={19} />
              </a>
            )}
          </div>
          <figure>
            <ShowcaseMedia image={cover} priority />
            {cover.caption && <figcaption>{cover.caption}</figcaption>}
          </figure>
        </div>
        {(status || facts.length > 0) && (
          <dl className={styles.facts}>
            {status && (
              <div>
                <dt>وضعیت پروژه</dt>
                <dd>
                  <span className={styles.status}>{status}</span>
                </dd>
              </div>
            )}
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {overview.length > 0 && (
          <section className={styles.overview}>
            <h2>درباره پروژه</h2>
            <div>
              {overview.map(({ title, text }) => (
                <section key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </section>
              ))}
            </div>
          </section>
        )}
        {gallery?.length ? <ProjectGallery key={project.slug} images={gallery} /> : null}
        {outcome || contributors?.length || technologies?.length || links?.length ? (
          <section className={styles.outcome}>
            <div>
              <p className={styles.label}>شناسنامه پروژه</p>
              <h2>{outcome ? 'خروجی پروژه' : 'اطلاعات تکمیلی'}</h2>
            </div>
            <div>
              {outcome && <p>{outcome}</p>}
              {contributors?.length ? (
                <>
                  <h3>اعضای تیم</h3>
                  <ul className={styles.people}>
                    {contributors.map((person) => (
                      <li key={person}>{person}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {technologies?.length ? (
                <>
                  <h3>فناوری‌ها</h3>
                  <ul className={styles.tags}>
                    {technologies.map((tech) => (
                      <li dir="ltr" key={tech}>
                        {tech}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {links?.length ? (
                <>
                  <h3>لینک‌های مرتبط</h3>
                  <div className={styles.links}>
                    {links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                        {link.label}
                        <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </section>
        ) : null}
      </article>
      <aside className={styles.contact}>
        <div>
          <h2>پروژه‌ای مشابه در ذهن دارید؟</h2>
          <p>درباره نیازتان با تیم فراایده صحبت کنید.</p>
        </div>
        <Link href="/order-form" className={styles.button}>
          گفت‌وگو با فراایده <ArrowRightIcon className="rotate-180" size={18} />
        </Link>
      </aside>
    </main>
  );
}

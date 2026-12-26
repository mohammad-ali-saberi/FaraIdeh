'use client';

// React Imports
import { useEffect, useState } from 'react';

// Next Imports
import Image from 'next/image';
import Link from 'next/link';

// Types
import { ProjectsType } from '@/types/ProjectsType';

// Components
import ContentCard, { contentCardStyles } from '@/components/ui/ContentCard';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';

// Actions
import { trackProjectView } from '@/app/actions/trackProjectView';

// Utils
import { projectSlug } from './showcase/publicProjects';
import { projectWebsite } from '@/features/projects/projectLinks';
import type { ProjectCategory } from '@/features/projects/categories';

const ProjectCard = ({
  id,
  name,
  description,
  photo,
  projectLink,
  detailSlug,
  localDraft,
  requesterName,
  technologies,
  year,
  returnCategory = 'all',
  preview = false,
}: ProjectsType & { returnCategory?: ProjectCategory; preview?: boolean }) => {
  const website = projectWebsite(projectLink);
  const params = new URLSearchParams();
  if (returnCategory !== 'all') params.set('category', returnCategory);
  if (preview) params.set('preview', '1');
  const href =
    website ?? `/projects/${detailSlug ?? projectSlug(id)}${params.size ? `?${params}` : ''}`;
  const [hasViewed, setHasViewed] = useState(false);

  const technologyList = technologies
    ? technologies
        .split('|')
        .map((technology) => technology.trim())
        .filter(Boolean)
    : [];

  useEffect(() => {
    const viewedProjects = JSON.parse(localStorage.getItem('viewedProjects') || '[]') as number[];
    setHasViewed(viewedProjects.includes(id));
  }, [id]);

  const handleProjectClick = async () => {
    if (process.env.NODE_ENV === 'development' || localDraft || hasViewed) return;

    try {
      const success = await trackProjectView(id);

      if (success) {
        const viewedProjects = JSON.parse(
          localStorage.getItem('viewedProjects') || '[]',
        ) as number[];

        if (!viewedProjects.includes(id)) {
          viewedProjects.push(id);
          localStorage.setItem('viewedProjects', JSON.stringify(viewedProjects));
          setHasViewed(true);
        }
      }
    } catch (error) {
      console.error('Failed to increment view count:', error);
    }
  };

  return (
    <ContentCard>
      <Link
        href={href}
        target={website ? '_blank' : undefined}
        rel={website ? 'noopener noreferrer' : undefined}
        onClick={handleProjectClick}
        className={`block ${contentCardStyles.linkFocus}`}
      >
        {/* Cover */}
        <div className={contentCardStyles.cover}>
          <Image
            src={photo}
            alt={name}
            fill
            className={contentCardStyles.image}
            sizes="(max-width: 1024px) 100vw, 33vw"
          />

          {/* Hairline that follows the rounded corners */}
          <div className={contentCardStyles.hairline} />

          {/* Year */}
          {year && (
            <div className="absolute top-3 right-3 flex items-center rounded-2xl border border-white/30 bg-white/15 px-3.5 py-1.5 backdrop-blur-md">
              <span className="font-yekanBakhFaNum text-sm font-bold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
                {year}
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="rtl px-2 pt-5 pb-7">
          <h3 className={`${contentCardStyles.heading} line-clamp-1`}>{name}</h3>

          {description && <p className={contentCardStyles.summary}>{description}</p>}

          {technologyList.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {technologyList.slice(0, 3).map((technology) => (
                <span
                  key={technology}
                  className="font-iranYekan rounded-full border border-tag-border bg-tag-surface px-3 py-1 text-[11px] font-semibold text-meta-ink"
                >
                  {technology}
                </span>
              ))}

              {technologyList.length > 3 && (
                <span className="font-yekanBakhFaNum rounded-full border border-tag-border bg-white px-2.5 py-1 text-[11px] font-bold text-meta-muted">
                  +{technologyList.length - 3}
                </span>
              )}
            </div>
          )}

          {requesterName && (
            <p className="font-iranYekan mt-5 line-clamp-1 border-t border-dashed border-divider pt-4 text-xs text-meta-muted">
              درخواست‌کننده: <span className="font-semibold text-meta-ink">{requesterName}</span>
            </p>
          )}
        </div>

        {/* Arrow */}
        <div className={`${contentCardStyles.arrow} left-7`}>
          <ArrowRightIcon className={contentCardStyles.arrowIcon} size={22} />
        </div>
      </Link>
    </ContentCard>
  );
};

export default ProjectCard;

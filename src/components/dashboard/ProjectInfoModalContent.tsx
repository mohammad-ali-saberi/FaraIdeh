'use client';

// Next Imports
import Image from 'next/image';
import ShowcaseMarkdown from '@/views/global/projects/showcase/ShowcaseMarkdown';
import { publicProjectLinks } from '@/features/projects/projectDetails';

// Utils
import { formatDate } from '@/utils/formatDate';

// Types
import { AdminProject } from '@/types/ProjectsType';

interface ProjectInfoModalContentProps {
  project: AdminProject;
}

const ProjectInfoModalContent = ({ project }: ProjectInfoModalContentProps) => {
  const photos = Array.isArray(project.photos) ? project.photos : [];
  const technologies = Array.isArray(project.technologies) ? project.technologies : [];

  return (
    <div className="rtl space-y-5">
      {/* Photos Gallery */}
      {photos.length > 0 && (
        <div>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-3">تصاویر پروژه</h3>
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo, index) => (
              <div key={index} className="relative w-full h-48 rounded-lg overflow-hidden">
                <Image
                  src={photo}
                  alt={`${project.name} - تصویر ${index + 1}`}
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Name */}
      <div>
        <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">نام پروژه</h3>
        <p className="font-iranYekan text-lg text-gray-800">
          {project.name} {project.latinName && <span dir="ltr">({project.latinName})</span>}
        </p>
        <p dir="ltr" className="mt-2 break-all text-sm text-primary">
          /projects/{project.slug}
        </p>
        {project.headline && (
          <p className="mt-2 font-iranYekan text-gray-700">{project.headline}</p>
        )}
        {project.status && (
          <p className="mt-2 font-iranYekan text-sm text-gray-500">وضعیت پروژه: {project.status}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">توضیحات</h3>
        <ShowcaseMarkdown source={project.description} />
      </div>

      {/* Category & Year & Views */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="font-iranYekan text-xs text-gray-500 mb-1">دسته‌بندی</p>
          <p className="font-iranYekan font-semibold text-gray-800">{project.category}</p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="font-iranYekan text-xs text-gray-500 mb-1">سال</p>
          <p className="font-yekanBakhFaNum font-semibold text-gray-800">
            {project.year || 'ثبت نشده'}
          </p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="font-iranYekan text-xs text-gray-500 mb-1">بازدید</p>
          <p className="font-yekanBakhFaNum font-semibold text-gray-800">{project.viewCount}</p>
        </div>
      </div>

      {/* Requester Name */}
      {project.requesterName && (
        <div>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">نام متقاضی</h3>
          <p className="font-iranYekan text-gray-700">{project.requesterName}</p>
        </div>
      )}

      {publicProjectLinks(project).map((link) => (
        <div key={link.kind}>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">
            {link.kind === 'website'
              ? 'وب‌سایت پروژه'
              : link.kind === 'github'
                ? 'GitHub'
                : 'Figma'}
          </h3>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline break-all"
            dir="ltr"
          >
            {link.href}
          </a>
        </div>
      ))}
      {project.facts.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2">
          {project.facts.map((fact, i) => (
            <div key={i} className="rounded-lg bg-gray-50 p-3">
              <dt className="text-xs text-gray-500">{fact.label}</dt>
              <dd className="mt-1 text-sm text-meta-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {project.overview.map((row, i) => (
        <section key={i}>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">{row.title}</h3>
          <ShowcaseMarkdown source={row.text} />
        </section>
      ))}
      {project.outcome && (
        <section>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">خروجی پروژه</h3>
          <ShowcaseMarkdown source={project.outcome} />
        </section>
      )}
      {project.contributors.length > 0 && (
        <section>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-2">همکاران</h3>
          <p className="text-sm text-meta-ink">{project.contributors.join('، ')}</p>
        </section>
      )}
      {/* Technologies */}
      {technologies.length > 0 && (
        <div>
          <h3 className="font-iranYekan font-semibold text-gray-500 mb-3">تکنولوژی‌ها</h3>
          <div className="flex flex-wrap gap-2">
            {technologies.map((tech, index) => (
              <span
                key={index}
                className="bg-orange/10 text-orange px-3 py-1 rounded-full font-iranYekan text-sm"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Status */}
      <div className="bg-gray-50 p-3 rounded-lg">
        <p className="font-iranYekan text-xs text-gray-500 mb-1">وضعیت</p>
        <p
          className={`font-iranYekan font-semibold ${
            project.isActive ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {project.isActive ? 'فعال' : 'غیرفعال'}
        </p>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="font-iranYekan text-xs text-gray-500 mb-1">تاریخ ایجاد</p>
          <p className="font-yekanBakhFaNum text-sm text-gray-800">
            {formatDate(new Date(project.createdAt))}
          </p>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <p className="font-iranYekan text-xs text-gray-500 mb-1">آخرین ویرایش</p>
          <p className="font-yekanBakhFaNum text-sm text-gray-800">
            {formatDate(new Date(project.updatedAt))}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProjectInfoModalContent;

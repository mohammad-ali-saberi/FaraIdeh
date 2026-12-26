import { z } from 'zod';
import { categoryLabels } from './categories';
import { classifyProjectLink, type ProjectLink } from './projectLinks';
import type { ProjectDetails } from '@/types/ProjectsType';

export const legacyProjectSlug = (id: number) => `project-${id}`;
export const isProjectSlug = (slug: string) =>
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80;
export function isAllowedProjectSlug(slug: string, id?: number) {
  return (
    isProjectSlug(slug) &&
    !['preview', 'admin-preview'].includes(slug) &&
    (!/^project-\d+$/.test(slug) || slug === legacyProjectSlug(id ?? -1))
  );
}

export function projectPhotoUrl(value: string) {
  const raw = value.trim();
  if (/^\/(?!\/)[\w/.-]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(raw) && !raw.includes('..'))
    return raw;
  try {
    const url = new URL(raw);
    if (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.username &&
      !url.password &&
      !url.port
    )
      return url.href;
  } catch {
    /* invalid URL */
  }
  return undefined;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null);
const text = (max: number) => z.string().trim().min(1, 'این فیلد الزامی است').max(max);
const factSchema = z.object({ label: text(100), value: text(300) });
const sectionSchema = z.object({ title: text(120), text: text(20000) });
const photoMetaSchema = z.object({
  src: text(2048),
  title: z.string().trim().max(150),
  alt: z.string().trim().max(250),
  caption: z.string().trim().max(500),
});
const linkSchema = (kind: ProjectLink['kind'], label: string) =>
  optionalText(2048)
    .superRefine((value, ctx) => {
      if (value && classifyProjectLink(value)?.kind !== kind)
        ctx.addIssue({ code: 'custom', message: `لینک ${label} معتبر نیست.` });
    })
    .transform((value) => classifyProjectLink(value)?.href ?? null);

export const projectInputSchema = z
  .object({
    name: text(150),
    slug: text(80),
    description: text(20000),
    // Zero means the project year is undisclosed; never invent an implementation date.
    year: z.number().int().min(0).max(9999),
    category: z
      .string()
      .refine(
        (value) => value !== 'all' && Object.hasOwn(categoryLabels, value),
        'دسته‌بندی نامعتبر است.',
      ),
    projectLink: linkSchema('website', 'وب‌سایت'),
    githubLink: linkSchema('github', 'GitHub'),
    figmaLink: linkSchema('figma', 'Figma'),
    requesterName: optionalText(150),
    latinName: optionalText(150),
    headline: optionalText(250),
    status: optionalText(100),
    technologies: z
      .array(text(100))
      .min(1, 'حداقل یک فناوری وارد کنید.')
      .max(40)
      .transform((values) => [...new Set(values)]),
    photos: z
      .array(text(2048))
      .min(1, 'حداقل یک تصویر وارد کنید.')
      .max(30)
      .superRefine((values, ctx) => {
        const normalized = values.map(projectPhotoUrl);
        if (normalized.some((value) => !value))
          ctx.addIssue({
            code: 'custom',
            message: 'تصاویر باید مسیر محلی معتبر یا لینک HTTPS کلادینری باشند.',
          });
        if (new Set(normalized).size !== normalized.length)
          ctx.addIssue({ code: 'custom', message: 'تصاویر تکراری را حذف کنید.' });
      })
      .transform((values) => values.map((value) => projectPhotoUrl(value)!)),
    facts: z.array(factSchema).max(20),
    overview: z.array(sectionSchema).max(20),
    outcome: optionalText(20000),
    contributors: z
      .array(text(150))
      .max(40)
      .transform((values) => [...new Set(values)]),
    galleryMeta: z.array(photoMetaSchema).max(30),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const urls = data.galleryMeta.map((meta) => projectPhotoUrl(meta.src));
    if (
      urls.some((url) => !url || !data.photos.includes(url)) ||
      new Set(urls).size !== urls.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['galleryMeta'],
        message: 'اطلاعات تصاویر باید متعلق به تصاویر همین پروژه باشند.',
      });
  })
  .transform((data) => ({
    ...data,
    galleryMeta: data.galleryMeta.map((meta) => ({ ...meta, src: projectPhotoUrl(meta.src)! })),
  }));

export function validateProjectInput(input: unknown, id?: number) {
  const result = projectInputSchema.safeParse(input);
  if (!result.success)
    return {
      success: false as const,
      message: result.error.issues[0]?.message || 'اطلاعات پروژه نامعتبر است.',
    };
  if (!isAllowedProjectSlug(result.data.slug, id))
    return {
      success: false as const,
      message: 'نامک فقط حروف کوچک انگلیسی، اعداد و خط تیره باشد؛ نامک‌های رزروشده مجاز نیستند.',
    };
  return { success: true as const, data: result.data };
}

export function readStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    : [];
}
function readArray<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const result = schema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}

export const projectDetailsSelect = {
  latinName: true,
  headline: true,
  status: true,
  githubLink: true,
  figmaLink: true,
  facts: true,
  overview: true,
  outcome: true,
  contributors: true,
  galleryMeta: true,
} as const;

type DetailRecord = { [K in keyof ProjectDetails]?: unknown };
export function readProjectDetails(row: DetailRecord): ProjectDetails {
  const str = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
  return {
    latinName: str(row.latinName),
    headline: str(row.headline),
    status: str(row.status),
    githubLink: str(row.githubLink),
    figmaLink: str(row.figmaLink),
    outcome: str(row.outcome),
    facts: readArray(row.facts, factSchema),
    overview: readArray(row.overview, sectionSchema),
    contributors: readStringArray(row.contributors),
    galleryMeta: readArray(row.galleryMeta, photoMetaSchema),
  };
}

// Maintain legacy projectLink values without mislabelling an existing GitHub/Figma URL.
export function publicProjectLinks(project: {
  projectLink?: string | null;
  githubLink?: string | null;
  figmaLink?: string | null;
}): ProjectLink[] {
  const links = [
    classifyProjectLink(project.projectLink),
    classifyProjectLink(project.githubLink),
    classifyProjectLink(project.figmaLink),
  ];
  const result = new Map<ProjectLink['kind'], ProjectLink>();
  if (links[0]) result.set(links[0].kind, links[0]);
  if (links[1]?.kind === 'github') result.set('github', links[1]);
  if (links[2]?.kind === 'figma') result.set('figma', links[2]);
  return (['website', 'github', 'figma'] as const).flatMap((kind) =>
    result.has(kind) ? [result.get(kind)!] : [],
  );
}

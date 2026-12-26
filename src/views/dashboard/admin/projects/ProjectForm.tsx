'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { categoryLabels } from '@/features/projects/categories';
import { validateProjectInput } from '@/features/projects/projectDetails';
import type { AdminProject, CreateProjectInput, ProjectPhotoMeta } from '@/types/ProjectsType';
import ShowcaseMarkdown from '@/views/global/projects/showcase/ShowcaseMarkdown';

const control =
  'w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-meta-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10';
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-primary transition hover:border-primary disabled:opacity-40';
const emptyPhoto = (): ProjectPhotoMeta => ({ src: '', title: '', alt: '', caption: '' });
const optional = (value: string) => value.trim() || null;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
      <legend className="px-2 text-base font-bold text-primary">
        <span className="me-2 inline-block h-2 w-2 rounded-full bg-orange" aria-hidden="true" />
        {title}
      </legend>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="block text-sm font-semibold text-meta-ink">{label}</span>
      {children}
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  ltr,
  type = 'text',
  maxLength,
  pattern,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  ltr?: boolean;
  type?: string;
  maxLength?: number;
  pattern?: string;
}) {
  return (
    <Field label={label}>
      <input
        className={control}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        dir={ltr ? 'ltr' : 'auto'}
        type={type}
        maxLength={maxLength}
        pattern={pattern}
      />
    </Field>
  );
}

function MarkdownField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-meta-ink">{label}</span>
        <div className="flex gap-1 rounded-lg bg-gray-50 p-1">
          <button
            type="button"
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
            className={`rounded-md px-3 py-1.5 text-xs ${!preview ? 'bg-white text-primary shadow-sm' : 'text-meta-muted'}`}
          >
            ویرایش
          </button>
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => setPreview(true)}
            className={`rounded-md px-3 py-1.5 text-xs ${preview ? 'bg-white text-primary shadow-sm' : 'text-meta-muted'}`}
          >
            پیش‌نمایش
          </button>
        </div>
      </div>
      {preview ? (
        <div className="min-h-32 rounded-lg border border-gray-200 p-4 text-sm">
          {value.trim() ? (
            <ShowcaseMarkdown source={value} />
          ) : (
            <p className="text-meta-muted">هنوز متنی وارد نشده است.</p>
          )}
        </div>
      ) : (
        <textarea
          aria-label={label}
          className={`${control} min-h-32 resize-y leading-7`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          maxLength={20000}
          rows={5}
          placeholder="متن را با Markdown بنویسید..."
        />
      )}
      <p className="text-xs leading-6 text-meta-muted">
        قالب Markdown: **متن پررنگ**، عنوان با ##، فهرست با - و لینک با [عنوان](https://example.com)
      </p>
    </div>
  );
}

function init(project?: AdminProject) {
  return {
    name: project?.name ?? '',
    slug: project?.slug ?? '',
    latinName: project?.latinName ?? '',
    headline: project?.headline ?? '',
    status: project?.status ?? '',
    category: project?.category ?? '',
    year: project ? (project.year ? String(project.year) : '') : String(new Date().getFullYear()),
    requesterName: project?.requesterName ?? '',
    description: project?.description ?? '',
    outcome: project?.outcome ?? '',
    projectLink: project?.projectLink ?? '',
    githubLink: project?.githubLink ?? '',
    figmaLink: project?.figmaLink ?? '',
    technologies: project?.technologies.length ? project.technologies : [''],
    contributors: project?.contributors ?? [],
    facts: project?.facts ?? [],
    overview: project?.overview ?? [],
    gallery: project?.photos.length
      ? project.photos.map((src) => ({
          ...emptyPhoto(),
          ...project.galleryMeta.find((meta) => meta.src === src),
          src,
        }))
      : [emptyPhoto()],
    isActive: project?.isActive ?? false,
  };
}
type FormState = ReturnType<typeof init>;
function replaceAt<T>(items: T[], index: number, value: T) {
  return items.map((item, i) => (i === index ? value : item));
}
function removeAt<T>(items: T[], index: number) {
  return items.filter((_, i) => i !== index);
}
function move<T>(items: T[], index: number, direction: number) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function StringList({
  label,
  values,
  onChange,
  limit,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  limit: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-meta-ink">{label}</p>
        <button
          type="button"
          className={secondary}
          disabled={values.length >= limit}
          onClick={() => onChange([...values, ''])}
        >
          + افزودن
        </button>
      </div>
      {values.map((value, i) => (
        <div className="flex items-center gap-2" key={i}>
          <input
            aria-label={`${label} ${i + 1}`}
            className={control}
            value={value}
            onChange={(e) => onChange(replaceAt(values, i, e.target.value))}
            dir="auto"
            maxLength={label === 'تکنولوژی‌ها' ? 100 : 150}
          />
          <button
            type="button"
            className={secondary}
            aria-label={`حذف ${label} ${i + 1}`}
            onClick={() => onChange(removeAt(values, i))}
          >
            حذف
          </button>
        </div>
      ))}
    </div>
  );
}

export default function ProjectForm({
  project,
  onSave,
}: {
  project?: AdminProject;
  onSave: (data: CreateProjectInput) => Promise<{ success: boolean; message: string }>;
}) {
  const router = useRouter();
  const [form, setForm] = useState(() => init(project));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function text(
    label: string,
    key:
      | 'name'
      | 'slug'
      | 'latinName'
      | 'headline'
      | 'status'
      | 'year'
      | 'requesterName'
      | 'projectLink'
      | 'githubLink'
      | 'figmaLink',
    options?: {
      placeholder?: string;
      required?: boolean;
      ltr?: boolean;
      maxLength?: number;
      pattern?: string;
      type?: string;
    },
  ) {
    return (
      <TextField
        label={label}
        value={form[key]}
        onChange={(value) => set(key, value)}
        {...options}
      />
    );
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || project?.schemaPending) return;
    setError('');
    const gallery = form.gallery.filter((row) => Object.values(row).some((value) => value.trim()));
    const result = validateProjectInput(
      {
        name: form.name,
        slug: form.slug,
        latinName: optional(form.latinName),
        headline: optional(form.headline),
        status: optional(form.status),
        category: form.category,
        year: Number(form.year),
        requesterName: optional(form.requesterName),
        description: form.description,
        outcome: optional(form.outcome),
        projectLink: optional(form.projectLink),
        githubLink: optional(form.githubLink),
        figmaLink: optional(form.figmaLink),
        technologies: form.technologies.filter((value) => value.trim()),
        contributors: form.contributors.filter((value) => value.trim()),
        facts: form.facts.filter((row) => row.label.trim() || row.value.trim()),
        overview: form.overview.filter((row) => row.title.trim() || row.text.trim()),
        photos: gallery.map((row) => row.src),
        galleryMeta: gallery,
        isActive: form.isActive,
      },
      project?.id,
    );
    if (!result.success) {
      setError(result.message);
      return;
    }
    setSaving(true);
    try {
      const response = await onSave(result.data);
      if (response.success) {
        router.push('/admin/projects');
        router.refresh();
        return;
      }
      setError(response.message);
    } catch {
      setError('خطایی در ذخیره پروژه رخ داد. دوباره تلاش کنید.');
    }
    setSaving(false);
  }

  return (
    <div className="mt-7 h-181 overflow-y-auto px-4 py-5 sm:px-8 lg:px-12" dir="rtl">
      <form onSubmit={submit} className="mx-auto max-w-5xl space-y-6 font-iranYekan">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-meta-ink">
              {project ? 'ویرایش پروژه' : 'افزودن پروژه'}
            </h2>
            <p className="mt-2 text-sm text-meta-muted">
              اطلاعات صفحه اختصاصی پروژه را مدیریت کنید.
            </p>
          </div>
          {project && (
            <Link
              className={secondary}
              href={`/projects/admin-preview/${project.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              پیش‌نمایش نسخه ذخیره‌شده
            </Link>
          )}
        </header>
        {project?.schemaPending && (
          <p
            role="alert"
            className="rounded-lg border border-orange/30 bg-orange/5 p-4 text-sm text-meta-ink"
          >
            نسخه دیتابیس پروژه‌ها هنوز به‌روز نشده است. اطلاعات قبلی قابل مشاهده است؛ ذخیره تغییرات
            پس از اجرای مهاجرت فعال می‌شود.
          </p>
        )}
        <Section title="اطلاعات اصلی">
          <div className="grid gap-5 sm:grid-cols-2">
            {text('عنوان پروژه *', 'name', { required: true, maxLength: 150 })}
            <div className="min-w-0 space-y-2">
              {text('نامک (Slug) *', 'slug', {
                required: true,
                ltr: true,
                maxLength: 80,
                pattern: '[a-z0-9]+(-[a-z0-9]+)*',
                placeholder: 'dero',
              })}
              <p
                className="break-all rounded-md bg-gray-50 p-2 text-left text-xs text-primary"
                dir="ltr"
              >
                /projects/{form.slug || 'project-slug'}
              </p>
              <p className="text-xs leading-6 text-meta-muted">
                حروف کوچک انگلیسی، عدد و خط تیره؛ مستقل از عنوان پروژه.
              </p>
            </div>
            {text('نام لاتین', 'latinName', { ltr: true, maxLength: 150 })}
            <Field label="دسته‌بندی *">
              <select
                className={control}
                required
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
              >
                <option value="">انتخاب دسته‌بندی</option>
                {Object.entries(categoryLabels)
                  .filter(([key]) => key !== 'all')
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </select>
            </Field>
            {text('سال اجرا (اختیاری)', 'year', {
              ltr: true,
              type: 'number',
              placeholder: 'در صورت مشخص بودن',
            })}
            {text('درخواست‌کننده', 'requesterName', { maxLength: 150 })}
            {text('وضعیت واقعی پروژه', 'status', {
              placeholder: 'مثلاً نمونه اولیه یا منتشر شده',
              maxLength: 100,
            })}
            {text('تیتر کوتاه', 'headline', { maxLength: 250 })}
          </div>
        </Section>
        <Section title="معرفی و جزئیات">
          <MarkdownField
            label="معرفی پروژه *"
            value={form.description}
            onChange={(value) => set('description', value)}
            required
          />
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-sm font-semibold text-meta-ink">بخش‌های مطالعه موردی</p>
            <button
              type="button"
              className={secondary}
              disabled={form.overview.length >= 20}
              onClick={() => set('overview', [...form.overview, { title: '', text: '' }])}
            >
              + افزودن بخش
            </button>
          </div>
          {form.overview.map((row, i) => (
            <div key={i} className="space-y-3 rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-meta-muted">بخش {i + 1}</p>
                <button
                  type="button"
                  className={secondary}
                  onClick={() => set('overview', removeAt(form.overview, i))}
                >
                  حذف بخش
                </button>
              </div>
              <TextField
                label="عنوان بخش"
                value={row.title}
                maxLength={120}
                onChange={(title) =>
                  set('overview', replaceAt(form.overview, i, { ...row, title }))
                }
                placeholder="مثلاً مسئله یا راهکار طراحی"
              />
              <MarkdownField
                label={`متن بخش ${i + 1}`}
                value={row.text}
                onChange={(text) => set('overview', replaceAt(form.overview, i, { ...row, text }))}
              />
            </div>
          ))}
          <MarkdownField
            label="خروجی و نتیجه پروژه"
            value={form.outcome}
            onChange={(value) => set('outcome', value)}
          />
        </Section>
        <Section title="گالری پروژه">
          <p className="text-xs leading-6 text-meta-muted">
            تصویر اول کاور پروژه است. از لینک HTTPS کلادینری یا مسیر عکس محلی تأییدشده استفاده کنید.
            تصاویر بعد از انتشار عمومی هستند.
          </p>
          {form.gallery.map((photo, i) => (
            <div key={i} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-primary">
                  {i === 0 ? 'تصویر کاور' : `تصویر ${i + 1}`}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={secondary}
                    aria-label={`انتقال تصویر ${i + 1} به بالا`}
                    disabled={i === 0}
                    onClick={() => set('gallery', move(form.gallery, i, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={secondary}
                    aria-label={`انتقال تصویر ${i + 1} به پایین`}
                    disabled={i === form.gallery.length - 1}
                    onClick={() => set('gallery', move(form.gallery, i, 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => set('gallery', removeAt(form.gallery, i))}
                  >
                    حذف
                  </button>
                </div>
              </div>
              <TextField
                label="آدرس تصویر *"
                value={photo.src}
                ltr
                maxLength={2048}
                placeholder="https://res.cloudinary.com/..."
                onChange={(src) => set('gallery', replaceAt(form.gallery, i, { ...photo, src }))}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="عنوان تصویر"
                  value={photo.title}
                  maxLength={150}
                  onChange={(title) =>
                    set('gallery', replaceAt(form.gallery, i, { ...photo, title }))
                  }
                />
                <TextField
                  label="متن جایگزین (Alt)"
                  value={photo.alt}
                  maxLength={250}
                  onChange={(alt) => set('gallery', replaceAt(form.gallery, i, { ...photo, alt }))}
                />
              </div>
              <TextField
                label="توضیح تصویر"
                value={photo.caption}
                maxLength={500}
                onChange={(caption) =>
                  set('gallery', replaceAt(form.gallery, i, { ...photo, caption }))
                }
              />
            </div>
          ))}
          <button
            type="button"
            className={secondary}
            disabled={form.gallery.length >= 30}
            onClick={() => set('gallery', [...form.gallery, emptyPhoto()])}
          >
            + افزودن تصویر
          </button>
        </Section>
        <Section title="شناسنامه و تیم">
          <div className="grid gap-5 sm:grid-cols-2">
            <StringList
              label="تکنولوژی‌ها"
              values={form.technologies}
              onChange={(values) => set('technologies', values)}
              limit={40}
            />
            <StringList
              label="همکاران و اعضای تیم"
              values={form.contributors}
              onChange={(values) => set('contributors', values)}
              limit={40}
            />
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-sm font-semibold text-meta-ink">مشخصات تکمیلی</p>
            <button
              type="button"
              className={secondary}
              disabled={form.facts.length >= 20}
              onClick={() => set('facts', [...form.facts, { label: '', value: '' }])}
            >
              + افزودن مشخصات
            </button>
          </div>
          {form.facts.map((row, i) => (
            <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <TextField
                label="عنوان مشخصه"
                value={row.label}
                maxLength={100}
                placeholder="مثلاً مدت اجرا"
                onChange={(label) => set('facts', replaceAt(form.facts, i, { ...row, label }))}
              />
              <TextField
                label="مقدار"
                value={row.value}
                maxLength={300}
                onChange={(value) => set('facts', replaceAt(form.facts, i, { ...row, value }))}
              />
              <button
                type="button"
                className={secondary}
                onClick={() => set('facts', removeAt(form.facts, i))}
              >
                حذف
              </button>
            </div>
          ))}
        </Section>
        <Section title="لینک‌های خارجی">
          <p className="text-xs text-meta-muted">
            اختیاری؛ فقط لینک‌های واردشده در صفحه اختصاصی نمایش داده می‌شوند.
          </p>
          {text('وب‌سایت پروژه', 'projectLink', {
            ltr: true,
            placeholder: 'https://example.com',
            maxLength: 2048,
          })}
          {text('مخزن GitHub', 'githubLink', {
            ltr: true,
            placeholder: 'https://github.com/owner/repo',
            maxLength: 2048,
          })}
          {text('طرح Figma', 'figmaLink', {
            ltr: true,
            placeholder: 'https://www.figma.com/design/...',
            maxLength: 2048,
          })}
        </Section>
        <Section title="انتشار">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => set('isActive', e.target.checked)}
              className="mt-1 h-5 w-5 accent-primary"
            />
            <span>
              <span className="block text-sm font-semibold text-meta-ink">نمایش عمومی پروژه</span>
              <span className="mt-1 block text-xs leading-6 text-meta-muted">
                در صورت غیرفعال بودن، صفحه پروژه برای بازدیدکنندگان قابل دسترسی نیست.
              </span>
            </span>
          </label>
        </Section>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 pt-5 pb-3">
          <Link href="/admin/projects" className={secondary}>
            انصراف
          </Link>
          <button
            type="submit"
            disabled={saving || project?.schemaPending}
            className="rounded-lg bg-orange px-6 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'در حال ذخیره...' : project ? 'ذخیره تغییرات' : 'ثبت پروژه'}
          </button>
        </div>
      </form>
    </div>
  );
}

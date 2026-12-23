// Next Imports
import Image from 'next/image';
import Link from 'next/link';

// Components
import ContentCard, { contentCardStyles } from '@/components/ui/ContentCard';
import ArrowRightIcon from '@/components/icons/ArrowRightIcon';
import CalendarIcon from '@/components/icons/blogs/CalendarIcon';
import TimeIcon from '@/components/icons/blogs/TimeIcon';

// Types
import { BlogPost } from '@/types/BlogsType';

// Utils
import { formatDate } from '@/utils/formatDate';

interface IBlogCardsProps {
  blogs: BlogPost[];
}

const BlogCards = ({ blogs }: IBlogCardsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 lg:gap-y-12 w-full rtl mt-8 lg:mt-16">
      {blogs.map((blog) => (
        <ContentCard key={blog.id} variant="blog">
          <Link
            href={`/blogs/${blog.slug}`}
            className={`flex h-full flex-col ${contentCardStyles.linkFocus}`}
          >
            {/* Cover */}
            <div className={`${contentCardStyles.cover} shrink-0`}>
              <Image
                src={
                  blog.featuredImage ||
                  'https://res.cloudinary.com/ye11utoz/image/upload/f_auto,q_auto/images_eusf_eshcob'
                }
                alt={blog.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className={contentCardStyles.image}
              />

              {/* Hairline that follows the rounded corners */}
              <div className={contentCardStyles.hairline} />

              {/* Category */}
              <div className="absolute top-3 right-3 flex items-center rounded-2xl border border-white/50 bg-white/40 px-3.5 py-1.5 shadow-[0_8px_20px_-10px_rgba(16,24,40,0.55),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-lg backdrop-saturate-150">
                <span className="font-iranYekan text-xs font-bold text-ink">{blog.category}</span>
              </div>
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col px-2 pt-5 pb-7">
              <h3 className={`${contentCardStyles.heading} line-clamp-2`}>{blog.title}</h3>

              <p className={contentCardStyles.summary}>
                {blog.excerpt || 'خلاصه‌ای برای این مقاله موجود نیست.'}
              </p>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed border-divider pt-4">
                <div className="flex items-center gap-1.5 text-meta-muted">
                  <CalendarIcon size="18" className="shrink-0" />
                  <span className="font-yekanBakhFaNum text-xs">{formatDate(blog.createdAt)}</span>
                </div>

                <div className="flex items-center gap-1.5 text-meta-muted">
                  <TimeIcon size="18" className="shrink-0" />
                  <span className="font-yekanBakhFaNum text-xs">
                    {blog.readingTimeMinutes} دقیقه
                  </span>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className={`${contentCardStyles.arrow} left-6`}>
              <ArrowRightIcon className={contentCardStyles.arrowIcon} size={22} />
            </div>
          </Link>
        </ContentCard>
      ))}
    </div>
  );
};

export default BlogCards;

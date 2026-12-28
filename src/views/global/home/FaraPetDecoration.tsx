import CalendarIcon from '@/components/icons/blogs/CalendarIcon';

function PawPrint({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="currentColor">
      <ellipse cx="6.5" cy="12.5" rx="3.1" ry="4.2" transform="rotate(-26 6.5 12.5)" />
      <ellipse cx="12.4" cy="7.8" rx="3.2" ry="4.5" transform="rotate(-10 12.4 7.8)" />
      <ellipse cx="20.1" cy="7.8" rx="3.2" ry="4.5" transform="rotate(10 20.1 7.8)" />
      <ellipse cx="26" cy="12.5" rx="3.1" ry="4.2" transform="rotate(26 26 12.5)" />
      <path d="M16 15c-3.3 0-4.4 2.5-7.3 4.9-3.7 3.1-2.3 9 2.5 9 2 0 3.1-1.2 4.8-1.2s2.8 1.2 4.8 1.2c4.8 0 6.2-5.9 2.5-9C20.4 17.5 19.3 15 16 15Z" />
    </svg>
  );
}

export default function FaraPetDecoration() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute top-0 left-6 grid size-10 place-items-center sm:top-2 sm:left-10 sm:size-20 lg:top-5 xl:top-18 xl:left-8 xl:size-32 2xl:top-26 2xl:left-7 2xl:size-40">
        <div className="absolute size-[72%] rounded-full bg-section-label-orange-bg" />
        <div className="absolute hidden size-[90%] rotate-25 rounded-[45%] border border-orange/20 sm:block" />
        <PawPrint className="relative size-[46%] -rotate-18 text-orange/55" />
        <PawPrint className="absolute right-0 bottom-0 hidden size-[21%] rotate-15 text-orange/30 sm:block" />
        <span className="absolute top-[13%] right-[12%] hidden size-1.5 rounded-full bg-orange/50 sm:block" />
      </div>

      <div className="absolute top-0 right-6 grid size-10 place-items-center sm:top-6 sm:right-10 sm:size-20 lg:top-10 xl:top-32 xl:right-8 xl:size-32 2xl:top-46 2xl:right-7 2xl:size-40">
        <div className="absolute size-[72%] rounded-full bg-tag-surface" />
        <div className="absolute hidden size-[90%] -rotate-25 rounded-[44%] border border-primary/15 sm:block" />
        <CalendarIcon className="relative size-[46%] rotate-12 text-primary/45" />
        <span className="absolute top-[12%] left-[12%] hidden size-2 rounded-full bg-orange/40 sm:block" />
        <span className="absolute right-[11%] bottom-[11%] hidden size-3 rounded-full border border-primary/25 sm:block" />
      </div>

      <div className="absolute bottom-12 left-10 hidden h-32 w-32 2xl:block">
        <svg
          className="absolute inset-0 size-full text-orange/25"
          viewBox="0 0 128 128"
          fill="none"
        >
          <path
            d="M14 114c1-36 37-35 43-58 5-17 19-25 38-28"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="3 6"
          />
        </svg>
        <PawPrint className="absolute top-1 right-3 size-8 rotate-25 text-orange/35" />
        <PawPrint className="absolute bottom-0 left-0 size-6 -rotate-10 text-orange/25" />
      </div>

      <div className="absolute right-13 bottom-15 hidden h-28 w-28 2xl:block">
        <div className="absolute right-1 bottom-3 size-20 rounded-full bg-tag-surface/70" />
        <div className="absolute top-1 left-1 size-16 rounded-full border border-primary/15" />
        <span className="absolute top-6 right-3 size-2 rounded-full bg-orange/35" />
        <span className="absolute bottom-2 left-8 size-1.5 rounded-full bg-primary/30" />
      </div>
    </div>
  );
}

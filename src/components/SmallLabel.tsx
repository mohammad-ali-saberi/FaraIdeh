const sectionLabelColors = {
  orange: {
    color: 'var(--color-section-label-orange)',
    bgColor: 'var(--color-section-label-orange-bg)',
  },
  blue: { color: 'var(--color-section-label-blue)', bgColor: 'var(--color-section-label-blue-bg)' },
  contact: {
    color: 'var(--color-section-label-blue)',
    bgColor: 'var(--color-section-label-contact-bg)',
  },
  green: {
    color: 'var(--color-section-label-green)',
    bgColor: 'var(--color-section-label-green-bg)',
  },
} as const;

type SmallLabelProps = { title: string } & (
  | { variant: keyof typeof sectionLabelColors; color?: never; bgColor?: never }
  | { variant?: never; color: string; bgColor: string }
);

/** Named section-label variants retain the exact existing colors; custom colors remain supported. */
const SmallLabel = (props: SmallLabelProps) => {
  const { title } = props;
  const { color, bgColor } = props.variant ? sectionLabelColors[props.variant] : props;
  return (
    <div
      className={`px-3 sm:px-4 py-2 flex items-center justify-center rounded-full`}
      style={{ backgroundColor: bgColor }}
    >
      <p className={`font-bold text-xs sm:text-sm`} style={{ color: color }}>
        {title}
      </p>
    </div>
  );
};

export default SmallLabel;

import Image from 'next/image';
import type { ShowcaseImage } from './types';
import styles from './showcase.module.css';

export default function ShowcaseMedia({
  image,
  priority = false,
}: {
  image: ShowcaseImage;
  priority?: boolean;
}) {
  return (
    <div className={styles.visualFrame}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes="(max-width: 1023px) 100vw, 55vw"
        className={styles.visualImage}
        priority={priority}
      />
    </div>
  );
}

import Image from 'next/image';
import styles from './HeaderBanner.module.css';

export default function HeaderBannerImage({
  photo,
  onError,
}: {
  photo: string;
  onError: () => void;
}) {
  return (
    <Image
      src={photo}
      alt="آشنایی با فراپت"
      fill
      unoptimized
      loading="eager"
      referrerPolicy="no-referrer"
      className={styles.image}
      onError={onError}
    />
  );
}

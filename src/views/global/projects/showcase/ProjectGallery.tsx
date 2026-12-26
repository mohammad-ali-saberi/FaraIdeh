'use client';

import { useState } from 'react';
import ShowcaseMedia from './ShowcaseMedia';
import type { ShowcaseImage } from './types';
import styles from './showcase.module.css';

export default function ProjectGallery({ images }: { images: ShowcaseImage[] }) {
  const [selected, setSelected] = useState(0);
  const active = images[selected] ?? images[0];
  if (!active) return null;

  return (
    <section id="design" aria-labelledby="design-title" className={styles.gallery}>
      <div>
        <p className={styles.label}>نگاهی به طراحی</p>
        <h2 id="design-title">نمای منتخب پروژه</h2>
        <div className={styles.options}>
          {images.map((item, index) => (
            <div key={item.title}>
              <button
                type="button"
                aria-pressed={selected === index}
                aria-controls="showcase-scene"
                onClick={() => setSelected(index)}
              >
                {item.title}
                <span aria-hidden="true">{selected === index ? '−' : '+'}</span>
              </button>
              {selected === index && <p>{item.caption}</p>}
            </div>
          ))}
        </div>
      </div>
      <figure id="showcase-scene">
        <ShowcaseMedia image={active} />
        <figcaption aria-live="polite">{active.title}</figcaption>
      </figure>
    </section>
  );
}

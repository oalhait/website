import type { Metadata } from "next";
import Link from "next/link";
import ShorelineDrawing from "@/components/shoreline-drawing/shoreline-drawing";
import styles from "@/components/shoreline-drawing/shoreline-drawing.module.css";

export const metadata: Metadata = {
  title: "Shoreline drawing — omar.fyi",
  description: "A still, authored drawing study beside its garden reference.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/">← The garden</Link>
      <Link href="/experiments/shoreline">Previous study</Link>
    </header>
    <div className={styles.intro}>
      <h1>Drawing the bank.</h1>
      <p>A small part of the garden, studied before it moves.</p>
    </div>
    <section className={styles.comparison} aria-label="Reference and authored drawing comparison">
      <figure>
        <figcaption><span>The reference</span><small>A crop of the original painting</small></figcaption>
        <svg viewBox="140 398 530 265" role="img" aria-label="Reference painting crop: leaning reeds and their broken reflections along the left bank" className={styles.art} data-reference-crop>
          <image href="/images/bonsai-garden-rain.png" x="0" y="0" width="1672" height="941" />
        </svg>
      </figure>
      <figure>
        <figcaption><span>The drawing</span><small>Authored paths, ink, and paper grain</small></figcaption>
        <ShorelineDrawing className={styles.art} />
      </figure>
    </section>
    <footer className={styles.notes}>
      <p>No scene image in the drawing. Reeds, bank, water marks, and distant contours are separate shapes.</p>
      <p>Still on purpose. First: the drawing. Then: movement and depth.</p>
    </footer>
  </main>;
}

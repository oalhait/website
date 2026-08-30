import Link from "next/link";
import styles from "../living-garden.module.css";

export default function GardenInterface({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  return <>
    <header className={styles.header}>
      <Link className={styles.home} href="/" aria-current="page">omar.fyi</Link>
      <nav aria-label="Primary navigation"><Link href="/about">About</Link></nav>
    </header>
    <div className={styles.caption}>
      <p>A juniper, still under care.</p>
      <span id="bird-invitation">Approach the bird. Touch the water.</span>
    </div>
    <div className={styles.weather} aria-label="Scene weather">
      <span><b aria-hidden="true" /> Rain · steady</span>
      <button type="button" aria-pressed={paused} onClick={onPause}>{paused ? "Resume scene" : "Pause scene"}</button>
    </div>
  </>;
}

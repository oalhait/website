"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createShoreline } from "./shoreline-renderer";
import styles from "./shoreline-study.module.css";

export default function ShorelineStudy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<ReturnType<typeof createShoreline> | null>(null);
  const [paused, setPaused] = useState(false);
  const [shifted, setShifted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    try {
      runtime.current = createShoreline(canvasRef.current);
      setReady(true);
    } catch (error) {
      console.error("Shoreline renderer could not start", error);
      setFailed(true);
    }
    return () => {
      preference.removeEventListener("change", updatePreference);
      runtime.current?.destroy();
      runtime.current = null;
    };
  }, []);

  return <main className={styles.study}>
    <canvas ref={canvasRef} className={styles.canvas} data-shoreline-canvas
      aria-label="A code-drawn pond with curved reeds, distant hills, drifting mist and rain" />
    <div className={styles.shade} aria-hidden="true" />
    <header className={styles.header}>
      <Link href="/">← Back to the garden</Link>
      <span>Shoreline study</span>
    </header>
    {!ready && <p className={styles.loading} role="status">{failed ? "This study needs WebGL 2. The original garden is still available above." : "Drawing the shoreline…"}</p>}
    <footer className={styles.footer}>
      <div className={styles.caption}>
        <h1>At the water’s edge.</h1>
        <p>{reducedMotion ? "A still view, following your motion preference." : "Touch the water. Stir the air. Change your point of view."}</p>
      </div>
      <div className={styles.controls} aria-label="Study controls">
        <button disabled={!ready || paused || reducedMotion} onClick={() => runtime.current?.gust()}>Send a breeze</button>
        <button disabled={!ready} aria-pressed={shifted} onClick={() => { runtime.current?.shift(); setShifted(!shifted); }}>{shifted ? "Return view" : "Shift viewpoint"}</button>
        <button disabled={!ready || reducedMotion} aria-pressed={paused} onClick={() => { runtime.current?.pause(!paused); setPaused(!paused); }}>{paused ? "Resume" : "Pause"}</button>
      </div>
    </footer>
  </main>;
}

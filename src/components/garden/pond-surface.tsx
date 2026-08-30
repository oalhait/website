import type { RefObject } from "react";
import styles from "../living-garden.module.css";

export default function PondSurface({ canvasRef }: { canvasRef: RefObject<HTMLCanvasElement | null> }) {
  return <canvas ref={canvasRef} className={styles.pondSurface} width={1672} height={941} aria-hidden="true" data-pond-surface />;
}

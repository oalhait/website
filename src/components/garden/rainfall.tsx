import type { RefObject } from "react";
import styles from "../living-garden.module.css";

export default function Rainfall({ canvasRef }: { canvasRef: RefObject<HTMLCanvasElement | null> }) {
  return <canvas ref={canvasRef} className={styles.rainfall} width={1672} height={941} aria-hidden="true" data-rainfall />;
}

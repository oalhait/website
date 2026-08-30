import type { CSSProperties } from "react";
import styles from "../living-garden.module.css";

const streams = [[13, 82, -0.2], [37, 124, -0.8], [64, 94, -2.5], [89, 132, -1.1]];

export default function RoofRunoff() {
  return <div className={styles.runoff} aria-hidden="true">
    {streams.map(([x, height, delay]) => <i key={x} style={{
      "--runoff-x": `${x}%`, "--runoff-height": `${height}px`, "--runoff-delay": `${delay}s`,
    } as CSSProperties} />)}
  </div>;
}

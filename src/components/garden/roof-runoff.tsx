import Image from "next/image";
import type { RefObject } from "react";
import styles from "../living-garden.module.css";

export default function RoofRunoff({ canvasRef, plateRef }: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  plateRef: RefObject<HTMLImageElement | null>;
}) {
  return <>
    <Image ref={plateRef} className={styles.roofPlate} src="/images/roof/clean-eaves.png"
      alt="" aria-hidden="true" width={1672} height={941} unoptimized loading="eager" data-roof-plate />
    <canvas ref={canvasRef} className={styles.roofRunoff} width={1672} height={941}
      aria-hidden="true" data-roof-runoff />
  </>;
}

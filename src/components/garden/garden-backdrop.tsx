import Image from "next/image";
import type { RefObject } from "react";
import styles from "../living-garden.module.css";

export default function GardenBackdrop({ imageRef }: { imageRef: RefObject<HTMLImageElement | null> }) {
  return <Image ref={imageRef} className={styles.painting} src="/images/bonsai-garden-rain.png"
    alt="A mature juniper bonsai on a moss-covered island in a rain-filled pond beside a working garden shed"
    width={1672} height={941} priority unoptimized />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { sceneTransform } from "./scene-space.mjs";
import GardenBackdrop from "./garden-backdrop";
import GardenBird from "./garden-bird";
import WaterSystem from "./water-system";
import styles from "../living-garden.module.css";

export default function GardenWorld({ paused }: { paused: boolean }) {
  const worldRef = useRef<HTMLDivElement>(null);
  const paintingRef = useRef<HTMLImageElement>(null);
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });

  useEffect(() => {
    const scene = worldRef.current?.parentElement;
    if (!scene) return;
    const resize = () => setTransform(sceneTransform(scene.clientWidth, scene.clientHeight));
    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    resize();
    return () => observer.disconnect();
  }, []);

  return <div ref={worldRef} className={styles.world} data-garden-world data-bird-phase="loading"
    style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}>
    <GardenBackdrop imageRef={paintingRef} />
    <WaterSystem paused={paused} />
    <GardenBird paused={paused} scale={transform.scale} paintingRef={paintingRef} />
  </div>;
}

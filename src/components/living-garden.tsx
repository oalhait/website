"use client";

import { useState } from "react";
import GardenWorld from "./garden/garden-world";
import GardenAtmosphere from "./garden/garden-atmosphere";
import RoofRunoff from "./garden/roof-runoff";
import GardenInterface from "./garden/garden-interface";
import styles from "./living-garden.module.css";

export default function LivingGarden() {
  const [paused, setPaused] = useState(false);
  return <main className={`${styles.scene} ${paused ? styles.paused : ""}`}>
    <h1 className={styles.srOnly}>Omar Alhait — a living bonsai garden</h1>
    <GardenWorld paused={paused} />
    <GardenAtmosphere />
    <RoofRunoff />
    <GardenInterface paused={paused} onPause={() => setPaused(current => !current)} />
  </main>;
}

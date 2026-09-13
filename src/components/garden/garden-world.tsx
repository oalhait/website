"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { gardenCamera, gardenDetailCamera } from "../bonsai/garden-camera";
import { branchFocus } from "../bonsai/procedural-tree";
import type { BonsaiTree } from "../bonsai/tree-model";
import type { CareTool } from "./garden-care";
import GardenTree from "./garden-tree";
import GardenBackdrop from "./garden-backdrop";
import GardenBird from "./garden-bird";
import WaterSystem from "./water-system";
import styles from "../living-garden.module.css";

export default function GardenWorld({
  paused,
  focus,
  tree,
  tending,
  fine,
  reference,
  shaping,
  tool,
  selected,
  onTreeSelect,
  onTreeReady,
}: {
  paused: boolean;
  focus: number;
  tree: BonsaiTree;
  tending: boolean;
  fine: boolean;
  reference: boolean;
  shaping: boolean;
  tool: CareTool;
  selected: string;
  onTreeSelect: (id: string) => void;
  onTreeReady: (ready: boolean) => void;
}) {
  const worldRef = useRef<HTMLDivElement>(null);
  const paintingRef = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState({ width: 1672, height: 941 });
  const detail = useMemo(() => branchFocus(tree, selected), [tree, selected]);
  const transform =
    tending && fine
      ? gardenDetailCamera(size.width, size.height, detail)
      : gardenCamera(size.width, size.height, focus);

  useEffect(() => {
    const scene = worldRef.current?.parentElement;
    if (!scene) return;
    const resize = () =>
      setSize({ width: scene.clientWidth, height: scene.clientHeight });
    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    resize();
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={worldRef}
      className={styles.world}
      data-garden-world
      data-bird-phase="loading"
      style={{
        transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
      }}
    >
      <GardenBackdrop imageRef={paintingRef} />
      <WaterSystem paused={paused} />
      <GardenTree
        tree={tree}
        active={tending && !shaping}
        fine={fine}
        reference={reference}
        selected={selected}
        tool={tool}
        scale={transform.scale}
        onSelect={onTreeSelect}
        onReady={onTreeReady}
      />
      <GardenBird
        paused={paused}
        scale={transform.scale}
        paintingRef={paintingRef}
      />
    </div>
  );
}

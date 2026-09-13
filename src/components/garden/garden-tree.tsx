"use client";

import {
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { BonsaiTree } from "../bonsai/tree-model";
import { drawingNumber, branchPoint } from "../bonsai/tree-model";
import {
  branchTargets,
  layoutBranchTargets,
  buildTreeDrawing,
  treeDrawingBounds,
  resolveGardenTree,
} from "../bonsai/procedural-tree";
import { paintTree } from "../bonsai/tree-painter";
import styles from "./garden-care.module.css";

const treeClearing =
  "M698 638 L704 552 754 515 778 478 837 449 842 433 862 416 877 381 927 365 980 375 1011 417 1037 436 1092 461 1096 501 1069 512 1055 548 1082 565 1085 603 1091 640 1062 647 942 647 934 610 879 585 865 629 814 650 758 651Z";

export default function GardenTree({
  tree,
  active,
  selected,
  tool,
  scale,
  fine,
  reference,
  onSelect,
  onReady,
}: {
  tree: BonsaiTree;
  active: boolean;
  selected: string;
  tool: "select" | "prune" | "wire";
  scale: number;
  fine: boolean;
  reference: boolean;
  onSelect: (branchId: string) => void;
  onReady: (ready: boolean) => void;
}) {
  const id = useId().replace(/:/g, "");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const drawing = useMemo(() => buildTreeDrawing(tree), [tree]);
  const bounds = useMemo(() => treeDrawingBounds(drawing), [drawing]);
  const resolved = useMemo(() => resolveGardenTree(tree), [tree]);
  const targets = useMemo(
    () => layoutBranchTargets(branchTargets(tree, selected, fine), scale, fine),
    [tree, selected, scale, fine],
  );
  const resolution = Math.max(1, Math.ceil(scale));
  useEffect(() => {
    let disposed = false;
    const background = new window.Image();
    background.src = "/images/tree/clear-background.png";
    background
      .decode()
      .then(() => {
        if (!disposed) setLoaded(true);
      })
      .catch(() => {
        if (!disposed) onReady(false);
      });
    return () => {
      disposed = true;
    };
  }, [onReady]);
  useLayoutEffect(() => {
    if (!loaded || !canvas.current) return;
    const ratio = Math.min(
      4,
      (window.devicePixelRatio || 1) * resolution,
      4096 / bounds.width,
      4096 / bounds.height,
    );
    const surface = canvas.current;
    surface.width = Math.ceil(bounds.width * ratio);
    surface.height = Math.ceil(bounds.height * ratio);
    const ctx = surface.getContext("2d");
    if (!ctx) {
      setReady(false);
      onReady(false);
      return;
    }
    ctx.scale(ratio, ratio);
    ctx.translate(-bounds.x, -bounds.y);
    const started = performance.now();
    paintTree(ctx, drawing);
    surface.dataset.paintMs = (performance.now() - started).toFixed(1);
    setReady(true);
    onReady(true);
  }, [drawing, bounds, resolution, loaded, onReady]);
  return (
    <>
      <svg
        className={styles.treeLayer}
        width="1672"
        height="941"
        viewBox="0 0 1672 941"
        aria-hidden="true"
        data-procedural-tree
        data-ready={ready}
        data-reference={reference}
      >
        <defs>
          <filter id={`${id}-soft`}>
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <mask
            id={`${id}-cleared`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1672"
            height="941"
          >
            <g fill="white" filter={`url(#${id}-soft)`}>
              <path d={treeClearing} />
            </g>
          </mask>
        </defs>
        {ready && !reference && (
          <image
            href="/images/tree/clear-background.png"
            width="1672"
            height="941"
            mask={`url(#${id}-cleared)`}
          />
        )}
      </svg>
      <canvas
        ref={canvas}
        className={styles.treeCanvas}
        style={{
          left: bounds.x,
          top: bounds.y,
          width: bounds.width,
          height: bounds.height,
          visibility: ready && !reference ? "visible" : "hidden",
        }}
        aria-hidden="true"
        data-tree-canvas
        data-branch-count={tree.branches.length}
        data-tree-form={tree.form ?? "reference"}
        data-spray-count={drawing.sprays.length}
      />
      {active && ready && !reference && (
        <svg
          className={`${styles.treeLayer} ${styles.treeInteraction}`}
          width="1672"
          height="941"
          viewBox="0 0 1672 941"
          aria-hidden="true"
        >
          {fine &&
            targets.map(({ branch, x, y }) => (
              <line
                key={`leader-${branch.id}`}
                x1={branch.end.x}
                y1={branch.end.y}
                x2={x}
                y2={y}
                stroke="#ead7a3"
                strokeWidth={0.5 / scale}
                opacity=".5"
              />
            ))}
          {resolved
            .filter((b) => b.role !== "trunk" && b.role !== "root")
            .map((branch) => (
              <path
                key={branch.id}
                data-tree-branch={branch.id}
                data-bend={branch.bend}
                data-wired={branch.wired}
                d={Array.from({ length: 41 }, (_, i) => {
                  const p = branchPoint(branch, i / 40);
                  return `${i ? "L" : "M"}${drawingNumber(p.x)} ${drawingNumber(p.y)}`;
                }).join(" ")}
                fill="none"
                stroke={selected === branch.id ? "#ead7a3" : "transparent"}
                strokeWidth={
                  selected === branch.id
                    ? 1
                    : Math.max(branch.radius * 2, 8 / scale)
                }
                strokeDasharray={selected === branch.id ? "2 4" : undefined}
                opacity={selected === branch.id ? 0.7 : 1}
                style={{
                  pointerEvents: fine ? "stroke" : "none",
                  cursor: tool === "prune" ? "crosshair" : "pointer",
                }}
                onClick={() => onSelect(branch.id)}
              />
            ))}
        </svg>
      )}
      {active &&
        ready &&
        !reference &&
        targets.map(({ branch, x, y }) => (
          <button
            key={branch.id}
            className={`${styles.branchTarget} ${tool === "prune" ? styles.scissors : ""}`}
            style={{
              left: x,
              top: y,
              transform: `translate(-50%, -50%) scale(${1 / scale})`,
            }}
            onClick={() => onSelect(branch.id)}
            aria-label={`${tool === "prune" ? "Prune" : tool === "wire" ? "Wire" : "Select"} ${branch.name.toLowerCase()}`}
            aria-pressed={selected === branch.id}
            data-tree-target={branch.id}
          >
            <span aria-hidden="true" />
          </button>
        ))}
    </>
  );
}

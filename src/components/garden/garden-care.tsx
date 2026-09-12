"use client";

import { useEffect, useRef } from "react";
import type { BonsaiTree } from "../bonsai/tree-model";

import styles from "./garden-care.module.css";

export type CareTool = "select" | "prune" | "wire";
export default function GardenCare({
  tree,
  selected,
  fine,
  onFine,
  tool,
  onTool,
  onSelect,
  onPrune,
  onTrim,
  onWire,
  onBend,
  onBendEnd,
  onUndo,
  onRestore,
  onClose,
  canUndo,
  message,
}: {
  tree: BonsaiTree;
  selected: string;
  fine: boolean;
  onFine: () => void;
  tool: CareTool;
  onTool: (tool: CareTool) => void;
  onSelect: (id: string) => void;
  onPrune: () => void;
  onTrim: () => void;
  onWire: () => void;
  onBend: (degrees: number) => void;
  onBendEnd: () => void;
  onUndo: () => void;
  onRestore: () => void;
  onClose: () => void;
  canUndo: boolean;
  message: string;
}) {
  const firstTool = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    firstTool.current?.focus({ preventScroll: true });
  }, []);
  const branch = tree.branches.find((b) => b.id === selected);
  return (
    <section className={styles.careDock} aria-label="Tend the bonsai">
      <div className={styles.dockHeading}>
        <span>Tend the tree</span>
        <button onClick={onClose} aria-label="Close care tools">
          Close ×
        </button>
      </div>
      <div className={styles.tools} role="toolbar" aria-label="Bonsai tools">
        <button
          ref={firstTool}
          id="select-branch-tool"
          aria-pressed={tool === "select"}
          onClick={() => onTool("select")}
        >
          Select
        </button>
        <button aria-pressed={tool === "prune"} onClick={() => onTool("prune")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="6" cy="17" r="3" />
            <circle cx="17" cy="17" r="3" />
            <path d="M8 15 18 3 M15 15 5 3 M11 11l2 2" />
          </svg>
          Prune
        </button>
        <button aria-pressed={tool === "wire"} onClick={() => onTool("wire")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 16C7 16 2 5 8 5s0 14 6 14S13 8 22 8" />
          </svg>
          Wire
        </button>
        <button
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo tree change"
        >
          ↶
        </button>
      </div>
      <div className={styles.branchControls}>
        <label className={styles.srOnly} htmlFor="garden-branch">
          Branch
        </label>
        <select
          id="garden-branch"
          value={branch?.id ?? ""}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="" disabled>
            Choose a branch
          </option>
          {tree.branches
            .filter((b) => b.role !== "trunk" && b.role !== "root")
            .map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
        </select>
        {tool === "prune" ? (
          <button disabled={!branch} onClick={onPrune}>
            Cut
          </button>
        ) : tool === "wire" ? (
          <button disabled={!branch} onClick={onWire}>
            {branch?.wired ? "Unwrap" : "Wrap"}
          </button>
        ) : (
          <button disabled={!branch} onClick={onTrim}>
            Trim tips
          </button>
        )}
      </div>
      <div className={styles.detailControls}>
        <button aria-pressed={fine} onClick={onFine}>
          {fine ? "Larger branches" : "Explore shoots"}
        </button>
        {fine &&
          branch?.parentId &&
          tree.branches.find((b) => b.id === branch.parentId)?.role !==
            "trunk" && (
            <button onClick={() => onSelect(branch.parentId!)}>
              ↑ Parent branch
            </button>
          )}
      </div>
      {branch?.wired && (
        <label className={styles.bend}>
          Bend{" "}
          <input
            aria-label="Bend selected branch"
            type="range"
            min="-60"
            max="60"
            step="1"
            value={branch.bend}
            onChange={(e) => onBend(Number(e.target.value))}
            onPointerUp={onBendEnd}
            onPointerCancel={onBendEnd}
            onBlur={onBendEnd}
            onKeyUp={onBendEnd}
          />
          <output>{branch.bend}°</output>
        </label>
      )}
      <div className={styles.dockFooter}>
        <p role="status">{message}</p>
        <button onClick={onRestore}>Restore tree</button>
      </div>
    </section>
  );
}

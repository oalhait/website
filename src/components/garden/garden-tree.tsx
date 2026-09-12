"use client";

import { useEffect, useId, useState } from "react";
import type { BonsaiTree } from "../bonsai/tree-model";
import { drawingNumber } from "../bonsai/tree-model";
import {
  coilPath,
  paintedBranches,
  paintedBranchPose,
  paintedBranchTarget,
} from "../bonsai/painted-tree";
import styles from "./garden-care.module.css";

const branchWires = new Map(
  paintedBranches.map((part) => [part.branchId, coilPath(part)]),
);

export default function GardenTree({
  tree,
  active,
  selected,
  tool,
  scale,
  onSelect,
  onReady,
}: {
  tree: BonsaiTree;
  active: boolean;
  selected: string;
  tool: "select" | "prune" | "wire";
  scale: number;
  onSelect: (branchId: string) => void;
  onReady: (ready: boolean) => void;
}) {
  const id = useId().replace(/:/g, "");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let disposed = false;
    const original = new window.Image();
    const background = new window.Image();
    original.src = "/images/bonsai-garden-rain.png";
    background.src = "/images/tree/clear-background.png";
    Promise.all([original.decode(), background.decode()])
      .then(() => {
        if (disposed) return;
        setReady(true);
        onReady(true);
      })
      .catch(() => {
        if (!disposed) onReady(false);
      });
    return () => {
      disposed = true;
    };
  }, [onReady]);
  const parts = paintedBranches.map((part) => ({
    part,
    pose: paintedBranchPose(tree, part.branchId),
    branch: tree.branches.find((b) => b.id === part.branchId),
  }));
  return (
    <>
      <svg
        className={styles.treeLayer}
        width="1672"
        height="941"
        viewBox="0 0 1672 941"
        aria-hidden="true"
        data-painted-tree
        data-ready={ready}
      >
        <defs>
          <filter id={`${id}-soft`} x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation="2" />
          </filter>
          {parts.map(({ part }) => (
            <mask
              key={part.branchId}
              id={`${id}-${part.branchId}`}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="1672"
              height="941"
            >
              <path d={part.outline} fill="white" filter={`url(#${id}-soft)`} />
            </mask>
          ))}
          <mask
            id={`${id}-cleared`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1672"
            height="941"
          >
            {parts
              .filter(({ pose }) => pose.changed)
              .map(({ part }) => (
                <path
                  key={part.branchId}
                  d={part.outline}
                  fill="white"
                  filter={`url(#${id}-soft)`}
                />
              ))}
          </mask>
        </defs>
        {ready && (
          <>
            <image
              href="/images/tree/clear-background.png"
              width="1672"
              height="941"
              mask={`url(#${id}-cleared)`}
            />
            {parts
              .filter(({ pose }) => pose.visible)
              .map(({ part, pose, branch }) => (
                <g
                  key={part.branchId}
                  data-painted-branch={part.branchId}
                  data-bend={pose.angle}
                  data-wired={branch?.wired}
                  transform={`translate(${part.pivot.x} ${part.pivot.y}) rotate(${drawingNumber(pose.angle)}) scale(${drawingNumber(pose.scale)}) translate(${-part.pivot.x} ${-part.pivot.y})`}
                >
                  {pose.changed && (
                    <image
                      href="/images/bonsai-garden-rain.png"
                      width="1672"
                      height="941"
                      mask={`url(#${id}-${part.branchId})`}
                    />
                  )}
                  {branch?.wired && (
                    <g className={styles.wire}>
                      <path
                        d={branchWires.get(part.branchId)}
                        stroke="#332e24"
                        strokeWidth="2.3"
                        fill="none"
                      />
                      <path
                        d={branchWires.get(part.branchId)}
                        stroke="#b78b55"
                        strokeWidth=".9"
                        fill="none"
                      />
                    </g>
                  )}
                  {active && selected === part.branchId && (
                    <path
                      d={part.outline}
                      stroke="#eee0b7"
                      strokeWidth="1"
                      strokeDasharray="2 7"
                      fill="none"
                      opacity=".45"
                    />
                  )}
                </g>
              ))}
          </>
        )}
      </svg>
      {active &&
        ready &&
        parts
          .filter(({ pose }) => pose.visible)
          .map(({ part, pose, branch }) => {
            const position = paintedBranchTarget(part, pose);
            return (
              <button
                key={part.branchId}
                className={`${styles.branchTarget} ${tool === "prune" ? styles.scissors : ""}`}
                style={{
                  left: position.x,
                  top: position.y,
                  transform: `translate(-50%, -50%) scale(${1 / scale})`,
                }}
                onClick={() => onSelect(part.branchId)}
                aria-label={`${tool === "prune" ? "Prune" : tool === "wire" ? "Wire" : "Select"} ${branch?.name.toLowerCase()}`}
                aria-pressed={selected === part.branchId}
                data-tree-target={part.branchId}
              >
                <span aria-hidden="true" />
              </button>
            );
          })}
    </>
  );
}

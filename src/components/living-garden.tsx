"use client";

import { useEffect, useRef, useState } from "react";
import GardenWorld from "./garden/garden-world";
import GardenAtmosphere from "./garden/garden-atmosphere";
import GardenInterface from "./garden/garden-interface";
import GardenCare from "./garden/garden-care";
import type { CareTool } from "./garden/garden-care";
import { applyTreeCommand } from "./bonsai/tree-model";
import type { BonsaiTree, TreeCommand } from "./bonsai/tree-model";
import { gardenTree, createGardenTree } from "./bonsai/procedural-tree";
import { scrollProgress } from "./bonsai/scroll-progress";
import styles from "./living-garden.module.css";
import careStyles from "./garden/garden-care.module.css";

export default function LivingGarden() {
  const track = useRef<HTMLDivElement>(null);
  const bending = useRef(false);
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState(0);
  const [tending, setTending] = useState(false);
  const [tool, setTool] = useState<CareTool>("select");
  const [shaping, setShaping] = useState(false);
  const [reference, setReference] = useState(false);
  const [fine, setFine] = useState(false);
  const [selected, setSelected] = useState("low-left");
  const [snapshots, setSnapshots] = useState<readonly BonsaiTree[]>([
    gardenTree,
  ]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("Choose a branch on the tree.");
  const tree = snapshots[snapshots.length - 1];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = track.current?.getBoundingClientRect();
        if (bounds)
          setFocus(
            motion.matches
              ? 0
              : scrollProgress(bounds.top, bounds.height, window.innerHeight),
          );
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    motion.addEventListener("change", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  function apply(command: TreeCommand, description: string) {
    const result = applyTreeCommand(tree, command);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setSnapshots([...snapshots, result.tree]);
    if (command.type === "prune") {
      const cut = tree.branches.find((b) => b.id === command.branchId);
      const parent = result.tree.branches.find((b) => b.id === cut?.parentId);
      setSelected(
        parent && parent.role !== "trunk" && parent.role !== "root"
          ? parent.id
          : (result.tree.branches.find(
              (b) => b.role === "limb" && b.wood === "living",
            )?.id ?? ""),
      );
    }
    setMessage(description);
  }
  function select(id: string, fromTree = false) {
    setSelected(id);
    const branch = tree.branches.find((b) => b.id === id);
    if (!branch) return;
    if (fromTree && tool === "prune")
      apply(
        { type: "prune", branchId: id },
        "Branch cut. Undo brings it back.",
      );
    else if (fromTree && tool === "wire")
      apply(
        { type: "wire", branchId: id },
        "Wire follows the branch. Gently adjust its bend.",
      );
    else setMessage(`${branch.name} selected.`);
  }
  function adjust(command: TreeCommand) {
    const result = applyTreeCommand(tree, command);
    if (!result.ok) return;
    setSnapshots(
      bending.current
        ? [...snapshots.slice(0, -1), result.tree]
        : [...snapshots, result.tree],
    );
    bending.current = true;
  }
  function openTools() {
    setTending(true);
    const bounds = track.current?.getBoundingClientRect();
    if (bounds)
      window.scrollTo({
        top: window.scrollY + bounds.top + bounds.height - window.innerHeight,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  function closeTools() {
    setTending(false);
    setReference(false);
    setShaping(false);
    requestAnimationFrame(() =>
      document.getElementById("tend-tree")?.focus({ preventScroll: true }),
    );
  }
  function changeTool(next: CareTool) {
    setTool(next);
    setMessage(
      next === "prune"
        ? "Touch a branch to cut it."
        : next === "wire"
          ? "Touch a branch to wrap it with wire."
          : "Choose a branch on the tree.",
    );
  }
  return (
    <div ref={track} className={careStyles.scrollGarden}>
      <main
        className={`${styles.scene} ${careStyles.stickyScene} ${paused ? styles.paused : ""}`}
      >
        <h1 className={styles.srOnly}>Omar Alhait — a living bonsai garden</h1>
        <GardenWorld
          paused={paused}
          focus={tending ? 1 : focus}
          tree={tree}
          tending={tending}
          fine={fine}
          reference={reference}
          shaping={shaping}
          tool={tool}
          selected={selected}
          onTreeSelect={(id) => select(id, true)}
          onTreeReady={setReady}
        />
        <GardenAtmosphere />
        <GardenInterface
          paused={paused}
          onPause={() => setPaused((current) => !current)}
          tending={tending}
          treeReady={ready}
          onTend={openTools}
        />
        {!tending && focus < 0.8 && (
          <span className={careStyles.scrollCue}>Scroll closer ↓</span>
        )}
        {tending && (
          <GardenCare
            tree={tree}
            fine={fine}
            onFine={() => setFine(!fine)}
            selected={selected}
            tool={tool}
            onTool={changeTool}
            onSelect={select}
            onPrune={() =>
              apply(
                { type: "prune", branchId: selected },
                "Branch cut. Undo brings it back.",
              )
            }
            onTrim={() =>
              apply(
                { type: "trim", branchId: selected, amount: 0.25 },
                "A little space around the remaining foliage.",
              )
            }
            onWire={() =>
              apply(
                {
                  type: tree.branches.find((b) => b.id === selected)?.wired
                    ? "unwire"
                    : "wire",
                  branchId: selected,
                },
                tree.branches.find((b) => b.id === selected)?.wired
                  ? "Wire removed. The branch keeps its shape."
                  : "Wire follows the branch. Gently adjust its bend.",
              )
            }
            onBend={(degrees) =>
              adjust({ type: "bend", branchId: selected, degrees })
            }
            onReshape={(changes) =>
              adjust({ type: "reshape", branchId: selected, changes })
            }
            onConfigure={(changes) => {
              setReference(false);
              adjust({ type: "configure", changes });
            }}
            onForm={(form) => {
              setReference(false);
              setFine(false);
              setSelected("low-left");
              bending.current = false;
              setSnapshots([
                ...snapshots,
                {
                  ...createGardenTree({ form }),
                  ...(tree.configuration
                    ? { configuration: tree.configuration }
                    : {}),
                },
              ]);
              setMessage("A new form, in the same garden.");
            }}
            reference={reference}
            onShape={setShaping}
            onReference={() => setReference(!reference)}
            onBendEnd={() => {
              bending.current = false;
            }}
            onUndo={() => {
              setSnapshots(snapshots.slice(0, -1));
              setMessage("Last change undone.");
            }}
            onRestore={() => {
              setSnapshots([...snapshots, gardenTree]);
              setFine(false);
              setReference(false);
              setSelected("low-left");
              setMessage("The original tree, restored.");
            }}
            onClose={closeTools}
            canUndo={snapshots.length > 1}
            message={message}
          />
        )}
      </main>
    </div>
  );
}

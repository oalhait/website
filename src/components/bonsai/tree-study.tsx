"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { applyTreeCommand } from "./tree-model";
import type { BonsaiTree, TreeCommand } from "./tree-model";
import {
  nurseryTree,
  sampleStory,
  scrollProgress,
  storyFrames,
} from "./tree-story";
import { TreeView } from "./tree-view";
import styles from "./tree-study.module.css";

type Tool = "inspect" | "prune" | "wire";
export function TreeStudy() {
  const stage = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"scroll" | "tend">("scroll");
  const [progress, setProgress] = useState(0);
  const [history, setHistory] = useState<readonly BonsaiTree[]>([nurseryTree]);
  const [cursor, setCursor] = useState(0);
  const [selected, setSelected] = useState("right-pad");
  const [tool, setTool] = useState<Tool>("inspect");
  const [message, setMessage] = useState(
    "Choose a branch on the tree or in the list.",
  );
  const [travel, setTravel] = useState(true);
  const [scrollLength, setScrollLength] = useState(5);
  const [reducedMotion, setReducedMotion] = useState(false);
  const bendStart = useRef<BonsaiTree | null>(null);
  const tree = history[cursor];
  const sample = sampleStory(progress);
  const branch = tree.branches.find((b) => b.id === selected);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (mode !== "scroll") return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const bounds = stage.current?.getBoundingClientRect();
        if (bounds)
          setProgress(
            scrollProgress(bounds.top, bounds.height, window.innerHeight),
          );
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [mode, scrollLength]);

  function commit(next: BonsaiTree) {
    setHistory([...history.slice(0, cursor + 1), next]);
    setCursor(cursor + 1);
  }
  function command(action: TreeCommand) {
    const result = applyTreeCommand(tree, action);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    commit(result.tree);
    setMessage(
      action.type === "grow"
        ? "One year later. Remaining foliage has filled out."
        : `${action.type === "prune" ? "Cut" : action.type === "wire" ? "Wired" : action.type === "unwire" ? "Removed wire from" : "Trimmed"} ${branch?.name.toLowerCase() ?? "branch"}.`,
    );
  }
  function select(id: string) {
    setSelected(id);
    const target = tree.branches.find((b) => b.id === id)!;
    if (tool === "inspect") {
      setMessage(`Selected ${target.name.toLowerCase()}.`);
      return;
    }
    const result = applyTreeCommand(tree, { type: tool, branchId: id });
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    commit(result.tree);
    setMessage(
      tool === "prune"
        ? `Cut ${target.name.toLowerCase()} and its smaller branches.`
        : `Wired ${target.name.toLowerCase()}. Adjust the bend below.`,
    );
  }
  function seek(value: number) {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    window.scrollTo({
      top:
        window.scrollY +
        bounds.top +
        value * (bounds.height - window.innerHeight),
      behavior: "instant",
    });
    setProgress(value);
  }
  function switchMode(next: "scroll" | "tend") {
    setMode(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function bend(value: number) {
    if (!branch) return;
    const result = applyTreeCommand(tree, {
      type: "bend",
      branchId: branch.id,
      degrees: value,
    });
    if (!result.ok) return;
    if (!bendStart.current) {
      bendStart.current = tree;
      commit(result.tree);
    } else
      setHistory(
        history.map((entry, i) => (i === cursor ? result.tree : entry)),
      );
  }
  function exportTree() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(tree, null, 2)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "juniper-tree.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const visibleSample = reducedMotion
    ? storyFrames.reduce(
        (current, frame) => (frame.at <= progress ? frame : current),
        storyFrames[0],
      )
    : sample;

  return (
    <main className={styles.study}>
      <header className={styles.header}>
        <Link href="/">← Garden</Link>
        <span className={styles.identity}>
          JUNIPER <span>/</span> A WORKING STUDY
        </span>
        <div className={styles.tabs} aria-label="Study mode">
          <button
            onClick={() => switchMode("scroll")}
            aria-pressed={mode === "scroll"}
          >
            Follow time
          </button>
          <button
            onClick={() => switchMode("tend")}
            aria-pressed={mode === "tend"}
          >
            Tend the tree
          </button>
        </div>
      </header>
      <div
        ref={stage}
        style={{
          height: mode === "scroll" ? `${scrollLength * 100}svh` : "100svh",
        }}
      >
        <section className={styles.stage} aria-label="Tree study">
          <div
            className={styles.scene}
            style={{
              backgroundColor: `rgba(111,135,119,${mode === "scroll" ? visibleSample.garden * 0.1 : 0})`,
            }}
          >
            <div className={styles.caption}>
              <p className={styles.eyebrow}>
                {mode === "scroll"
                  ? `TIME STUDY / ${String(storyFrames.findIndex((f) => f.title === visibleSample.title) + 1).padStart(2, "0")}`
                  : "FORM STUDY / HANDS ON"}
              </p>
              <h1>
                {mode === "scroll"
                  ? visibleSample.title
                  : "A shape, discovered."}
              </h1>
              <p>
                {mode === "scroll"
                  ? visibleSample.detail
                  : "Select, cut, wire, and bend. Every change belongs to this one tree."}
              </p>
            </div>
            <div
              className={`${styles.drawing} ${mode === "tend" && tool === "prune" ? styles.scissors : ""}`}
            >
              <TreeView
                tree={mode === "scroll" ? visibleSample.tree : tree}
                selected={mode === "tend" ? selected : undefined}
                onSelect={mode === "tend" ? select : undefined}
                garden={mode === "scroll" ? visibleSample.garden : 0}
                distance={
                  mode === "scroll" && travel && !reducedMotion
                    ? visibleSample.distance
                    : 1
                }
                departing={
                  mode === "scroll" && !reducedMotion
                    ? sample.sourceTree
                    : undefined
                }
                transition={sample.transition}
              />
            </div>
            <span className={styles.specimen}>
              JUNIPER · PALE GREEN POT{" "}
              <span>
                {(mode === "scroll"
                  ? visibleSample.tree.age
                  : tree.age
                ).toFixed(1)}{" "}
                YEARS
              </span>
            </span>
          </div>
          <aside className={styles.controls}>
            {mode === "scroll" ? (
              <>
                <p className={styles.eyebrow}>SCROLL CHANGES TIME</p>
                <nav className={styles.chapters} aria-label="Tree stages">
                  {storyFrames.map((frame, i) => (
                    <button
                      key={frame.at}
                      onClick={() => seek(frame.at)}
                      aria-current={
                        visibleSample.title === frame.title ? "step" : undefined
                      }
                    >
                      <span>0{i + 1}</span>
                      {frame.title}
                    </button>
                  ))}
                </nav>
                <label className={styles.controlLabel}>
                  Timeline <output>{Math.round(progress * 100)}%</output>
                  <input
                    aria-label="Timeline"
                    type="range"
                    min="0"
                    max="1"
                    step=".001"
                    value={progress}
                    onChange={(event) => seek(Number(event.target.value))}
                  />
                </label>
                <details className={styles.tuning}>
                  <summary>Adjust the scene movement</summary>
                  <label>
                    <input
                      type="checkbox"
                      checked={travel}
                      onChange={(e) => setTravel(e.target.checked)}
                    />{" "}
                    Move closer as we go back
                  </label>
                  <label className={styles.controlLabel}>
                    Scroll distance <output>{scrollLength} screens</output>
                    <input
                      type="range"
                      min="3"
                      max="8"
                      value={scrollLength}
                      onChange={(e) => setScrollLength(Number(e.target.value))}
                    />
                  </label>
                  <p>The tree stays anchored. Scroll backward to undo time.</p>
                </details>
              </>
            ) : (
              <>
                <p className={styles.eyebrow}>TOOLS</p>
                <div className={styles.tools}>
                  {(["inspect", "prune", "wire"] as const).map((t) => (
                    <button
                      key={t}
                      aria-pressed={tool === t}
                      onClick={() => {
                        setTool(t);
                        setMessage(
                          t === "prune"
                            ? "Click a branch to cut it. Undo is always available."
                            : t === "wire"
                              ? "Click a branch to wrap it with wire."
                              : "Choose a branch on the tree or in the list.",
                        );
                      }}
                    >
                      {t === "prune"
                        ? "✂ Prune"
                        : t === "wire"
                          ? "⌁ Wire"
                          : "↖ Select"}
                    </button>
                  ))}
                </div>
                <label className={styles.controlLabel}>
                  Branch
                  <select
                    aria-label="Branch"
                    value={branch?.id ?? ""}
                    onChange={(e) => {
                      setSelected(e.target.value);
                      setTool("inspect");
                    }}
                  >
                    <option value="" disabled>
                      Choose a branch
                    </option>
                    {tree.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                        {b.wired ? " · wired" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={styles.actions}>
                  <button
                    disabled={!branch || branch.parentId === null}
                    onClick={() =>
                      command({ type: "prune", branchId: selected })
                    }
                  >
                    Cut branch
                  </button>
                  <button
                    disabled={!branch || branch.foliage === 0}
                    onClick={() =>
                      command({
                        type: "trim",
                        branchId: selected,
                        amount: 0.25,
                      })
                    }
                  >
                    Trim foliage
                  </button>
                  <button
                    disabled={!branch}
                    onClick={() =>
                      command({
                        type: branch?.wired ? "unwire" : "wire",
                        branchId: selected,
                      })
                    }
                  >
                    {branch?.wired ? "Remove wire" : "Wrap wire"}
                  </button>
                </div>
                <label className={styles.controlLabel}>
                  Bend <output>{Math.round(branch?.bend ?? 0)}°</output>
                  <input
                    aria-label="Bend"
                    type="range"
                    min="-80"
                    max="80"
                    value={branch?.bend ?? 0}
                    disabled={!branch?.wired}
                    onChange={(e) => bend(Number(e.target.value))}
                    onPointerUp={() => {
                      bendStart.current = null;
                    }}
                    onBlur={() => {
                      bendStart.current = null;
                    }}
                    onKeyUp={() => {
                      bendStart.current = null;
                    }}
                  />
                </label>
                <p className={styles.hint}>
                  {branch?.wired
                    ? "The smaller branches follow the bend."
                    : "Wrap a branch with wire to bend it."}
                </p>
                <div className={styles.actions}>
                  <button onClick={() => command({ type: "grow", years: 1 })}>
                    Let a year pass
                  </button>
                  <button
                    disabled={cursor === 0}
                    onClick={() => {
                      setCursor(cursor - 1);
                      setMessage("Undid the last change.");
                    }}
                  >
                    Undo
                  </button>
                  <button
                    disabled={cursor === history.length - 1}
                    onClick={() => {
                      setCursor(cursor + 1);
                      setMessage("Restored the change.");
                    }}
                  >
                    Redo
                  </button>
                </div>
                <p className={styles.feedback} role="status">
                  {message}
                </p>
                <div className={styles.footerActions}>
                  <button
                    onClick={() => {
                      commit(nurseryTree);
                      setSelected("right-pad");
                      setMessage("Returned to the unshaped tree.");
                    }}
                  >
                    Start again
                  </button>
                  <button onClick={exportTree}>Save tree JSON ↗</button>
                </div>
              </>
            )}
            <p className={styles.note}>
              Structure and movement study.
              <br />
              The painted finish comes later.
            </p>
          </aside>
        </section>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useReducer, useRef, useState } from "react";
import {
  createGardenTree,
  buildTreeDrawing,
  treeDrawingBounds,
  resolveGardenTree,
} from "./procedural-tree";
import type { TreeForm } from "./procedural-tree";
import { createJuniperStudy, juniperStudies } from "./juniper-studies";
import { branchPoint, drawingNumber, applyTreeCommand } from "./tree-model";
import type { BonsaiTree, TreeCommand } from "./tree-model";
import {
  configurationRanges,
  defaultTreeConfiguration,
} from "./tree-configuration";
import type { TreeConfiguration } from "./tree-configuration";
import { paintTree } from "./tree-painter";
import {
  addPlaygroundBranch,
  editPlaygroundBranch,
  exportSpecimen,
  historyReducer,
  importSpecimen,
} from "./playground-model";
import styles from "./tree-playground.module.css";

const settings: [keyof typeof configurationRanges, string][] = [
  ["height", "Height"],
  ["spread", "Canopy width"],
  ["trunkWidth", "Trunk thickness"],
  ["lean", "Lean"],
  ["fullness", "Foliage density"],
  ["needleLength", "Leaf length"],
  ["barkTexture", "Bark texture"],
  ["deadwood", "Deadwood thickness"],
];
const storageKey = "juniper-workbench-v1";

type NumberControlProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
};

function NumberInput({
  label,
  value,
  min,
  max,
  step = 0.01,
  disabled = false,
  onChange,
}: NumberControlProps) {
  const [draft, setDraft] = useState(String(Number(value.toFixed(3))));
  useEffect(() => setDraft(String(Number(value.toFixed(3)))), [value]);
  return (
    <input
      aria-label={label}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = Number(draft);
        if (
          draft !== "" &&
          Number.isFinite(next) &&
          next >= min &&
          next <= max
        ) {
          if (next !== Number(value.toFixed(3))) onChange(next);
        } else setDraft(String(Number(value.toFixed(3))));
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}

function Range({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  disabled = false,
}: NumberControlProps) {
  const id = useId();
  return (
    <div className={styles.range}>
      <label htmlFor={id}>{label}</label>
      <NumberInput
        label={`${label} value`}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={onChange}
        disabled={disabled}
      />
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function TreePreview({
  tree,
  selected,
  onSelect,
  mode,
  zoom,
  focus,
  hint = "Click a branch to inspect",
}: {
  tree: BonsaiTree;
  selected: string;
  onSelect: (id: string) => void;
  mode: string;
  zoom: number;
  focus: boolean;
  hint?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useMemo(() => buildTreeDrawing(tree), [tree]);
  const branches = useMemo(() => resolveGardenTree(tree), [tree]);
  const bounds = useMemo(() => treeDrawingBounds(drawing), [drawing]);
  const chosen = branches.find((branch) => branch.id === selected);
  const center =
    chosen && focus
      ? branchPoint(chosen, 0.5)
      : { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  const width = (bounds.width + 80) / zoom;
  const height = (bounds.height + 80) / zoom;
  const viewBox = `${center.x - width / 2} ${center.y - height / 2} ${width} ${height}`;
  const [paintError, setPaintError] = useState(false);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const ratio = Math.min(3, 4096 / bounds.width, 4096 / bounds.height);
    surface.width = Math.ceil(bounds.width * ratio);
    surface.height = Math.ceil(bounds.height * ratio);
    const ctx = surface.getContext("2d");
    if (!ctx) {
      setPaintError(true);
      return;
    }
    ctx.scale(ratio, ratio);
    ctx.translate(-bounds.x, -bounds.y);
    paintTree(
      ctx,
      mode === "wood" || mode === "skeleton"
        ? { ...drawing, sprays: [] }
        : drawing,
    );
  }, [drawing, bounds, mode]);
  return (
    <div className={styles.stage}>
      {paintError && (
        <p role="alert">
          The tree preview needs canvas support in your browser.
        </p>
      )}
      <svg
        viewBox={viewBox}
        className={styles.preview}
        aria-label="Interactive juniper preview"
        data-preview-branches={branches.length}
        data-preview-sprays={drawing.sprays.length}
      >
        <foreignObject
          x={bounds.x}
          y={bounds.y}
          width={bounds.width}
          height={bounds.height}
          style={{
            pointerEvents: "none",
            opacity: mode === "skeleton" ? 0.12 : 1,
          }}
        >
          <canvas
            ref={canvas}
            style={{ width: bounds.width, height: bounds.height }}
            aria-hidden="true"
          />
        </foreignObject>
        {branches.map((branch) => {
          const path = Array.from({ length: 31 }, (_, i) => {
            const p = branchPoint(branch, i / 30);
            return `${i ? "L" : "M"}${drawingNumber(p.x)} ${drawingNumber(p.y)}`;
          }).join(" ");
          return (
            <g key={branch.id}>
              <path
                d={path}
                fill="none"
                stroke={
                  branch.id === selected
                    ? "#a84e2f"
                    : mode === "skeleton"
                      ? "#4e675c"
                      : "none"
                }
                strokeWidth={branch.id === selected ? 1.5 : 0.65}
              />
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={Math.max(5 / zoom, branch.radius * 2)}
                onClick={() => onSelect(branch.id)}
                className={styles.hit}
                aria-hidden="true"
              />
              {(mode === "skeleton" || selected === branch.id) && (
                <circle
                  cx={drawingNumber(branch.end.x)}
                  cy={drawingNumber(branch.end.y)}
                  r={selected === branch.id ? 2.2 : 0.9}
                  fill={selected === branch.id ? "#a84e2f" : "#4e675c"}
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className={styles.stageNote}>
        <span>
          {mode === "skeleton"
            ? "Branch connections"
            : mode === "wood"
              ? "Wood study"
              : "Living tree"}
        </span>
        <span>{hint}</span>
      </div>
    </div>
  );
}

export default function TreePlayground() {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => ({
    past: [],
    present: createGardenTree(),
    future: [],
  }));
  const tree = history.present;
  const [selected, setSelected] = useState("low-left");
  const branch =
    tree.branches.find((branch) => branch.id === selected) ?? tree.branches[0];
  const [tab, setTab] = useState<"tree" | "branch" | "object">("tree");
  const [mode, setMode] = useState("foliage");
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(false);
  const [seed, setSeed] = useState(17);
  const [form, setForm] = useState<string>("reference");
  const [density, setDensity] = useState(0.9);
  const [spread, setSpread] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [filter, setFilter] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const didLoad = useRef(false);
  const config = { ...defaultTreeConfiguration, ...tree.configuration };
  const children = tree.branches.filter(
    (child) => child.parentId === branch.id,
  );
  const json = useMemo(() => exportSpecimen(tree), [tree]);

  useEffect(() => {
    if (didLoad.current) return;
    didLoad.current = true;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const restored = importSpecimen(saved);
        dispatch({ type: "replace", tree: restored });
        const study = juniperStudies.find((study) =>
          restored.id.startsWith(`study-${study.id}-`),
        );
        if (study) {
          setForm(`study:${study.id}`);
          const savedSeed = Number(
            restored.id.slice(`study-${study.id}-`.length),
          );
          if (Number.isSafeInteger(savedSeed)) setSeed(savedSeed);
        }
        setMessage("Restored your last tree from this browser.");
      }
      const params = new URLSearchParams(window.location.search);
      const studyId = params.get("study");
      if (studyId) {
        const nextSeed = Number(params.get("seed") ?? 17);
        const specimen = createJuniperStudy(studyId, nextSeed);
        dispatch({ type: "replace", tree: specimen });
        setForm(`study:${studyId}`);
        setSeed(nextSeed);
        setSelected("limb-1");
        setMessage(
          "Loaded a new juniper study. Undo returns to your previous tree.",
        );
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch {
      setError(
        "The saved tree could not be restored. You can import a JSON file or start here.",
      );
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, json);
      setSaved(true);
    } catch {
      setSaved(false);
      setError(
        "Browser storage is unavailable. Export JSON to keep this tree.",
      );
    }
  }, [json, loaded]);

  function replace(next: BonsaiTree) {
    dispatch({ type: "replace", tree: next });
    setError("");
    setMessage("");
  }
  function attempt(action: () => BonsaiTree) {
    try {
      replace(action());
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to update this tree.",
      );
    }
  }
  function command(command: TreeCommand) {
    const result = applyTreeCommand(tree, command);
    if (result.ok) replace(result.tree);
    else setError(result.error);
  }
  function configure(changes: Partial<TreeConfiguration>) {
    command({ type: "configure", changes });
  }
  function edit(changes: Parameters<typeof editPlaygroundBranch>[2]) {
    attempt(() => editPlaygroundBranch(tree, branch.id, changes));
  }
  function select(id: string) {
    setSelected(id);
    setTab("branch");
  }
  function generate(nextSeed = seed) {
    attempt(() => {
      if (form.startsWith("study:")) {
        const specimen = createJuniperStudy(form.slice(6), nextSeed);
        return {
          ...specimen,
          configuration: {
            ...defaultTreeConfiguration,
            ...specimen.configuration,
            fullness: density / 0.9,
            spread,
          },
        };
      }
      return createGardenTree({
        seed: nextSeed,
        form: form as TreeForm,
        density,
        spread,
      });
    });
    setSeed(nextSeed);
    setFocus(false);
    setZoom(1);
    setSelected(form.startsWith("study:") ? "limb-1" : "low-left");
    setMessage(
      "Generated a fresh tree. Undo returns to your previous specimen.",
    );
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "juniper-tree.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Exported the complete tree object.");
  }

  return (
    <main className={styles.workbench}>
      <header className={styles.header}>
        <div>
          <Link href="/" className={styles.back}>
            ← Garden
          </Link>
          <Link
            href="/experiments/tree-playground/studies"
            className={styles.back}
            style={{ marginLeft: 20 }}
          >
            Compare five new trees ↗
          </Link>
          <Link
            className={styles.back}
            href="/experiments/tree-playground/growth"
          >
            Natural growth lab ↗
          </Link>
          <h1>
            Juniper workbench<span>Natural form, under study.</span>
          </h1>
        </div>
        <div className={styles.actions}>
          <button
            disabled={!history.past.length}
            onClick={() => dispatch({ type: "undo" })}
          >
            Undo
          </button>
          <button
            disabled={!history.future.length}
            onClick={() => dispatch({ type: "redo" })}
          >
            Redo
          </button>
          <button onClick={() => fileInput.current?.click()}>
            Import JSON
          </button>
          <button className={styles.primary} onClick={download}>
            Export tree ↗
          </button>
          <input
            ref={fileInput}
            className={styles.hidden}
            aria-label="Import tree JSON"
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 1_000_000)
                  throw new Error("Choose a tree JSON file smaller than 1 MB.");
                replace(importSpecimen(await file.text()));
                setFocus(false);
                setZoom(1);
                setMessage(`Imported ${file.name}.`);
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : "Unable to import this file.",
                );
              }
              e.target.value = "";
            }}
          />
        </div>
      </header>
      <div className={styles.workspace}>
        <section className={styles.viewer} aria-label="Tree preview">
          <div className={styles.viewToolbar}>
            <div className={styles.segment} aria-label="Preview layers">
              {[
                ["foliage", "Foliage"],
                ["wood", "Wood"],
                ["skeleton", "Structure"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className={styles.zoom}>
              <button
                aria-label="Zoom out"
                disabled={zoom <= 0.5}
                onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
              >
                −
              </button>
              <output>{Math.round(zoom * 100)}%</output>
              <button
                aria-label="Zoom in"
                disabled={zoom >= 4}
                onClick={() => setZoom(Math.min(4, zoom + 0.25))}
              >
                +
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setFocus(false);
                }}
              >
                Fit tree
              </button>
            </div>
          </div>
          {loaded ? (
            <TreePreview
              tree={tree}
              selected={branch.id}
              onSelect={select}
              mode={mode}
              zoom={zoom}
              focus={focus}
            />
          ) : (
            <div className={styles.stage} aria-label="Loading tree preview" />
          )}
          <div className={styles.specimenStrip}>
            <span>
              <strong>{tree.branches.length}</strong> branches
            </span>
            <span>
              <strong>
                {tree.branches.filter((b) => b.foliage > 0).length}
              </strong>{" "}
              leafy branches
            </span>
            <span>
              {juniperStudies.find((study) =>
                tree.id.startsWith(`study-${study.id}-`),
              )?.name ?? `${tree.form ?? "reference"} formation`}
            </span>
            <span className={styles.saved}>
              {!loaded
                ? "Loading specimen…"
                : saved
                  ? "Saved in this browser"
                  : "Export to keep this tree"}
            </span>
          </div>
        </section>
        <aside className={styles.inspector} aria-label="Tree controls">
          <nav className={styles.tabs} aria-label="Inspector">
            {[
              ["tree", "Whole tree"],
              ["branch", "Branch"],
              ["object", "Object"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={tab === value}
                onClick={() => setTab(value as typeof tab)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className={styles.controls}>
            {tab === "tree" && (
              <>
                <section className={styles.section}>
                  <h2>Starting formation</h2>
                  <p>
                    Create a fresh specimen, then adjust its proportions and
                    individual branches below.
                  </p>
                  <label className={styles.field}>
                    Starting form
                    <select
                      value={form}
                      onChange={(e) => setForm(e.target.value)}
                    >
                      <optgroup label="New juniper studies">
                        {juniperStudies.map((study) => (
                          <option key={study.id} value={`study:${study.id}`}>
                            {study.name}
                          </option>
                        ))}
                      </optgroup>
                      <option value="reference">
                        Earlier natural reference
                      </option>
                      <option value="upright">Upright study</option>
                      <option value="windswept">Windswept study</option>
                      <option value="cascade">Cascade study</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    Seed
                    <input
                      type="number"
                      value={seed}
                      min={0}
                      max={65520}
                      step={1}
                      onChange={(e) => {
                        if (e.target.value !== "" && e.target.validity.valid)
                          setSeed(Number(e.target.value));
                      }}
                    />
                  </label>
                  <Range
                    label="Initial foliage"
                    value={density}
                    min={0}
                    max={1}
                    onChange={setDensity}
                  />
                  <Range
                    label="Branch spread"
                    value={spread}
                    min={0.7}
                    max={1.2}
                    onChange={setSpread}
                  />
                  <div className={styles.buttonRow}>
                    <button
                      className={styles.primary}
                      onClick={() => generate()}
                    >
                      Generate tree
                    </button>
                    <button onClick={() => generate((seed + 1) % 65521)}>
                      Next seed ↗
                    </button>
                  </div>
                  <p className={styles.note}>
                    Seeds vary the existing branch family. Generate replaces the
                    specimen; Undo brings it back.
                  </p>
                </section>
                <section className={styles.section}>
                  <h2>Proportions & foliage</h2>
                  <p>Changes apply live to the current tree.</p>
                  {settings.map(([key, label]) => (
                    <Range
                      key={key}
                      label={label}
                      value={config[key]}
                      min={configurationRanges[key][0]}
                      max={configurationRanges[key][1]}
                      step={key === "lean" ? 1 : 0.01}
                      onChange={(value) => configure({ [key]: value })}
                    />
                  ))}
                  <label className={styles.colorField}>
                    Foliage color
                    <input
                      type="color"
                      value={config.foliageColor}
                      onChange={(e) =>
                        configure({ foliageColor: e.target.value })
                      }
                    />
                    <code>{config.foliageColor}</code>
                  </label>
                  <button onClick={() => configure(defaultTreeConfiguration)}>
                    Reset proportions
                  </button>
                </section>
              </>
            )}
            {tab === "branch" && (
              <>
                <section className={styles.section}>
                  <h2>Branch inspector</h2>
                  <p>Select wood in the preview, or choose any branch here.</p>
                  <label className={styles.field}>
                    Find a branch
                    <input
                      type="search"
                      placeholder="Name or branch ID"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  </label>
                  <label className={styles.field}>
                    Selected branch
                    <select
                      value={branch.id}
                      onChange={(e) => setSelected(e.target.value)}
                    >
                      {tree.branches
                        .filter(
                          (b) =>
                            b.id === branch.id ||
                            `${b.name} ${b.id}`
                              .toLowerCase()
                              .includes(filter.toLowerCase()),
                        )
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <div className={styles.branchMeta}>
                    <code>{branch.id}</code>
                    <span>
                      {branch.role ?? "branch"} · {branch.wood ?? "living"}
                    </span>
                  </div>
                  <div className={styles.buttonRow}>
                    <button
                      onClick={() => {
                        setFocus(!focus);
                        if (!focus) setZoom(2);
                      }}
                      aria-pressed={focus}
                    >
                      Focus branch
                    </button>
                    {branch.parentId && (
                      <button onClick={() => select(branch.parentId!)}>
                        ↑ Parent
                      </button>
                    )}
                  </div>
                  {children.length > 0 && (
                    <details>
                      <summary>{children.length} child branches</summary>
                      <div className={styles.children}>
                        {children.map((child) => (
                          <button
                            key={child.id}
                            onClick={() => select(child.id)}
                          >
                            {child.name} →
                          </button>
                        ))}
                      </div>
                    </details>
                  )}
                </section>
                <section className={styles.section}>
                  <h2>Natural geometry</h2>
                  <Range
                    label="Branch length"
                    value={branch.length}
                    min={1}
                    max={400}
                    step={0.1}
                    onChange={(length) => edit({ length })}
                  />
                  <Range
                    label="Branch thickness"
                    value={branch.radius}
                    min={0.1}
                    max={40}
                    step={0.1}
                    onChange={(radius) => edit({ radius })}
                  />
                  <Range
                    label="Branch angle"
                    value={branch.angle}
                    min={-180}
                    max={180}
                    step={1}
                    onChange={(angle) => edit({ angle })}
                  />
                  <Range
                    label="Parent attachment"
                    value={branch.attachment}
                    min={0}
                    max={1}
                    disabled={!branch.parentId || branch.role === "trunk"}
                    onChange={(attachment) => edit({ attachment })}
                  />
                  <Range
                    label="Branch foliage"
                    value={branch.foliage}
                    min={0}
                    max={1}
                    onChange={(foliage) => edit({ foliage })}
                  />
                  <label className={styles.field}>
                    Wood type
                    <select
                      value={branch.wood ?? "living"}
                      onChange={(e) =>
                        edit({ wood: e.target.value as "living" | "deadwood" })
                      }
                    >
                      <option value="living">Living wood</option>
                      <option value="deadwood">Deadwood</option>
                    </select>
                  </label>
                  <div className={styles.buttonRow}>
                    <button
                      disabled={tree.branches.length >= 256}
                      onClick={() => {
                        try {
                          const next = addPlaygroundBranch(tree, branch.id);
                          replace(next);
                          select(next.branches.at(-1)!.id);
                        } catch (error) {
                          setError(
                            error instanceof Error
                              ? error.message
                              : "Unable to add a shoot.",
                          );
                        }
                      }}
                    >
                      + Add shoot
                    </button>
                    <button
                      disabled={
                        !branch.parentId ||
                        branch.role === "trunk" ||
                        branch.role === "root"
                      }
                      onClick={() =>
                        command({ type: "prune", branchId: branch.id })
                      }
                    >
                      Prune branch
                    </button>
                  </div>
                </section>
                <section className={styles.section}>
                  <details>
                    <summary>
                      Branch path · {branch.profile?.length ?? 0} points
                    </summary>
                    <p>
                      Local coordinates relative to branch length. The first
                      point stays at the branch origin.
                    </p>
                    {branch.profile ? (
                      <div className={styles.pointList}>
                        {branch.profile.map((point, index) => (
                          <div key={`${branch.id}-${index}`}>
                            <span>
                              {index === 0 ? "Origin" : `Point ${index}`}
                            </span>
                            {(["x", "y"] as const).map((axis) => (
                              <label key={axis}>
                                {axis}
                                <NumberInput
                                  label={`Point ${index} ${axis}`}
                                  min={-3}
                                  max={3}
                                  step={0.01}
                                  value={point[axis]}
                                  disabled={index === 0}
                                  onChange={(value) =>
                                    edit({
                                      profile: branch.profile!.map((p, i) =>
                                        i === index
                                          ? { ...p, [axis]: value }
                                          : p,
                                      ),
                                    })
                                  }
                                />
                              </label>
                            ))}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p>
                        This branch uses a simple curve. Add a shoot for a path
                        with editable points.
                      </p>
                    )}
                  </details>
                </section>
                <section className={styles.section}>
                  <details>
                    <summary>
                      Leaf sprays · {branch.foliageProfile?.length ?? 0}{" "}
                      authored
                    </summary>
                    <p>
                      Place and shape each foliage cluster along this branch.
                    </p>
                    {branch.foliageProfile?.map((cluster, index) => {
                      const patch = (changes: Partial<typeof cluster>) =>
                        edit({
                          foliageProfile: branch.foliageProfile!.map((c, i) =>
                            i === index ? { ...c, ...changes } : c,
                          ),
                        });
                      return (
                        <details
                          key={`${branch.id}-${index}`}
                          className={styles.cluster}
                        >
                          <summary>Spray {index + 1}</summary>
                          <Range
                            label={`Spray ${index + 1} position`}
                            value={cluster.at}
                            min={0}
                            max={1}
                            onChange={(at) => patch({ at })}
                          />
                          <Range
                            label={`Spray ${index + 1} angle`}
                            value={cluster.angle}
                            min={-180}
                            max={180}
                            step={1}
                            onChange={(angle) => patch({ angle })}
                          />
                          <Range
                            label={`Spray ${index + 1} length`}
                            value={cluster.length}
                            min={1}
                            max={40}
                            step={0.1}
                            onChange={(length) => patch({ length })}
                          />
                          <label className={styles.field}>
                            Leaf form
                            <select
                              value={cluster.leafForm ?? "scale"}
                              onChange={(e) =>
                                patch({
                                  leafForm: e.target.value as "awl" | "scale",
                                })
                              }
                            >
                              <option value="awl">Pointed / awl</option>
                              <option value="scale">Scale</option>
                            </select>
                          </label>
                          <label className={styles.field}>
                            Spray shape
                            <select
                              value={cluster.shape}
                              onChange={(e) =>
                                patch({
                                  shape: e.target.value as typeof cluster.shape,
                                })
                              }
                            >
                              {["open", "crest", "swept", "drooping"].map(
                                (shape) => (
                                  <option key={shape}>{shape}</option>
                                ),
                              )}
                            </select>
                          </label>
                        </details>
                      );
                    })}
                    {!branch.foliageProfile && (
                      <p>
                        This branch uses generated foliage. Density and leaf
                        length still apply.
                      </p>
                    )}
                  </details>
                </section>
                <section className={styles.section}>
                  <details>
                    <summary>Wiring study</summary>
                    <p>
                      Explore the current bending behavior on top of the natural
                      shape. This is an early model of training.
                    </p>
                    <button
                      onClick={() =>
                        command({
                          type: branch.wired ? "unwire" : "wire",
                          branchId: branch.id,
                        })
                      }
                    >
                      {branch.wired ? "Remove wire" : "Wrap wire"}
                    </button>
                    <Range
                      label="Wired bend"
                      value={branch.bend}
                      min={-80}
                      max={80}
                      step={1}
                      disabled={!branch.wired}
                      onChange={(degrees) =>
                        command({ type: "bend", branchId: branch.id, degrees })
                      }
                    />
                  </details>
                </section>
              </>
            )}
            {tab === "object" && (
              <section className={styles.section}>
                <h2>The tree object</h2>
                <p>
                  The full specimen: branch connections, local paths, foliage,
                  proportions, and wiring. Export this object to keep or reuse
                  the result.
                </p>
                <dl className={styles.objectMeta}>
                  <dt>Species</dt>
                  <dd>{tree.species}</dd>
                  <dt>Version</dt>
                  <dd>{tree.version}</dd>
                  <dt>Branches</dt>
                  <dd>{tree.branches.length} / 256</dd>
                  <dt>Selected</dt>
                  <dd>{branch.id}</dd>
                </dl>
                <details open>
                  <summary>Selected branch JSON</summary>
                  <pre>{JSON.stringify(branch, null, 2)}</pre>
                </details>
                <details>
                  <summary>Complete tree JSON</summary>
                  <pre>{json}</pre>
                </details>
                <button className={styles.primary} onClick={download}>
                  Export tree ↗
                </button>
              </section>
            )}
          </div>
        </aside>
      </div>
      <footer className={styles.footer}>
        <span role={error ? "alert" : "status"}>
          {error ||
            message ||
            "Your edits stay in this workbench. Export a specimen when you like its form."}
        </span>
        <span>Juniper / formation study</span>
      </footer>
    </main>
  );
}

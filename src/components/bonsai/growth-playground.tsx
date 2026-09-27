"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  canopyEnvironment,
  createPlant,
  growPlant,
  serializePlant,
  uniformEnvironment,
} from "@/lib/plant-growth";
import type { Plant, SpeciesProfile } from "@/lib/plant-growth";
import { readPlantFile } from "./growth-session";
import { growthDrawing, growthDrawingBounds } from "./growth-drawing";
import { plantStudies, studyForProfile } from "@/lib/plant-growth/profiles";
import { buildTreeDrawing, createGardenTree } from "./procedural-tree";
import { paintTree } from "./tree-painter";
import styles from "./tree-playground.module.css";

function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className={styles.range}>
      <span>{label}</span>
      <output>{Number(value.toFixed(2))}</output>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export default function GrowthPlayground({
  initialPlant,
}: {
  initialPlant: Plant;
}) {
  const [plant, setPlant] = useState<Plant>(initialPlant);
  const study = studyForProfile(plant.profile);
  const [seed, setSeed] = useState(initialPlant.seed);
  const [light, setLight] = useState(1);
  const [water, setWater] = useState(0.8);
  const [temperature, setTemperature] = useState(22);
  const [sun, setSun] = useState(0);
  const [shade, setShade] = useState(true);
  const [azimuth, setAzimuth] = useState(0);
  const [mode, setMode] = useState("wood");
  const [reference, setReference] = useState(false);
  const [selected, setSelected] = useState("s0");
  const [message, setMessage] = useState("");
  const operation = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const environment = useMemo(() => {
    const background = uniformEnvironment({
      light,
      water,
      temperatureC: temperature,
      lightDirection: {
        x: Math.sin((sun * Math.PI) / 180),
        y: Math.cos((sun * Math.PI) / 180),
        z: 0,
      },
    });
    return shade ? canopyEnvironment(background) : background;
  }, [light, water, temperature, sun, shade]);
  const drawing = useMemo(() => {
    const result = reference
      ? { ...buildTreeDrawing(createGardenTree()), leaves: [] }
      : growthDrawing(plant, {
          azimuth: (azimuth * Math.PI) / 180,
          foliage: mode === "foliage",
          leafStyle: study?.foliage ?? "scale",
        });
    return mode === "foliage" ? result : { ...result, sprays: [] };
  }, [plant, azimuth, mode, reference, study]);
  const bounds = useMemo(() => growthDrawingBounds(drawing), [drawing]);
  const segment =
    plant.segments.find((s) => s.id === selected) ?? plant.segments[0];
  const latestRecord = plant.history.at(-1);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const ratio = Math.min(2, 3000 / Math.max(bounds.width, bounds.height));
    surface.width = Math.ceil(bounds.width * ratio);
    surface.height = Math.ceil(bounds.height * ratio);
    const context = surface.getContext("2d");
    if (!context) {
      setMessage("The preview needs canvas support.");
      return;
    }
    context.scale(ratio, ratio);
    context.translate(-bounds.x, -bounds.y);
    paintTree(context, drawing);
  }, [drawing, bounds]);
  const reset = (
    profile: SpeciesProfile = plant.profile,
    steps = 0,
    nextSeed = seed,
  ) => {
    operation.current++;
    setPlant(
      growPlant(createPlant({ seed: nextSeed, profile }), environment, steps),
    );
    setSelected("s0");
    setReference(false);
    setMessage(
      steps
        ? "Regrown from the seedling with the current environment."
        : "Reset to one seedling. Environment settings are retained.",
    );
  };
  const advance = (steps: number) => {
    operation.current++;
    setPlant((current) =>
      growPlant(current, environment, Math.min(steps, 1000 - current.step)),
    );
    setReference(false);
    setMessage("");
  };
  return (
    <main className={styles.workbench}>
      <header className={styles.header}>
        <div>
          <Link className={styles.back} href="/experiments/tree-playground">
            ← Juniper workbench
          </Link>
          <h1>
            Natural growth{" "}
            <span>{study?.name ?? "Custom plant"} · exploratory model</span>
          </h1>
        </div>
        <div className={styles.actions}>
          <Link href="/experiments/tree-playground/growth">Open developmental model →</Link>
          <button onClick={() => file.current?.click()}>Load plant</button>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([serializePlant(plant)], { type: "application/json" }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = `${study?.key ?? "plant"}-${plant.seed}-step-${plant.step}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Save plant
          </button>
          <button onClick={() => reset()}>Reset to seedling</button>
          <button
            className={styles.primary}
            disabled={plant.status !== "growing" || plant.step >= 1000}
            onClick={() => advance(10)}
          >
            Grow 10 intervals
          </button>
        </div>
        <input
          className={styles.hidden}
          ref={file}
          type="file"
          accept="application/json,.json"
          aria-label="Load plant snapshot"
          onChange={async (e) => {
            const upload = e.target.files?.[0];
            if (!upload) return;
            e.target.value = "";
            const request = ++operation.current;
            try {
              const restored = await readPlantFile(
                upload,
                () => request === operation.current,
              );
              if (!restored) return;
              setPlant(restored);
              setSeed(restored.seed);
              setSelected("s0");
              setReference(false);
              setMessage(
                "Plant restored. Future growth uses the environment controls below.",
              );
            } catch (error) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Could not load this plant.",
              );
            }
          }}
        />
      </header>
      <div className={styles.workspace}>
        <section className={styles.viewer} aria-label="Growth preview">
          <div className={styles.viewToolbar}>
            <div className={styles.segment}>
              {["wood", "foliage", "skeleton"].map((value) => (
                <button
                  key={value}
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                >
                  {value === "wood"
                    ? "Wood"
                    : value === "foliage"
                      ? "Foliage"
                      : "Skeleton"}
                </button>
              ))}
            </div>
            <button
              aria-pressed={reference}
              onClick={() => setReference((value) => !value)}
            >
              {reference ? "Show grown plant" : "Compare garden reference"}
            </button>
          </div>
          <div className={styles.stage}>
            <svg
              className={styles.preview}
              viewBox={`${bounds.x - 20} ${bounds.y - 20} ${bounds.width + 40} ${bounds.height + 40}`}
              aria-label={
                reference
                  ? "Authored garden reference"
                  : "Plant grown from seedling"
              }
              data-growth-step={plant.step}
              data-segment-count={plant.segments.length}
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
              {drawing.leaves.map((leaf) => (
                <g key={leaf.id} pointerEvents="none">
                  <path
                    d={`M ${leaf.outline[0].x} ${leaf.outline[0].y} Q ${leaf.outline[1].x} ${leaf.outline[1].y} ${leaf.outline[2].x} ${leaf.outline[2].y} Q ${leaf.outline[3].x} ${leaf.outline[3].y} ${leaf.outline[0].x} ${leaf.outline[0].y} Z`}
                    fill={["#4e6750", "#617951", "#7d8b60"][leaf.tone]}
                    stroke="#455940"
                    strokeWidth={0.4}
                  />
                  <polyline
                    points={leaf.vein.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill="none"
                    stroke="#a1ac7f"
                    strokeWidth={0.4}
                  />
                </g>
              ))}
              {!reference &&
                drawing.wood.map((wood) => {
                  const points = wood.center
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ");
                  return (
                    <g key={wood.id}>
                      <polyline
                        points={points}
                        fill="none"
                        stroke={
                          wood.id === segment.id
                            ? "#a84e2f"
                            : mode === "skeleton"
                              ? "#4e675c"
                              : "transparent"
                        }
                        strokeWidth={wood.id === segment.id ? 2 : 1}
                      />
                      <polyline
                        points={points}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={8}
                        onClick={() => setSelected(wood.id)}
                        className={styles.hit}
                      />
                    </g>
                  );
                })}
            </svg>
            <div className={styles.stageNote}>
              <span>
                {reference
                  ? "Authored reference"
                  : `Seed ${plant.seed} · interval ${plant.step}`}
              </span>
              <span>View fitted to plant</span>
            </div>
          </div>
          <div className={styles.specimenStrip} aria-live="polite">
            {reference && <span>Grown plant:</span>}
            <span>
              <strong>{plant.segments.length}</strong> segments
            </span>
            <span>
              <strong>{plant.axes.length}</strong> axes
            </span>
            <span>
              <strong>
                {plant.buds.filter((b) => b.state === "dormant").length}
              </strong>{" "}
              dormant buds
            </span>
            <span>
              <strong>
                {(
                  Math.max(...plant.segments.map((s) => s.end.y)) * 100
                ).toFixed(1)}{" "}
                cm
              </strong>{" "}
              tall
            </span>
          </div>
        </section>
        <aside className={styles.inspector}>
          <div className={styles.controls}>
            <section className={styles.section}>
              <h2>Choose a growth study</h2>
              <label className={styles.field}>
                Plant study
                <select
                  value={study?.key ?? "custom"}
                  onChange={(e) => {
                    const next = plantStudies.find(
                      (item) => item.key === e.target.value,
                    );
                    if (next) reset(next.profile, 25);
                  }}
                >
                  {!study && (
                    <option value="custom">Imported custom profile</option>
                  )}
                  {plantStudies.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Switching regrows 25 intervals with the same seed and
                environment. Equal intervals do not mean equal biological age.
                Views fit each plant separately.
              </p>
              {study && (
                <>
                  <p>
                    <em>{study.scientificName}</em>
                  </p>
                  <p>
                    <strong>Observed habit.</strong> {study.observation}{" "}
                    <a href={study.source} target="_blank" rel="noreferrer">
                      Botanical reference ↗
                    </a>
                  </p>
                  <p>
                    <strong>Rules to test.</strong> {study.hypothesis}
                  </p>
                </>
              )}
              <p>
                All three are uncalibrated structural hypotheses. Foliage is
                schematic; roots, reproduction and mature-tree mechanics are not
                simulated.
              </p>
            </section>
            <section className={styles.section}>
              <h2>A history, grown</h2>
              <p>
                New wood extends from buds. Each interval samples the
                environment and allocates a simple growth budget. Intervals are
                not years.
              </p>
              <div className={styles.buttonRow}>
                <button
                  disabled={plant.status !== "growing" || plant.step >= 1000}
                  onClick={() => advance(1)}
                >
                  Grow 1 interval
                </button>
                <button onClick={() => reset(plant.profile, 25)}>
                  Regrow 25 intervals
                </button>
              </div>
              {(plant.profile.restLength ?? 0) > 0 && (
                <p role="status">
                  Next interval:{" "}
                  {plant.step %
                    ((plant.profile.flushLength ?? 1) +
                      (plant.profile.restLength ?? 0)) <
                  (plant.profile.flushLength ?? 1)
                    ? "extension window"
                    : "rest window (no new shoots)"}
                  .
                </p>
              )}
              {plant.status !== "growing" && (
                <p role="status">
                  {plant.status === "capacity" ? "Segment" : "Recorded history"}{" "}
                  capacity reached. This is a computational limit; reset to
                  explore another individual.
                </p>
              )}
              <label className={styles.field}>
                Individual seed
                <input
                  type="number"
                  step="1"
                  value={seed}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    if (Number.isSafeInteger(value)) setSeed(value);
                  }}
                />
              </label>
              <div className={styles.buttonRow}>
                <button onClick={() => reset(plant.profile, 25)}>
                  Grow this seed
                </button>
                <button
                  onClick={() => {
                    const next =
                      seed === Number.MAX_SAFE_INTEGER ? 0 : seed + 1;
                    setSeed(next);
                    reset(plant.profile, 25, next);
                  }}
                >
                  Next individual
                </button>
              </div>
              <Slider
                label="View rotation (degrees)"
                value={azimuth}
                min={-180}
                max={180}
                step={5}
                onChange={setAzimuth}
              />
            </section>
            <section className={styles.section}>
              <h2>Environment</h2>
              <p>
                Changes affect the next growth intervals. Light is average
                exposure over an interval; direction points toward the brighter
                sky.
              </p>
              <Slider
                label="Available light"
                value={light}
                min={0}
                max={1}
                onChange={setLight}
              />
              <Slider
                label="Available water"
                value={water}
                min={0}
                max={1}
                onChange={setWater}
              />
              <Slider
                label="Temperature (°C)"
                value={temperature}
                min={-10}
                max={45}
                step={1}
                onChange={setTemperature}
              />
              <Slider
                label="Light direction (degrees)"
                value={sun}
                min={-80}
                max={80}
                step={5}
                onChange={setSun}
              />
              <label>
                <input
                  type="checkbox"
                  checked={shade}
                  onChange={(e) => setShade(e.target.checked)}
                />{" "}
                Approximate canopy shade
              </label>
            </section>
            <section className={styles.section}>
              <h2>Growth hypothesis</h2>
              <p>
                Exploratory parameters, not measured species coefficients.
                Changing one regrows the individual for 25 intervals.
              </p>
              {(
                [
                  ["branchingProbability", "Lateral bud activation"],
                  ["apicalControl", "Apical control"],
                  ["tortuosity", "Directional variation"],
                ] as const
              ).map(([key, label]) => (
                <Slider
                  key={key}
                  label={label}
                  value={plant.profile[key]}
                  min={0}
                  max={1}
                  onChange={(value) =>
                    reset({ ...plant.profile, [key]: value }, 25)
                  }
                />
              ))}
            </section>
            <section className={styles.section}>
              <h2>Inspect the structure</h2>
              <details>
                <summary>Growth profile rules</summary>
                <pre>{JSON.stringify(plant.profile, null, 2)}</pre>
              </details>
              <label className={styles.field}>
                Segment
                <select
                  value={segment.id}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {plant.segments.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.id} · {s.axisId} · born {s.bornStep}
                    </option>
                  ))}
                </select>
              </label>
              <pre>{JSON.stringify(segment, null, 2)}</pre>
              <details>
                <summary>Latest growth record</summary>
                <pre>
                  {JSON.stringify(
                    latestRecord
                      ? {
                          ...latestRecord,
                          samples: latestRecord.samples.filter(
                            (s) => s.segmentId === segment.id,
                          ),
                        }
                      : { step: 0, message: "Initial seedling" },
                    null,
                    2,
                  )}
                </pre>
                <p>
                  Environment samples shown for the selected segment. Saved
                  plants contain the full history.
                </p>
              </details>
            </section>
          </div>
        </aside>
      </div>
      <footer className={styles.footer}>
        <span role="status">
          {message || "3D structure · 2D projection · natural, unwired growth"}
        </span>
        <span>Biological calibration remains open</span>
      </footer>
    </main>
  );
}

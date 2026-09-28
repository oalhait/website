"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { Conditions } from "@/lib/plant-growth";
import {
  createDevelopmentPlant,
  growDevelopmentPlant,
  developmentDrawingPlant,
  summarizeDevelopmentPlant,
  serializeDevelopmentPlant,
  deserializeDevelopmentPlant,
  maxDevelopmentSteps,
  developmentParameters,
} from "@/lib/plant-growth/development";
import type { DevelopmentPlant } from "@/lib/plant-growth/development";
import { ensembleView } from "./development-view";
import DevelopmentSketch from "./development-sketch";
import styles from "./tree-playground.module.css";
import lab from "./development-playground.module.css";

export default function DevelopmentPlayground({
  initialPlants,
}: {
  initialPlants: DevelopmentPlant[];
}) {
  const [cohort, setCohort] = useState(initialPlants);
  const [plant, setPlant] = useState(initialPlants[0]);
  const [seed, setSeed] = useState(initialPlants[0].seed);
  const [light, setLight] = useState(1);
  const [water, setWater] = useState(0.8);
  const [temperature, setTemperature] = useState(22);
  const [sun, setSun] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [selectedAxis, setSelectedAxis] = useState("a0");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const operation = useRef(0);
  const conditions: Partial<Conditions> = {
    light,
    water,
    temperatureC: temperature,
    lightDirection: {
      x: Math.sin((sun * Math.PI) / 180),
      y: Math.cos((sun * Math.PI) / 180),
      z: 0,
    },
  };
  const view = useMemo(
    () =>
      ensembleView(
        [developmentDrawingPlant(plant)],
        (rotation * Math.PI) / 180,
      ),
    [plant, rotation],
  );
  const comparison = useMemo(
    () =>
      ensembleView(
        cohort.map(developmentDrawingPlant),
        (rotation * Math.PI) / 180,
      ),
    [cohort, rotation],
  );
  const metrics = summarizeDevelopmentPlant(plant);
  const axis =
    plant.axes.find((item) => item.id === selectedAxis) ?? plant.axes[0];
  const replace = (next: DevelopmentPlant, note: string) => {
    operation.current++;
    setPlant(next);
    setSeed(next.seed);
    setSelectedAxis("a0");
    setMessage(note);
    setError(false);
  };
  const regrow = (steps: number, nextSeed = seed) =>
    replace(
      growDevelopmentPlant(
        createDevelopmentPlant({ seed: nextSeed }),
        conditions,
        steps,
      ),
      "Regrown from a seedling using the current environment.",
    );
  const advance = (steps: number) =>
    replace(
      growDevelopmentPlant(
        plant,
        conditions,
        Math.min(steps, maxDevelopmentSteps - plant.step),
      ),
      "Growth uses the environment controls below. The comparison cohort stays fixed until regenerated.",
    );

  return (
    <main className={styles.workbench}>
      <header className={styles.header}>
        <div>
          <Link
            className={styles.back}
            href="/experiments/tree-playground/growth/legacy"
          >
            ← Previous model & species studies
          </Link>
          <h1>
            Juniper development <span>Natural, unwired · experimental</span>
          </h1>
        </div>
        <div className={styles.actions}>
          <Link href="/experiments/tree-playground/growth/shared">
            Shared juniper & bean core →
          </Link>
          <Link href="/experiments/tree-playground/branch-study">
            Branch & leaf study →
          </Link>
          <button onClick={() => file.current?.click()}>Load snapshot</button>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([serializeDevelopmentPlant(plant)], {
                  type: "application/json",
                }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = `juniper-development-${plant.seed}-${plant.step}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Save snapshot
          </button>
          <button
            disabled={plant.status !== "growing"}
            onClick={() => advance(1)}
          >
            Grow 1 interval
          </button>
          <button
            className={styles.primary}
            disabled={plant.status !== "growing"}
            onClick={() => advance(10)}
          >
            Grow 10 intervals
          </button>
        </div>
        <input
          ref={file}
          className={styles.hidden}
          type="file"
          accept="application/json,.json"
          aria-label="Load development snapshot"
          onChange={async (event) => {
            const upload = event.target.files?.[0];
            event.target.value = "";
            if (!upload) return;
            const request = ++operation.current;
            try {
              if (upload.size > 30_000_000)
                throw new Error("Snapshot exceeds 30 MB.");
              const text = await upload.text();
              if (request !== operation.current) return;
              const next = deserializeDevelopmentPlant(text);
              replace(
                next,
                "Development snapshot restored. Further growth uses the current environment controls.",
              );
            } catch (cause) {
              if (request !== operation.current) return;
              setError(true);
              setMessage(
                cause instanceof Error
                  ? cause.message
                  : "Could not read snapshot.",
              );
            }
          }}
        />
      </header>
      <div className={lab.layout}>
        <section className={lab.main} aria-label="Development preview">
          <div className={lab.toolbar}>
            <span className={lab.state}>
              Seed {plant.seed} · interval {plant.step}
            </span>
            <label>
              View{" "}
              <select
                aria-label="Projection view"
                value={rotation}
                onChange={(event) => setRotation(Number(event.target.value))}
              >
                <option value={0}>Front</option>
                <option value={90}>Side</option>
                <option value={45}>Three-quarter</option>
              </select>
            </label>
            <span className={lab.note}>
              Green tips are elongating. Brown wood is established.
            </span>
          </div>
          <div
            className={lab.preview}
            data-growth-step={plant.step}
            data-segment-count={metrics.segments}
          >
            <DevelopmentSketch
              drawing={view.drawings[0]}
              bounds={view.bounds}
              label={`Juniper seed ${plant.seed} at interval ${plant.step}`}
              growing={plant.segments
                .filter((segment) => !segment.mature)
                .map((segment) => segment.id)}
            />
          </div>
          <div className={lab.stats} aria-live="polite">
            <span>
              <strong>{metrics.segments}</strong> growth increments
            </span>
            <span>
              <strong>{metrics.axes}</strong> shoots
            </span>
            <span>
              <strong>{(metrics.height * 100).toFixed(1)} cm</strong> height
            </span>
            <span>
              <strong>{metrics.activeTips}</strong> active tips
            </span>
            <span>
              <strong>{metrics.suppressedBuds}</strong> suppressed buds
            </span>
          </div>
          <p className={lab.note}>
            A developmental hypothesis for California juniper, not a calibrated
            growth forecast. Intervals are not days or years. Shoot roles and
            node dimensions are hypotheses; leaf anatomy and foliage rendering
            are intentionally omitted.
          </p>
          {plant.status !== "growing" && (
            <p role="status">
              Simulation limit reached ({plant.status}). This is a computational
              boundary, not biological maturity.
            </p>
          )}
          <h2>A fixed ensemble</h2>
          <p className={lab.note}>
            Seeds 1–8 at interval {cohort[0].step}, all at the same physical
            scale and orientation. Every seed is included. The large preview
            fits its individual tree separately.
          </p>
          <div className={lab.toolbar}>
            <button
              onClick={() => {
                operation.current++;
                const next = initialPlants.map((item) =>
                  growDevelopmentPlant(
                    createDevelopmentPlant({ seed: item.seed }),
                    conditions,
                    plant.step,
                  ),
                );
                setCohort(next);
                setMessage(
                  `Ensemble regenerated at interval ${plant.step} with the current environment.`,
                );
                setError(false);
              }}
            >
              Regrow ensemble at interval {plant.step}
            </button>
          </div>
          <div className={lab.ensemble}>
            {cohort.map((individual, index) => (
              <button
                key={individual.seed}
                aria-label={`Inspect seed ${individual.seed}`}
                aria-pressed={plant === individual}
                onClick={() =>
                  replace(
                    individual,
                    "Selected a snapshot from the fixed ensemble.",
                  )
                }
              >
                <div className={lab.thumb}>
                  <DevelopmentSketch
                    drawing={comparison.drawings[index]}
                    bounds={comparison.bounds}
                    label={`Ensemble seed ${individual.seed}`}
                  />
                </div>
                <div className={lab.caption}>
                  <strong>Seed {individual.seed}</strong>
                  <span>{individual.axes.length} shoots</span>
                </div>
              </button>
            ))}
          </div>
        </section>
        <aside className={styles.inspector}>
          <section className={styles.section}>
            <h2>Growth history</h2>
            <p>
              Inspect stages from the same seed. Rebuilding uses the controls
              below throughout its history; advancing changes only future
              growth.
            </p>
            <div className={styles.buttonRow}>
              {[0, 40, 80, 160].map((step) => (
                <button
                  key={step}
                  aria-pressed={plant.step === step}
                  onClick={() => regrow(step)}
                >
                  {step === 0 ? "Seedling" : `Interval ${step}`}
                </button>
              ))}
            </div>
            <label className={styles.field}>
              Individual seed
              <input
                type="number"
                min="0"
                max="4294967295"
                step="1"
                value={seed}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (
                    Number.isInteger(value) &&
                    value >= 0 &&
                    value <= 4294967295
                  )
                    setSeed(value);
                }}
              />
            </label>
            <button onClick={() => regrow(80)}>Grow this seed</button>
          </section>
          <section className={styles.section}>
            <h2>Environment</h2>
            <p>
              Prescribed exposure, water and temperature. These responses remain
              generic proxies. This view does not simulate canopy shade, soil or
              a moving sun.
            </p>
            {[
              {
                label: "Available light",
                value: light,
                min: 0,
                max: 1,
                step: 0.05,
                change: setLight,
              },
              {
                label: "Available water",
                value: water,
                min: 0,
                max: 1,
                step: 0.05,
                change: setWater,
              },
              {
                label: "Temperature (°C)",
                value: temperature,
                min: -10,
                max: 45,
                step: 1,
                change: setTemperature,
              },
              {
                label: "Light direction (degrees)",
                value: sun,
                min: -80,
                max: 80,
                step: 5,
                change: setSun,
              },
            ].map((control) => (
              <label key={control.label} className={styles.range}>
                <span>{control.label}</span>
                <output>{control.value}</output>
                <input
                  aria-label={control.label}
                  type="range"
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  value={control.value}
                  onChange={(event) =>
                    control.change(Number(event.target.value))
                  }
                />
              </label>
            ))}
          </section>
          <section className={styles.section}>
            <h2>How this grows</h2>
            <p>
              Leader, extension and compact shoot roles have different growth
              units. A lateral opportunity receives one fate decision. Released
              buds can wait for suitable conditions. Only immature tips
              elongate; mature attachment points stay fixed.
            </p>
            <p>
              Compact shoots and whip shoots are botanically described. The
              numerical rates, fate probabilities and rest schedules here remain
              assumptions.
            </p>
            <details>
              <summary>Model parameters & assumptions</summary>
              <pre>{JSON.stringify(developmentParameters, null, 2)}</pre>
            </details>
            <a
              href="https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf"
              target="_blank"
              rel="noreferrer"
            >
              California juniper botanical description ↗
            </a>
          </section>
          <section className={styles.section}>
            <h2>Inspect a shoot</h2>
            <label className={styles.field}>
              Shoot
              <select
                value={axis.id}
                onChange={(event) => setSelectedAxis(event.target.value)}
              >
                {plant.axes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.shootType} · {item.state}
                  </option>
                ))}
              </select>
            </label>
            <pre>{JSON.stringify(axis, null, 2)}</pre>
            <details>
              <summary>Bud states on this shoot</summary>
              <pre>
                {JSON.stringify(
                  plant.buds.filter((bud) => bud.axisId === axis.id),
                  null,
                  2,
                )}
              </pre>
            </details>
          </section>
          <section className={styles.section}>
            <h2>Recent growth decisions</h2>
            <ol className={lab.events}>
              {plant.events
                .slice(-12)
                .reverse()
                .map((event, index) => (
                  <li key={`${event.step}-${index}`}>
                    <strong>Interval {event.step}</strong> ·{" "}
                    <code>{event.organId}</code>
                    <br />
                    {event.reason.replaceAll("-", " ")}
                    <br />
                    <span>{event.detail}</span>
                  </li>
                ))}
            </ol>
            {plant.events.length === 0 && (
              <p>Grow the seedling to see developmental events.</p>
            )}
            <details>
              <summary>Full event record</summary>
              <pre>{JSON.stringify(plant.events, null, 2)}</pre>
            </details>
          </section>
        </aside>
      </div>
      <footer className={styles.footer}>
        <span role={error ? "alert" : "status"}>
          {message ||
            "Reproducible development · biological validation remains open"}
        </span>
      </footer>
    </main>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  createResourceTrial,
  growResourceTrial,
  resourceTrialDrawing,
  resourceTrialRules,
  trialEnvironment,
} from "@/lib/plant-growth/branch-growth";
import type {
  ResourceTrial,
  TrialScenario,
} from "@/lib/plant-growth/branch-growth";
import { projectBranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import BranchDrawing from "./branch-drawing";
import type { BranchViewMode } from "./branch-drawing";
import styles from "./branch-study.module.css";
import lab from "./branch-growth-study.module.css";
import trial from "./resource-trial-study.module.css";

const treatments: { id: TrialScenario; name: string; description: string }[] = [
  {
    id: "upper-shade",
    name: "Upper side shaded",
    description:
      "Leaf cohorts above the support receive 8% exposure; those below receive full exposure. This is an imposed light field, not a shadow solver.",
  },
  {
    id: "low",
    name: "Low light everywhere",
    description: "Every leaf cohort receives 5% exposure throughout the run.",
  },
  {
    id: "recovery",
    name: "Low light, then recovery",
    description:
      "5% exposure through day 16, then full light. The original plant continues; its history is not reset at recovery.",
  },
  {
    id: "dark",
    name: "No photosynthetic input",
    description:
      "Zero exposure. Only the fixture's finite starting reserve can pay for growth and maintenance.",
  },
  {
    id: "full",
    name: "Full light everywhere",
    description:
      "Every leaf cohort receives full exposure. This should reproduce the control exactly.",
  },
];
const bounds = { x: -5, y: -30, width: 65, height: 70 };
const names: Record<string, string> = {
  support: "Supporting wood",
  upper: "Upper extension",
  lower: "Lower extension",
};

export default function ResourceTrialStudy({
  initial,
}: {
  initial: ResourceTrial;
}) {
  const [seed, setSeed] = useState(initial.seed);
  const [day, setDay] = useState(32);
  const [scenario, setScenario] = useState<TrialScenario>("upper-shade");
  const [mode, setMode] = useState<BranchViewMode>("leaves");
  const [angle, setAngle] = useState(0);
  const [selected, setSelected] = useState("upper");
  const pair = useMemo(() => {
    const start = seed === initial.seed ? initial : createResourceTrial(seed);
    return [
      growResourceTrial(start, day, 1),
      growResourceTrial(start, day, trialEnvironment(scenario)),
    ];
  }, [initial, seed, day, scenario]);
  const drawings = useMemo(
    () =>
      pair.map((p) =>
        projectBranchSpecimen(
          resourceTrialDrawing(p, mode === "leaves"),
          angle,
        ),
      ),
    [pair, mode, angle],
  );
  const cohort = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) =>
        growResourceTrial(
          createResourceTrial(i + 1),
          day,
          trialEnvironment(scenario),
        ),
      ),
    [day, scenario],
  );
  const thumbnails = useMemo(
    () =>
      cohort.map((p) =>
        projectBranchSpecimen(resourceTrialDrawing(p, false), angle),
      ),
    [cohort, angle],
  );
  const plant = pair[1];
  const inspectable = [
    ...plant.axes,
    ...pair[0].axes.filter((a) => !plant.axes.some((b) => b.id === a.id)),
  ];
  const axis = inspectable.find((a) => a.id === selected) ?? plant.axes[1];
  const entry = plant.history.at(-1)?.entries.find((e) => e.axisId === axis.id);
  const events = plant.events
    .filter((e) => e.axisId === axis.id)
    .slice(-10)
    .reverse();
  const treatment = treatments.find((t) => t.id === scenario)!;
  const axisRows = pair.map((p) => {
    const a = p.axes.find((a) => a.id === axis.id);
    return {
      length: a?.segments.reduce((sum, s) => sum + s.length, 0) ?? 0,
      area:
        a?.state === "dead"
          ? 0
          : (a?.segments.reduce((sum, s) => sum + s.leafArea, 0) ?? 0),
      reserve: a?.reserve ?? 0,
      state: a
        ? a.state === "dead"
          ? "Dead; wood retained"
          : a.state === "complete"
            ? "Prescribed unit complete"
            : a.limited
              ? "Resource limited"
              : "Extending"
        : "Not yet initiated",
    };
  });
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/experiments/tree-playground/branch-study/growth">
          ← Previous renewal experiment
        </Link>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>
              California juniper · mechanism test
            </p>
            <h1>What pays for growth?</h1>
          </div>
          <p>
            One support, two extension shoots.
            <br />
            The same starting branch and seed under two light treatments. Every
            new increment spends carbon.
          </p>
        </div>
      </header>
      <div className={trial.scope}>
        <strong>A small branch fixture, not a whole bush.</strong>
        <p>
          Extension shoots can produce compact foliage shoots; compact shoots do
          not branch again in this test. Those architectural limits are
          explicit. The experiment asks whether light, reserves and construction
          costs explain the growth within them.
        </p>
      </div>
      <section
        className={`${styles.controls} ${lab.controls}`}
        aria-label="Resource trial controls"
      >
        <label>
          Individual seed
          <select
            aria-label="Individual seed"
            value={seed}
            onChange={(e) => {
              setSeed(Number(e.target.value));
              setSelected("upper");
            }}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i} value={i + 1}>
                Seed {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label>
          Compare with full light
          <select
            aria-label="Light treatment"
            value={scenario}
            onChange={(e) => {
              setScenario(e.target.value as TrialScenario);
              setSelected("upper");
            }}
          >
            {treatments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Show
          <select
            aria-label="Branch rendering"
            value={mode}
            onChange={(e) => setMode(e.target.value as BranchViewMode)}
          >
            <option value="leaves">Scale leaves</option>
            <option value="shoots">Wood & green shoots</option>
            <option value="structure">Bare structure</option>
          </select>
        </label>
        <label>
          Rotate <output>{angle}°</output>
          <input
            aria-label="Rotate branch"
            type="range"
            min="-90"
            max="90"
            step="5"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
      </section>
      <section className={lab.timeline} aria-label="Trial timeline">
        <strong>Model day {day}</strong>
        <div>
          {[0, 8, 16, 32, 64, 96].map((d) => (
            <button key={d} aria-pressed={day === d} onClick={() => setDay(d)}>
              {d === 0 ? "Starting fixture" : d}
            </button>
          ))}
        </div>
        <button
          disabled={day >= 96}
          onClick={() => setDay((d) => Math.min(96, d + 1))}
        >
          Advance 1 day
        </button>
        <button
          disabled={day >= 96}
          onClick={() => setDay((d) => Math.min(96, d + 8))}
        >
          Advance 8 days
        </button>
      </section>
      <p className={styles.small}>
        Model days express the rate units; they are not a calibrated California
        juniper growth timeline. Changing a treatment reruns it from the
        starting fixture.
      </p>
      <section className={lab.comparison} aria-label="Matched light comparison">
        {pair.map((p, i) => (
          <article className={styles.panel} key={i}>
            <div className={styles.panelTitle}>
              <span>{i === 0 ? "Control" : "Treatment"}</span>
              <h2>{i === 0 ? "Full light" : treatment.name}</h2>
            </div>
            <div className={trial.drawing}>
              <BranchDrawing
                projection={drawings[i]}
                mode={mode}
                bounds={bounds}
                selected={axis.id}
                selectionWidth={1.2}
                onSelect={setSelected}
                label={`${i === 0 ? "Full light" : "Treatment"} branch at day ${day}`}
              />
            </div>
            <p>
              {p.axes.length} shoots ·{" "}
              {p.axes.filter((a) => a.state === "growing" && a.limited).length}{" "}
              resource limited ·{" "}
              {p.axes.filter((a) => a.state === "dead").length} dead. Amber
              marks the inspected shoot.
            </p>
          </article>
        ))}
      </section>
      <p className={trial.caption}>
        {treatment.description} Geometry does not steer toward light in this
        experiment.
      </p>
      <section className={lab.inspector}>
        <div>
          <p className={styles.eyebrow}>Follow the mechanism</p>
          <h2>Same shoot, different conditions</h2>
          <label className={lab.select}>
            Inspect shoot
            <select
              aria-label="Inspect shoot"
              value={axis.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {inspectable.map((a) => (
                <option key={a.id} value={a.id}>
                  {names[a.id] ??
                    a.id.replace(":compact:", " · compact at node ")}{" "}
                  · {a.role}
                </option>
              ))}
            </select>
          </label>
          <table className={trial.table}>
            <thead>
              <tr>
                <th>At day {day}</th>
                <th>Full light</th>
                <th>Treatment</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Length, mm</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.length.toFixed(2)}</td>
                ))}
              </tr>
              <tr>
                <th>Living leaf area, mm²</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.area.toFixed(2)}</td>
                ))}
              </tr>
              <tr>
                <th>Reserve, mg C</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.reserve.toFixed(4)}</td>
                ))}
              </tr>
              <tr>
                <th>State</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.state}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className={styles.small}>
            Completed units stop at their prescribed node count even with
            abundant reserves. A resource-limited shoot has unused growth
            potential but cannot pay for all of it.
          </p>
        </div>
        <div>
          <h2>This day’s carbon ledger</h2>
          {entry ? (
            <>
              <p className={styles.small}>
                Treatment · {names[axis.id] ?? axis.id} · mg carbon. Positive
                transfer is received from other shoots.
              </p>
              <table className={trial.table}>
                <tbody>
                  {(
                    [
                      ["Opening reserve", entry.opening],
                      ["+ Assimilation", entry.assimilation],
                      ["+ Net transfer", entry.transfer],
                      ["− Paid maintenance", entry.maintenance],
                      ["− Construction", entry.construction],
                      ["= Closing reserve", entry.closing],
                      ["Unpaid maintenance", entry.maintenanceDeficit],
                    ] as [string, number][]
                  ).map(([label, value]) => (
                    <tr key={label}>
                      <th>{label}</th>
                      <td>{value.toFixed(5)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={styles.small}>
                {axis.deficitDays} consecutive days of unpaid maintenance. The
                trial assumes death after 12; death retains the wood and stops
                photosynthesis. This threshold is uncalibrated.
              </p>
              <details>
                <summary>Transfers involving this shoot</summary>
                <ul className={trial.flows}>
                  {plant.history
                    .at(-1)
                    ?.transfers.filter(
                      (f) => f.from === axis.id || f.to === axis.id,
                    )
                    .map((f, i) => (
                      <li key={i}>
                        {names[f.from] ?? f.from} → {names[f.to] ?? f.to}:{" "}
                        {f.amount.toFixed(5)} mg C
                      </li>
                    ))}
                </ul>
              </details>
            </>
          ) : (
            <p>
              {day === 0
                ? "The fixture begins with existing tissue and 0.7 mg C of mobile reserve across its three axes. No daily transactions yet."
                : "This shoot has not been initiated in the treatment. It has no reserve or transactions."}
            </p>
          )}
        </div>
      </section>
      <section className={lab.inspector}>
        <div>
          <h2>Why this shoot changed</h2>
          <ol className={lab.events}>
            {events.length ? (
              events.map((e, i) => (
                <li key={i}>
                  <span>
                    Day {e.step} · {e.kind.replaceAll("-", " ")}
                  </span>
                  <p>{e.detail}</p>
                </li>
              ))
            ) : (
              <li>No events yet for this shoot.</li>
            )}
          </ol>
        </div>
        <div>
          <h2>An inspectable experiment</h2>
          <p>
            Leaf cohorts expand as their internodes grow. Those same cohorts
            provide the area for assimilation and appear in the drawing. New
            laterals receive a finite reserve from their parent; transfers
            cannot create carbon.
          </p>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify({ scenario, plant })], {
                  type: "application/json",
                }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = `branch-resource-${scenario}-${seed}-${day}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export treatment & ledger
          </button>
          <p className={styles.small}>
            Exports preserve past light samples and transactions. A future
            environment must be supplied when resuming in TypeScript; this page
            has no import control.
          </p>
        </div>
      </section>
      <section className={lab.ensembleSection} aria-label="Fixed seed ensemble">
        <h2>Eight seeds, one treatment</h2>
        <p>
          The same starting topology, varying lengths, gentle directions and
          one-time bud fates. All eight are shown at day {day}; no seeds are
          selected for appearance.
        </p>
        <div className={lab.ensemble}>
          {cohort.map((p, i) => (
            <button
              key={p.seed}
              aria-label={`Inspect seed ${p.seed}`}
              aria-pressed={seed === p.seed}
              onClick={() => {
                setSeed(p.seed);
                setSelected("upper");
              }}
            >
              <div className={lab.thumb}>
                <BranchDrawing
                  projection={thumbnails[i]}
                  mode="structure"
                  bounds={bounds}
                  label={`Seed ${p.seed} treatment structure`}
                />
              </div>
              <span>Seed {p.seed}</span>
              <small>{p.axes.length} shoots</small>
            </button>
          ))}
        </div>
      </section>
      <section className={styles.assumptions}>
        <div>
          <h2>What this establishes</h2>
          <p>
            Finite reserves, per-shoot accounting, conservative transfer, paid
            gradual extension, and explicit compact versus extension-shoot
            roles. Existing mature wood stays in place. The previous branch
            studies remain available for comparison.
          </p>
        </div>
        <div>
          <h2>What remains a hypothesis</h2>
          <p>
            Assimilation and construction coefficients, initial reserves, bud
            probabilities and stress thresholds. There are no roots, water
            balance, self-shading, seasonal renewal, mechanical bending or
            competition for space. The small silhouette also depends on the
            prescribed shoot roles and finite growth units.
          </p>
          <details>
            <summary>Exact experimental parameters</summary>
            <pre className={lab.rules}>
              {JSON.stringify(resourceTrialRules, null, 2)}
            </pre>
          </details>
        </div>
      </section>
    </main>
  );
}

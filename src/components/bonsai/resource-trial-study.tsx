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
  const treatmentAxis = plant.axes.find((a) => a.id === axis.id);
  const buds = plant.buds.filter((b) => b.parentId === axis.id);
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
      expanding:
        a?.state === "dead"
          ? 0
          : (a?.segments.filter(
              (s) => s.matureStep === null || s.leafMatureStep === null,
            ).length ?? 0),
      apex: !a
        ? "Not yet initiated"
        : a.apexState === "dead"
          ? "Dead"
          : a.apexState === "active"
            ? "Initiating"
            : a.restReason === "unit-limit"
              ? "Resting · unit limit"
              : "Resting · resources",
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
            <h1>How a shoot develops.</h1>
          </div>
          <p>
            One support, two extension shoots.
            <br />
            Organs form, expand and release lateral shoots over time. Compare
            the same branch under two light treatments.
          </p>
        </div>
      </header>
      <p>
        <Link href="/experiments/tree-playground/branch-study/resources/reference">
          Compare shoot proportions with the real branch →
        </Link>
      </p>
      <div className={trial.scope}>
        <strong>A small branch fixture, not a whole bush.</strong>
        <p>
          New nodes appear on their own schedule while earlier stems and leaves
          keep expanding. Buds wait for a stable attachment, reduced tip
          inhibition and sufficient reserves. Extension shoots still produce
          only one generation of compact shoots; this is not yet a whole-plant
          model.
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
          {[0, 4, 8, 16, 32, 64, 96, 150, 300].map((d) => (
            <button key={d} aria-pressed={day === d} onClick={() => setDay(d)}>
              {d === 0 ? "Starting fixture" : d}
            </button>
          ))}
        </div>
        <button
          disabled={day >= resourceTrialRules.maxSteps}
          onClick={() =>
            setDay((d) => Math.min(resourceTrialRules.maxSteps, d + 1))
          }
        >
          Advance 1 day
        </button>
        <button
          disabled={day >= resourceTrialRules.maxSteps}
          onClick={() =>
            setDay((d) => Math.min(resourceTrialRules.maxSteps, d + 8))
          }
        >
          Advance 8 days
        </button>
      </section>
      <p className={styles.small}>
        Model days express the rate units; they are not a calibrated California
        juniper growth timeline. Changing a treatment reruns it from the
        starting fixture. Days 150 and 300 extend the accounting trial;
        completed shoots do not restart, and foliage turnover is not modeled.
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
                <th>Expanding cohorts</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.expanding}</td>
                ))}
              </tr>
              <tr>
                <th>Apex</th>
                {axisRows.map((r, i) => (
                  <td key={i}>{r.apex}</td>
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
                Accumulated stress: {treatmentAxis?.stress.toFixed(3) ?? "0"} /{" "}
                {resourceTrialRules.stressBeforeDeath}. A fully unpaid day adds
                one; partial deficits add less and paid maintenance permits
                recovery. Connected shoots share maintenance costs before
                construction. These policies remain assumptions.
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
                        {f.amount.toFixed(5)} mg C · {f.purpose}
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
      <section
        className={trial.development}
        aria-label="Shoot development inspector"
      >
        <div className={styles.panelTitle}>
          <span>Treatment · {names[axis.id] ?? axis.id}</span>
          <h2>Organs grow together</h2>
        </div>
        <p className={styles.small}>
          Each row is one node and its leaf cohort. Stem length and leaf area
          expand independently and share the available construction budget.
          Younger nodes move with an elongating parent internode; established
          woody attachment points stay fixed.
        </p>
        {treatmentAxis ? (
          <div className={trial.developmentGrid}>
            <div>
              <h3>Stem and leaf expansion</h3>
              {treatmentAxis.state === "dead" && (
                <p>
                  This shoot is dead. The recorded sizes below no longer expand.
                </p>
              )}
              <table className={trial.table}>
                <thead>
                  <tr>
                    <th>Node · born day</th>
                    <th>Stem length</th>
                    <th>Leaf area</th>
                  </tr>
                </thead>
                <tbody>
                  {treatmentAxis.segments.map((s, i) => (
                    <tr key={i}>
                      <th>
                        {i + 1} · {s.bornStep}
                      </th>
                      <td>
                        <progress
                          aria-label={`Node ${i + 1} stem extension`}
                          max={s.targetLength}
                          value={s.length}
                        />
                        {s.length.toFixed(2)} / {s.targetLength.toFixed(2)} mm
                      </td>
                      <td>
                        {treatmentAxis.role === "support" ? (
                          "No leaves"
                        ) : (
                          <>
                            <progress
                              aria-label={`Node ${i + 1} leaf expansion`}
                              max={resourceTrialRules.leafAreaPerNode}
                              value={s.leafArea}
                            />
                            {s.leafArea.toFixed(2)} /{" "}
                            {resourceTrialRules.leafAreaPerNode.toFixed(2)} mm²
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3>Bud development</h3>
              <p className={styles.small}>
                One candidate bud at every third extension node; its leaf
                position and activation threshold are seeded. This spacing is
                still prescribed.
              </p>
              {buds.length ? (
                buds.map((b) => {
                  const decision = plant.history
                    .flatMap((h) => h.budDecisions)
                    .findLast((d) => d.budId === b.id);
                  return (
                    <article className={trial.bud} key={b.id}>
                      <strong>
                        Node {b.segment + 1} · leaf {b.leafSlot + 1}
                      </strong>
                      <span>{b.state}</span>
                      <p>{b.reason.replaceAll("-", " ")}</p>
                      {decision && (
                        <small>
                          Last decision: tip inhibition{" "}
                          {decision.inhibition.toFixed(2)} / threshold{" "}
                          {decision.threshold.toFixed(2)}; available{" "}
                          {decision.available.toFixed(4)} / required{" "}
                          {decision.required.toFixed(4)} mg C.
                        </small>
                      )}
                    </article>
                  );
                })
              ) : (
                <p className={styles.small}>
                  {treatmentAxis.role === "extension"
                    ? "No candidate bud sites have formed yet."
                    : "This shoot role creates no lateral bud sites in the current fixture."}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p>This shoot has not formed in the treatment.</p>
        )}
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
            Stem and leaf expansion have separate rates. The displayed leaf
            cohorts also supply assimilation. Buds can wait and be reconsidered;
            each activation records its inputs. New organs and shoots both incur
            construction costs, and transfers conserve carbon.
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
          The same starting topology, varying lengths, gentle directions and bud
          positions and activation thresholds. All eight are shown at day {day};
          no seeds are selected for appearance.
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
            Overlapping organ development, anatomically aligned bud sites,
            reversible inhibition, maintenance before construction, and stress
            that tracks deficit severity and recovery. Existing mature wood
            stays in place. The previous renewal study remains available.
          </p>
        </div>
        <div>
          <h2>What remains a hypothesis</h2>
          <p>
            Assimilation and construction coefficients, initial reserves, bud
            thresholds, initiation schedules, living wood fractions and stress
            responses. There are no roots, water balance, self-shading, seasonal
            renewal, mechanical bending or competition for space. The small
            silhouette also depends on the prescribed shoot roles and finite
            growth units.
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

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  createGrowingBranch,
  growBranch,
  branchGrowthDrawing,
  branchGrowthRules,
} from "@/lib/plant-growth/branch-growth";
import type { GrowingBranch } from "@/lib/plant-growth/branch-growth";
import { projectBranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import type { BranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import { branchNewGrowth } from "./branch-growth-view";
import BranchDrawing from "./branch-drawing";
import type { BranchViewMode } from "./branch-drawing";
import styles from "./branch-study.module.css";
import lab from "./branch-growth-study.module.css";

export default function BranchGrowthStudy({
  initialBranch,
  reference,
  bounds,
}: {
  initialBranch: GrowingBranch;
  reference: BranchSpecimen;
  bounds: { x: number; y: number; width: number; height: number };
}) {
  const [branch, setBranch] = useState(initialBranch);
  const [mode, setMode] = useState<BranchViewMode>("leaves");
  const [rotation, setRotation] = useState(0);
  const [selected, setSelected] = useState("axis-0");
  const [includeTissue, setIncludeTissue] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const maxSteps =
    branch.mode === "renewing"
      ? branchGrowthRules.renewalMaxSteps
      : branchGrowthRules.maxSteps;
  const axisLimit =
    branch.cycle > 1
      ? branchGrowthRules.renewalMaxAxes
      : branchGrowthRules.maxAxes;
  const newGrowth = useMemo(() => branchNewGrowth(branch), [branch]);
  const decisions = branch.axes
    .flatMap((a) => a.decisions)
    .filter((d) => d.cycle === branch.cycle);
  const renewed = decisions.filter((d) => d.outcome === "renewed").length;
  const grown = useMemo(
    () =>
      projectBranchSpecimen(
        branchGrowthDrawing(branch, mode === "leaves"),
        rotation,
      ),
    [branch, mode, rotation],
  );
  const target = useMemo(
    () => projectBranchSpecimen(reference, rotation),
    [reference, rotation],
  );
  const cohort = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) =>
        growBranch(createGrowingBranch(i + 1, branch.mode), branch.step),
      ),
    [branch.step, branch.mode],
  );
  const projections = useMemo(
    () =>
      cohort.map((p) =>
        projectBranchSpecimen(branchGrowthDrawing(p, false), rotation),
      ),
    [cohort, rotation],
  );
  const axis = branch.axes.find((a) => a.id === selected) ?? branch.axes[0];
  const axisNumber = branch.axes.indexOf(axis);
  const nodes = branch.axes.reduce((n, a) => n + a.nodes.length - 1, 0);
  const wood = branch.axes.reduce(
    (n, a) => n + a.nodes.filter((node) => node.woody).length,
    0,
  );
  const axisBudIds = new Set(
    branch.buds.filter((b) => b.axisId === axis.id).map((b) => b.id),
  );
  const events = branch.events
    .filter(
      (e) =>
        includeTissue ||
        !["node-formed", "wood-formed", "leaves-shed"].includes(e.kind),
    )
    .filter(
      (e) =>
        e.organId === axis.id ||
        e.organId.startsWith(`${axis.id}:node:`) ||
        axisBudIds.has(e.organId),
    )
    .slice(-12)
    .reverse();
  function replace(next: GrowingBranch) {
    setBranch(next);
    setSelected("axis-0");
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/experiments/tree-playground/branch-study">
          ← Approved branch study
        </Link>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>
              California juniper · developmental experiment
            </p>
            <h1>A branch, built over time.</h1>
            <Link href="/experiments/tree-playground/branch-study/resources">
              New: inspect the resource-driven branch trial →
            </Link>
          </div>
          <p>
            Left: the approved reference.
            <br />
            Right: a branch grown from one short shoot. Same renderer, angle and
            a fixed physical scale across all stages.
          </p>
        </div>
      </header>
      <section
        className={`${styles.controls} ${lab.controls}`}
        aria-label="Growth controls"
      >
        <label>
          Development model
          <select
            aria-label="Development model"
            value={branch.mode}
            onChange={(e) => {
              const mode = e.target.value as GrowingBranch["mode"];
              replace(
                growBranch(
                  createGrowingBranch(branch.seed, mode),
                  Math.min(branch.step, mode === "single" ? 200 : 400),
                ),
              );
            }}
          >
            <option value="renewing">Successive growth units</option>
            <option value="single">Original single unit</option>
          </select>
        </label>
        <label>
          Individual seed
          <select
            aria-label="Individual seed"
            value={branch.seed}
            onChange={(e) =>
              replace(
                growBranch(
                  createGrowingBranch(Number(e.target.value), branch.mode),
                  branch.step,
                ),
              )
            }
          >
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i} value={i + 1}>
                Seed {i + 1}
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
            <option value="structure">Bare structure</option>
            <option value="shoots">Wood & green shoots</option>
            <option value="leaves">Scale leaves</option>
          </select>
        </label>
        <label>
          Rotate branch <output>{rotation}°</output>
          <input
            aria-label="Rotate branch"
            type="range"
            min="-90"
            max="90"
            step="5"
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </label>
        <div className={lab.advance}>
          <button
            disabled={branch.step >= maxSteps}
            onClick={() => setBranch(growBranch(branch, 1))}
          >
            Grow 1 interval
          </button>
          <button
            disabled={branch.step >= maxSteps}
            onClick={() =>
              setBranch(
                growBranch(branch, Math.min(10, maxSteps - branch.step)),
              )
            }
          >
            Grow 10 intervals
          </button>
        </div>
      </section>
      <section className={lab.timeline} aria-label="Growth stages">
        <strong>
          Cycle {branch.cycle} · interval {branch.step}
        </strong>
        <div>
          {[0, 80, 160, 200, 250, 300, 350, 400]
            .filter((step) => step <= maxSteps)
            .map((step) => (
              <button
                key={step}
                aria-pressed={branch.step === step}
                onClick={() =>
                  replace(
                    growBranch(
                      createGrowingBranch(branch.seed, branch.mode),
                      step,
                    ),
                  )
                }
              >
                {step === 0 ? "Starting shoot" : step}
              </button>
            ))}
        </div>
        <span>
          {branch.mode === "single"
            ? "Original model: one growth unit per shoot, ending at interval 200."
            : "Cycle 1: 0–200 · cycle 2: 201–300 · cycle 3: 301–400. Experimental windows, not seasons."}
        </span>
      </section>
      <div className={lab.renewalStatus} aria-live="polite">
        <p>
          {branch.cycle === 1
            ? "First growth window: the original branch development is preserved. Renewal begins at interval 201 in the successive-units model."
            : `Cycle ${branch.cycle}: ${renewed} existing tips resumed, ${decisions.length - renewed} remained inactive. Lateral buds can also start new shoots.`}
        </p>
        <label className={lab.eventToggle}>
          <input
            type="checkbox"
            aria-label="Highlight this cycle's extension"
            checked={highlight}
            onChange={(e) => setHighlight(e.target.checked)}
          />
          Highlight this cycle’s extension in teal (cycles 2–3)
        </label>
        {branch.axes.length >= axisLimit && (
          <p role="status">
            The {axisLimit}-shoot safety limit has been reached. Lateral
            decisions are paused; existing tips can still extend. This is a
            computational limit.
          </p>
        )}
      </div>
      <section
        className={lab.comparison}
        aria-label="Reference and growing branch"
      >
        <article className={styles.panel}>
          <div className={styles.panelTitle}>
            <span>Reference</span>
            <h2>Approved structure</h2>
          </div>
          <div className={lab.drawing}>
            <BranchDrawing
              projection={target}
              mode={mode}
              bounds={bounds}
              label="Approved reference branch"
            />
          </div>
          <p>
            Fixed specimen 1. No age assigned; this shape is the visual target,
            not a blueprint for the simulation.
          </p>
        </article>
        <article className={styles.panel}>
          <div className={styles.panelTitle}>
            <span>Seed {branch.seed}</span>
            <h2>Grown to interval {branch.step}</h2>
          </div>
          <div className={lab.drawing}>
            <BranchDrawing
              projection={grown}
              mode={mode}
              bounds={bounds}
              newGrowth={highlight ? newGrowth : undefined}
              selected={axis.id}
              onSelect={setSelected}
              label={`Growing branch seed ${branch.seed} at interval ${branch.step}`}
            />
          </div>
          <p>
            {branch.axes.length} shoots · {nodes} extension increments · {wood}{" "}
            woody increments. Amber marks the inspected shoot.
          </p>
        </article>
      </section>
      <p className={styles.small}>
        The branch starts at 0.65 mm, so it is deliberately tiny at interval 0
        on this shared scale. Aging and branching rates are experimental
        assumptions. Exposure is held constant; this view has no sun, shade or
        water simulation.
      </p>
      <section className={lab.ensembleSection} aria-label="Fixed seed ensemble">
        <h2>Does it hold across seeds?</h2>
        <p>
          Seeds 1–8, all at interval {branch.step}. Bare structure at the same
          physical scale as the comparison above. No seeds are filtered out.
        </p>
        <div className={lab.ensemble}>
          {cohort.map((plant, i) => (
            <button
              key={plant.seed}
              aria-label={`Inspect seed ${plant.seed}`}
              aria-pressed={branch.seed === plant.seed}
              onClick={() => replace(plant)}
            >
              <div className={lab.thumb}>
                <BranchDrawing
                  projection={projections[i]}
                  mode="structure"
                  bounds={bounds}
                  label={`Seed ${plant.seed} structure`}
                />
              </div>
              <span>Seed {plant.seed}</span>
              <small>{plant.axes.length} shoots</small>
            </button>
          ))}
        </div>
      </section>
      <section className={lab.inspector}>
        <div>
          <p className={styles.eyebrow}>Inspect the history</p>
          <h2>Every shoot has an origin</h2>
          <label className={lab.select}>
            Inspect shoot
            <select
              aria-label="Inspect shoot"
              value={axis.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {branch.axes.map((a, i) => (
                <option key={a.id} value={a.id}>
                  Shoot {i} · order {a.order} · born {a.bornStep}
                </option>
              ))}
            </select>
          </label>
          <p>
            Shoot {axisNumber} began at interval {axis.bornStep}.{" "}
            {axis.parentId
              ? `It attaches to node ${axis.parentNode} of shoot ${branch.axes.findIndex((a) => a.id === axis.parentId)}.`
              : "This is the starting shoot."}{" "}
            It has {axis.nodes.length - 1} extension increments and is{" "}
            {axis.state === "extending"
              ? "still extending"
              : "resting after completing a growth unit"}
            .
          </p>
          <h3>Growth units on this shoot</h3>
          <ol className={lab.units}>
            {axis.units.map((unit, i) => (
              <li key={i}>
                Unit {i + 1} · cycle {unit.cycle} · started {unit.startStep}
                <br />
                Nodes {unit.startNode}–{unit.endNode ?? axis.nodes.length - 1} ·{" "}
                {unit.completedStep === null
                  ? "extending"
                  : `completed ${unit.completedStep}`}
              </li>
            ))}
          </ol>
          <p className={styles.small}>
            {axis.state === "resting" && axis.decisionCycle >= branch.cycle
              ? branch.mode === "single"
                ? "This model stops after one growth unit per shoot."
                : branch.status === "limit"
                  ? "This run has reached its computational limit. Inactive does not mean dead."
                  : "This tip waits until the next renewal window. Inactive does not mean dead."
              : axis.state === "extending"
                ? "This tip is using its current unit’s node budget."
                : "This tip is eligible for a renewal decision when growth capacity is available."}
          </p>
          <p className={styles.small}>
            The model adds nodes at the tip, waits before deciding lateral bud
            fate, and gives each new shoot its own extension budget. Older
            tissue becomes woody without moving its attachment points.
          </p>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(branch)], {
                  type: "application/json",
                }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = `growing-branch-${branch.mode}-${branch.seed}-${branch.step}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export branch & event history
          </button>
        </div>
        <div>
          <h2>Recent events on this shoot</h2>
          <label className={lab.eventToggle}>
            <input
              aria-label="Include node and aging events"
              type="checkbox"
              checked={includeTissue}
              onChange={(e) => setIncludeTissue(e.target.checked)}
            />{" "}
            Include node and aging events
          </label>
          {events.length === 0 ? (
            <p>
              No events yet. Advance the starting shoot to see its first
              extension.
            </p>
          ) : (
            <ol className={lab.events}>
              {events.map((event, i) => (
                <li key={`${event.organId}-${event.kind}-${event.step}-${i}`}>
                  <span>
                    Interval {event.step} · {event.kind.replaceAll("-", " ")}
                  </span>
                  <p>{event.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
      <section className={styles.assumptions}>
        <div>
          <h2>What changed</h2>
          <p>
            The growing branch has no prebuilt final shape. Nodes, buds and
            shoots are created as the clock advances. The approved specimen
            supplies the comparison and leaf-rendering vocabulary; its branch
            positions are never read by the growth model.
          </p>
        </div>
        <div>
          <h2>What remains open</h2>
          <p>
            This is a branch-scale hypothesis, not a calibrated California
            juniper life history. Wood age, leaf retention and bud probabilities
            are assumed. Each resting tip receives one renewal decision per
            window; an inactive tip may be reconsidered in the next window.
            Lateral bud decisions remain one-time decisions. These windows are
            not measured phenology. Light competition and the mature bush remain
            future work. The interval limit is computational, not biological
            maturity.
          </p>
          <details>
            <summary>Exact growth rules</summary>
            <pre className={lab.rules}>
              {JSON.stringify(branchGrowthRules, null, 2)}
            </pre>
          </details>
        </div>
      </section>
    </main>
  );
}

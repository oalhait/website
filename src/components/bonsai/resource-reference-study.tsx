"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  createResourceTrial,
  growResourceTrial,
  resourceTrialDrawing,
} from "@/lib/plant-growth/branch-resource";
import {
  measureResourceShoots,
  measureResourceTrial,
} from "@/lib/plant-growth/shoot-measurements";
import { projectBranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import BranchDrawing from "./branch-drawing";
import type { BranchViewMode } from "./branch-drawing";
import styles from "./branch-study.module.css";
import reference from "./resource-reference-study.module.css";

const flora =
  "https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf";
const bounds = { x: -5, y: -30, width: 65, height: 70 };

export default function ResourceReferenceStudy() {
  const [seed, setSeed] = useState(1);
  const [day, setDay] = useState(96);
  const [mode, setMode] = useState<BranchViewMode>("leaves");
  const [selected, setSelected] = useState("upper");
  const [rotation, setRotation] = useState(90);
  const plant = useMemo(
    () => growResourceTrial(createResourceTrial(seed), day, 1),
    [seed, day],
  );
  const measurements = useMemo(() => measureResourceShoots(plant), [plant]);
  const axis = measurements.find((a) => a.id === selected) ?? measurements[1];
  const projections = useMemo(() => {
    const drawing = resourceTrialDrawing(plant, mode === "leaves");
    return [0, rotation].map((angle) => projectBranchSpecimen(drawing, angle));
  }, [plant, mode, rotation]);
  const extent = useMemo(() => measureResourceTrial(plant), [plant]);
  const horizons = useMemo(() => {
    let state = createResourceTrial(seed);
    return [96, 150, 300].map((step) => {
      state = growResourceTrial(state, step - state.step, 1);
      return { day: step, ...measureResourceTrial(state) };
    });
  }, [seed]);
  const mature = axis.internodes.filter((n) => n.mature).map((n) => n.length);
  const children = measurements.filter((a) => axis.children.includes(a.id));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/experiments/tree-playground/branch-study/resources">
          ← Shoot development & light trials
        </Link>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>
              California juniper · Reference check
            </p>
            <h1>Does the structure match?</h1>
          </div>
          <p>
            Compare the shoots we actually built with the branch you shared.
            Dimensions can constrain a model; a single photograph cannot
            establish how it grew.
          </p>
        </div>
      </header>
      <p>
        <Link href="/experiments/tree-playground/branch-study/resources/helios">
          Open the native Helios leaf-growth experiment →
        </Link>
      </p>
      <div className={reference.finding}>
        <strong>The main gap is the branching program.</strong>
        <p>
          The photograph shows a layered spray with unequal laterals. Our
          fixture always starts with two extension shoots and permits only one
          generation of compact laterals. Each compact shoot ends after twelve
          nodes. Similar organ sizes alone do not explain that natural
          arrangement.
        </p>
      </div>
      <section
        className={reference.controls}
        aria-label="Reference comparison controls"
      >
        <label>
          Seed
          <select
            aria-label="Reference seed"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i} value={i + 1}>
                Seed {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label>
          Model day
          <select
            aria-label="Reference model day"
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
          >
            {[4, 32, 64, 96, 150, 300].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label>
          Show
          <select
            aria-label="Reference rendering"
            value={mode}
            onChange={(e) => setMode(e.target.value as BranchViewMode)}
          >
            <option value="leaves">Scale leaves</option>
            <option value="structure">Bare structure</option>
          </select>
        </label>
        <label>
          Measure shoot
          <select
            aria-label="Measure shoot"
            value={axis.id}
            onChange={(e) => setSelected(e.target.value)}
          >
            {measurements
              .filter((a) => a.role !== "support")
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.role}
                </option>
              ))}
          </select>
        </label>
      </section>
      <section className={reference.camera} aria-label="Rotation controls">
        <label>
          Rotate the right-hand view <output>{rotation}°</output>
          <input
            type="range"
            aria-label="Reference rotation"
            min="0"
            max="180"
            step="1"
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </label>
        <button onClick={() => setRotation(45)}>Oblique 45°</button>
        <button onClick={() => setRotation(90)}>Quarter-turn 90°</button>
      </section>
      <p>
        All model views use full light. Days are experimental steps, not a
        measured juniper age. The two model views share a physical scale; the
        photograph is fitted independently.
      </p>
      <section
        className={reference.views}
        aria-label="Reference and rotated model views"
      >
        <figure>
          <figcaption>
            <span>Your reference</span>
            <h2>A mature branch spray</h2>
          </figcaption>
          <a
            href="/images/juniper-reference/branch.png"
            target="_blank"
            rel="noreferrer"
            className={reference.photo}
          >
            <Image
              src="/images/juniper-reference/branch.png"
              alt="User-provided California juniper branch: older wood carries branched green shoots with unequal short laterals and close-set scales; a ruler appears below."
              width={1280}
              height={960}
            />
          </a>
          <p>
            Look at the hierarchy: older wood → branched green shoots → short
            laterals. Some junctions are hidden. The ruler is tilted and shoots
            extend out of its plane, so no 3D lengths or angles are inferred
            from this image.
          </p>
          <a
            className={reference.source}
            href="https://www.conifers.org/cu/Juniperus_californica.php"
            target="_blank"
            rel="noreferrer"
          >
            Identified twig photographs · C. J. Earle / Gymnosperm Database ↗
          </a>
        </figure>
        {projections.map((projection, i) => (
          <figure key={i}>
            <figcaption>
              <span>
                Generated · Seed {seed} · Day {day}
              </span>
              <h2>{i === 0 ? "Front view" : `Rotating view · ${rotation}°`}</h2>
            </figcaption>
            <div className={reference.drawing}>
              <BranchDrawing
                projection={projection}
                bounds={bounds}
                mode={mode}
                selected={axis.id}
                selectionWidth={1.2}
                onSelect={setSelected}
                label={`Reference model ${i === 0 ? "front" : "rotated"} view`}
              />
            </div>
            <p>
              {i === 0
                ? "Amber marks the measured shoot. The supporting wood and its two starting laterals are supplied, not grown from seed."
                : `The same geometry rotated ${rotation}° about the support axis. The starting shoots lie nearly in one plane, which appears edge-on at 90°. Projected overlaps do not establish physical collisions.`}
            </p>
          </figure>
        ))}
      </section>
      <div className={reference.finding} aria-label="Depth diagnosis">
        <strong>Why the quarter-turn looks clustered</strong>
        <p>
          The fixture starts almost flat: the upper and lower shoots point away
          from each other in height, with little depth. At 90° that height
          separation points into the screen. Their projected paths then overlap
          the support and each other. Current centerline span: height{" "}
          {extent.span.y.toFixed(2)} mm, depth {extent.span.z.toFixed(2)} mm.
          Try 45° and Bare structure to separate the camera effect from the
          branching pattern.
        </p>
        <p>
          The model also lacks spatial competition and directional growth
          response, so an orbit explains the drawing without establishing that
          this is a natural 3D arrangement.
        </p>
      </div>
      <section
        className={reference.horizon}
        aria-label="Long-horizon comparison"
      >
        <div>
          <p className={styles.eyebrow}>
            Same seed · Full light · Fixed growth units
          </p>
          <h2>Time continues. Branching stops.</h2>
          <p>
            These runs continue the same plant through 150 and 300 model days.
            Once its prescribed units finish, the shape stays fixed while
            assimilation and maintenance continue. No renewal, leaf turnover or
            storage capacity limit is modeled. This is a diagnostic extension,
            not a 300-day-old juniper prediction.
          </p>
        </div>
        <table className={reference.table}>
          <caption>Whole fixture, including the 34 mm supplied support</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Shoots</th>
              <th>Nodes</th>
              <th>Centerline length</th>
              <th>Reserve</th>
            </tr>
          </thead>
          <tbody>
            {horizons.map((h) => (
              <tr key={h.day}>
                <th>
                  <button
                    aria-pressed={day === h.day}
                    onClick={() => setDay(h.day)}
                  >
                    View day {h.day}
                  </button>
                </th>
                <td>{h.axes}</td>
                <td>{h.nodes}</td>
                <td>{h.length.toFixed(2)} mm</td>
                <td>{h.reserve.toFixed(2)} mg C</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section
        className={reference.measurements}
        aria-label="Built shoot measurements"
      >
        <div>
          <p className={styles.eyebrow}>Measured from generated geometry</p>
          <h2>{axis.id}</h2>
          <p>
            {axis.role} role · {axis.state}. Centerline lengths are sums of
            built internodes, not target lengths. A model growth unit is not yet
            established as equivalent to a botanical shoot unit.
          </p>
          <dl className={reference.metrics}>
            <div>
              <dt>Axis length</dt>
              <dd>{axis.length.toFixed(2)} mm</dd>
            </div>
            <div>
              <dt>Bare stem diameter</dt>
              <dd>{axis.stemDiameter.toFixed(2)} mm</dd>
            </div>
            <div>
              <dt>Mature internodes</dt>
              <dd>
                {mature.length
                  ? `${Math.min(...mature).toFixed(2)}–${Math.max(...mature).toFixed(2)} mm`
                  : "None yet"}
              </dd>
            </div>
            <div>
              <dt>Initiated / mature nodes</dt>
              <dd>
                {axis.internodes.length} / {mature.length}
              </dd>
            </div>
            <div>
              <dt>Angle to local parent</dt>
              <dd>
                {axis.insertionAngle === null
                  ? "Not measurable yet"
                  : `${axis.insertionAngle.toFixed(1)}°`}
              </dd>
            </div>
            <div>
              <dt>Length / parent length</dt>
              <dd>
                {axis.parentLengthRatio === null
                  ? "Not measurable yet"
                  : `${(axis.parentLengthRatio * 100).toFixed(1)}%`}
              </dd>
            </div>
          </dl>
        </div>
        <div>
          <h2>Lateral proportions</h2>
          {children.length ? (
            <table className={reference.table}>
              <caption>
                Direct children of {axis.id} at day {day}
              </caption>
              <thead>
                <tr>
                  <th>Shoot</th>
                  <th>Length</th>
                  <th>Of parent</th>
                  <th>Angle</th>
                </tr>
              </thead>
              <tbody>
                {children.map((c) => (
                  <tr key={c.id}>
                    <th>{c.id}</th>
                    <td>{c.length.toFixed(2)} mm</td>
                    <td>
                      {c.parentLengthRatio === null
                        ? "—"
                        : `${(c.parentLengthRatio * 100).toFixed(1)}%`}
                    </td>
                    <td>
                      {c.insertionAngle === null
                        ? "—"
                        : `${c.insertionAngle.toFixed(1)}°`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              {axis.role === "compact"
                ? "Compact shoots cannot form children under the current rules. This is an architectural restriction, not an observed biological endpoint."
                : "No laterals have formed yet. Advance the day to compare outgrowth."}
            </p>
          )}
          <p>
            Angles use the first nonzero child internode relative to the parent
            internode at its attachment. Initial extension angles belong to the
            supplied fixture. Compact insertion angles cluster near 37° because
            the release rule prescribes that angle; it has not been fitted to
            observations.
          </p>
        </div>
      </section>
      <section
        className={reference.evidence}
        aria-label="Botanical evidence and model gaps"
      >
        <p className={styles.eyebrow}>Evidence, then inference</p>
        <h2>What the references constrain</h2>
        <div className={reference.evidenceGrid}>
          <article>
            <h3>Ordinary shoots</h3>
            <p>
              Prigge & Gibson describe short internodes, three leaves per node
              and scale leaves 1–3 mm long. Our compact internodes are short,
              but all compact axes have the same node cap and cannot branch.
            </p>
            <a href={flora} target="_blank" rel="noreferrer">
              Species account · p. 1 ↗
            </a>
          </article>
          <article>
            <h3>Extension is not just stretching</h3>
            <p>
              The same account distinguishes whip shoots with awl-shaped leaves
              2.5–4 mm long and exposed stem. Both model roles still use one
              scale-leaf shape. The “extension” label does not make it a
              verified whip shoot.
            </p>
            <a href={flora} target="_blank" rel="noreferrer">
              Shoot types and leaf forms ↗
            </a>
          </article>
          <article>
            <h3>A range is not a growth rule</h3>
            <p>
              The account gives new shoot units under 25 mm long and 1.2–1.7 mm
              across, with stems initially under 0.5 mm diameter. Shoot width
              includes foliage; the bare-stem measurement above cannot be
              compared to it directly. None of these dimensions establishes our
              node caps, branching frequency or growth rate.
            </p>
            <a href={flora} target="_blank" rel="noreferrer">
              Organ dimensions ↗
            </a>
          </article>
        </div>
        <p>
          Accounts differ on the amount of leaf overlap: Prigge & Gibson
          describe slight overlap along a vertical row; the Adams description
          reproduced by the Gymnosperm Database allows none or slight overlap.
          We should not turn either into a universal percentage.
        </p>
      </section>
      <section className={reference.next}>
        <h2>The next model change to test</h2>
        <p>
          Separate shoot identity from a fixed branch generation. Compare
          continuing ordinary shoots, short laterals and extension shoots
          against identified examples, then test their allowed transitions on
          one small spray. A mature photograph cannot tell us when a bud
          activated or how many growth episodes made an axis. Keep transition
          timing and probabilities explicitly experimental until we have
          repeated observations.
        </p>
        <p>
          <a
            href="https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html"
            target="_blank"
            rel="noreferrer"
          >
            Helios reference ↗
          </a>{" "}
          · This comparison follows its distinction between measuring built
          organs and reporting parameter settings. It does not fit the
          photograph or change the growth engine.
        </p>
      </section>
    </main>
  );
}

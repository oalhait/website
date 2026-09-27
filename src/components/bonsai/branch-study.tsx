"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import {
  createBranchSpecimen,
  projectBranchSpecimen,
} from "@/lib/plant-growth/branch-specimen";
import type { BranchSpecimen } from "@/lib/plant-growth/branch-specimen";
import styles from "./branch-study.module.css";
import BranchDrawing, { branchViewModes as modes } from "./branch-drawing";

export default function BranchStudy({
  initialSpecimen,
}: {
  initialSpecimen: BranchSpecimen;
}) {
  const [specimen, setSpecimen] = useState(initialSpecimen);
  const [rotation, setRotation] = useState(0);
  const [selected, setSelected] = useState("shoot-3-1");
  const projection = useMemo(
    () => projectBranchSpecimen(specimen, rotation),
    [specimen, rotation],
  );
  const green = specimen.shoots.filter((s) => s.material === "green");
  const selectedShoot = specimen.shoots.find((s) => s.id === selected)!;
  const leafCount = specimen.shoots.reduce((n, s) => n + s.scales.length, 0);
  function rebuild(change: Partial<BranchSpecimen["config"]>) {
    setSpecimen(createBranchSpecimen({ ...specimen.config, ...change }));
    setSelected("shoot-3-1");
  }
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/experiments/tree-playground/growth">
          ← Growth laboratory
        </Link>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>
              California juniper · static branch study
            </p>
            <h1>One branch. Three ways of seeing it.</h1>
          </div>
          <p>
            A reference specimen, without simulated growth.
            <br />
            Remove the leaves, and the little green shoots are still there.
          </p>
        </div>
      </header>
      <p>
        <Link href="/experiments/tree-playground/branch-study/growth">
          Watch a branch develop beside this reference →
        </Link>
      </p>
      <section className={styles.controls} aria-label="Specimen controls">
        <div>
          <span className={styles.label}>Specimen {specimen.config.seed}</span>
          <button
            onClick={() =>
              rebuild({
                seed:
                  specimen.config.seed === 0xffffffff
                    ? 1
                    : specimen.config.seed + 1,
              })
            }
          >
            Another specimen ↗
          </button>
        </div>
        <label>
          Secondary shoots per spray{" "}
          <output>{specimen.config.shootsPerSpray}</output>
          <input
            aria-label="Secondary shoots per spray"
            type="range"
            min="2"
            max="5"
            step="1"
            value={specimen.config.shootsPerSpray}
            onChange={(e) =>
              rebuild({ shootsPerSpray: Number(e.target.value) })
            }
          />
        </label>
        <label>
          Target green shoot length{" "}
          <output>{specimen.config.shootLength} mm</output>
          <input
            aria-label="Target green shoot length"
            type="range"
            min="10"
            max="26"
            step="1"
            value={specimen.config.shootLength}
            onChange={(e) => rebuild({ shootLength: Number(e.target.value) })}
          />
        </label>
        <label>
          Rotate around the branch <output>{rotation}°</output>
          <input
            aria-label="Rotate around the branch"
            type="range"
            min="-90"
            max="90"
            step="5"
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </label>
      </section>
      <section
        className={styles.triptych}
        aria-label="Three synchronized branch views"
      >
        {modes.map((mode, index) => (
          <article key={mode.id} className={styles.panel}>
            <div className={styles.panelTitle}>
              <span>{index + 1}</span>
              <h2>{mode.title}</h2>
            </div>
            <div className={styles.drawing}>
              <BranchDrawing
                projection={projection}
                mode={mode.id}
                selected={selected}
                onSelect={setSelected}
              />
            </div>
            <p>{mode.description}</p>
          </article>
        ))}
      </section>
      <div className={styles.readout}>
        <span>One shared object · same angle & scale</span>
        <span>
          {specimen.shoots.filter((s) => s.material === "wood").length} woody
          axes · {green.length} green shoots ·{" "}
          {leafCount.toLocaleString("en-US")} scale leaves
        </span>
      </div>
      <section className={styles.details}>
        <div className={styles.magnifier}>
          <div>
            <p className={styles.eyebrow}>Look closer</p>
            <h2>A shoot, not a single leaf</h2>
            <p>
              Each overlapping shape is one scale leaf. Together they cover the
              slender stem.
            </p>
            <label>
              Inspect a green shoot
              <select
                aria-label="Inspect a green shoot"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {green.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · order {s.order}
                  </option>
                ))}
              </select>
            </label>
            <p className={styles.small}>
              Select a shoot above or choose one here. Amber marks the same
              shoot in all three views.
            </p>
            <p className={styles.small}>
              {selectedShoot.scales.length} scale leaves · attached to{" "}
              {selectedShoot.parentId} · coordinates in millimeters
            </p>
          </div>
          <div className={styles.closeup}>
            <BranchDrawing
              projection={projection}
              mode="leaves"
              selected={selected}
              detail
            />
          </div>
        </div>
        <div className={styles.reference}>
          <p className={styles.eyebrow}>Your reference</p>
          <h2>From branch to bush</h2>
          <div className={styles.photos}>
            <a
              href="/images/juniper-reference/branch.png"
              target="_blank"
              rel="noreferrer"
            >
              <Image
                src="/images/juniper-reference/branch.png"
                alt="User-provided close-up of woody juniper branch with densely branched scale-leaved shoots"
                width={1280}
                height={960}
              />
            </a>
            <a
              href="/images/juniper-reference/bush.png"
              target="_blank"
              rel="noreferrer"
            >
              <Image
                src="/images/juniper-reference/bush.png"
                alt="User-provided reference of a mature dense juniper bush"
                width={640}
                height={480}
              />
            </a>
          </div>
          <p>
            The close-up is the target for this study. The mature bush is the
            larger architectural question; this specimen does not yet generate
            that crown.
          </p>
        </div>
      </section>
      <section className={styles.assumptions}>
        <div>
          <h2>What this establishes</h2>
          <p>
            Connected shoots and leaves are explicit parts of one 3D object.
            Camera changes and leaf coverage do not add branches. A seed
            reproduces the same specimen.
          </p>
        </div>
        <div>
          <h2>What remains a hypothesis</h2>
          <p>
            This is a static, reference-driven specimen—not output from the
            growth engine. Branch placement, proportions and density are
            authored rules. The scale is assumed, not measured from the photo.
            Growth, aging and whole-bush structure remain separate work.
          </p>
          <a
            href="https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Botanical description: compact shoots & overlapping scales ↗
          </a>
        </div>
      </section>
    </main>
  );
}

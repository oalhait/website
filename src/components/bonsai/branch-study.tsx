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

type Projection = ReturnType<typeof projectBranchSpecimen>;
type Mode = "structure" | "shoots" | "leaves";
const number = (n: number) => Number(n.toFixed(4));
const point = (p: { x: number; y: number }) => `${number(p.x)},${number(p.y)}`;
const modes: { id: Mode; title: string; description: string }[] = [
  {
    id: "structure",
    title: "Bare structure",
    description: "Every woody branch and green shoot, with its leaves removed.",
  },
  {
    id: "shoots",
    title: "Wood & living shoots",
    description: "Older wood in brown. Leaf-bearing shoots in green.",
  },
  {
    id: "leaves",
    title: "Scale-leaf coverage",
    description: "The same shoots wrapped in small, overlapping leaves.",
  },
];
function BranchDrawing({
  projection,
  mode,
  selected,
  onSelect,
  detail = false,
}: {
  projection: Projection;
  mode: Mode;
  selected: string;
  onSelect?: (id: string) => void;
  detail?: boolean;
}) {
  const focus = projection.shoots.find((s) => s.id === selected)!;
  const visible = detail ? [focus] : projection.shoots;
  const b = detail
    ? {
        x: Math.floor(Math.min(...focus.points.map((p) => p.x))) - 4,
        y: Math.floor(Math.min(...focus.points.map((p) => p.y))) - 4,
        width:
          Math.ceil(
            Math.max(...focus.points.map((p) => p.x)) -
              Math.min(...focus.points.map((p) => p.x)),
          ) + 8,
        height:
          Math.ceil(
            Math.max(...focus.points.map((p) => p.y)) -
              Math.min(...focus.points.map((p) => p.y)),
          ) + 8,
      }
    : projection.bounds;
  return (
    <svg
      viewBox={`${b.x} ${b.y} ${b.width} ${b.height}`}
      role="img"
      aria-label={
        detail
          ? `Scale leaves on ${selected}`
          : modes.find((m) => m.id === mode)!.title
      }
    >
      {visible.map((shoot) => {
        const path = `M ${shoot.points.map(point).join(" L ")}`;
        const color =
          mode === "structure"
            ? "#69746d"
            : shoot.material === "wood"
              ? "#796454"
              : "#63805a";
        return (
          <g key={shoot.id} data-shoot-id={shoot.id}>
            <title>{`${shoot.id} · ${shoot.material === "wood" ? "older wood" : "green shoot"} · branching order ${shoot.order}`}</title>
            {selected === shoot.id && !detail && (
              <path
                d={path}
                fill="none"
                stroke="#bc8d44"
                strokeWidth={3.5}
                opacity={0.45}
                strokeLinecap="round"
              />
            )}
            <path
              d={path}
              fill="none"
              stroke={color}
              data-centerline={shoot.id}
              strokeWidth={shoot.radius * 2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {shoot.material === "wood" && mode !== "structure" && (
              <path
                d={path}
                fill="none"
                stroke="#af9b7f"
                strokeWidth={shoot.radius * 0.35}
                strokeDasharray="2.1 1.3 4 .8"
                opacity={0.65}
              />
            )}
            {mode === "leaves" &&
              [...shoot.scales]
                .filter((scale) => scale.normal.z >= -0.1)
                .sort((a, b) => a.points[0].z - b.points[0].z)
                .map((scale, i) => {
                  const [base, left, tip, right] = scale.points;
                  return (
                    <path
                      key={i}
                      d={`M ${point(base)} Q ${point(left)} ${point(tip)} Q ${point(right)} ${point(base)} Z`}
                      fill={
                        scale.shade < 0.33
                          ? "#658052"
                          : scale.shade < 0.66
                            ? "#7e9866"
                            : "#8ca375"
                      }
                      stroke="#c2cfa1"
                      strokeWidth={0.09}
                      strokeLinejoin="round"
                    />
                  );
                })}
            {!detail && onSelect && shoot.material === "green" && (
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={3}
                onClick={() => onSelect(shoot.id)}
                style={{ cursor: "pointer" }}
              />
            )}
          </g>
        );
      })}
      {!detail && (
        <g stroke="#79867b" strokeWidth={0.35} fill="#617168">
          <path
            d={`M ${b.x + 7} ${b.y + b.height - 6} h 10 m -10 -1.5 v 3 m 10 -3 v 3`}
            fill="none"
          />
          <text x={b.x + 7} y={b.y + b.height - 9} stroke="none" fontSize="2.4">
            10 mm · assumed dimensions
          </text>
        </g>
      )}
    </svg>
  );
}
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

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { measureHeliosFrame, projectHeliosPoint } from "./helios-proof-view";
import type { HeliosFrame, HeliosPoint, HeliosProof } from "./helios-proof-view";
import styles from "./branch-study.module.css";
import study from "./helios-proof-study.module.css";

function Drawing({ frame, yaw, elevation, height, title }: {
  frame: HeliosFrame; yaw: number; elevation: number; height: number; title: string;
}) {
  const geometry = useMemo(() => {
    const project = (p: HeliosPoint) => projectHeliosPoint(p, yaw, elevation);
    return frame.shoots.flatMap(s => s.nodes.flatMap(n => [
      ...n.centerline.slice(1).map((end, i) => {
        const points = [project(n.centerline[i]), project(end)];
        return { points, depth: (points[0][2] + points[1][2]) / 2, wood: true, width: n.radius * 2, shade: 0 };
      }),
      ...(n.petioles ?? []).flatMap(p => p.centerline.slice(1).map((end, i) => {
        const points = [project(p.centerline[i]), project(end)];
        return { points, depth: (points[0][2] + points[1][2]) / 2, wood: true, width: p.radius * 2, shade: 0 };
      })),
      ...n.leaves.flatMap(l => l.faces.map(face => {
        const points = face.map(project);
        return { points, depth: points.reduce((sum, p) => sum + p[2], 0) / points.length, wood: false, width: 0,
          shade: (n.index % 3) * 3 + (l.slot % 2) * 5 + (1 - l.fraction) * 12 };
      })),
    ])).sort((a, b) => a.depth - b.depth);
  }, [frame, yaw, elevation]);
  const top = -height * (0.525 + 0.35 * Math.cos(elevation * Math.PI / 180));
  return <svg viewBox={`${-height * 0.65} ${top} ${height * 1.3} ${height * 1.05}`} role="img" aria-label={title}>
    <title>{title}</title>
    {geometry.map((g, i) => g.wood
      ? <polyline key={i} points={g.points.map(p => `${p[0]},${p[1]}`).join(" ")} fill="none" stroke="#89734e" strokeWidth={g.width} strokeLinecap="round" />
      : <polygon key={i} points={g.points.map(p => `${p[0]},${p[1]}`).join(" ")} fill={`hsl(95 24% ${36 + g.shade}%)`} />)}
  </svg>;
}

function Whorl({ frame, index }: { frame: HeliosFrame; index: number }) {
  const node = frame.shoots[0].nodes[index];
  const origin = node.centerline.at(-1)!;
  const dots = node.leaves.filter(l => l.leaflet === 0).map(l => {
    const [x, y] = l.direction;
    const length = Math.hypot(x, y);
    return [x / length, y / length];
  });
  const isolated: HeliosFrame = { day: frame.day, shoots: [{ ...frame.shoots[0], nodes: [{ ...node,
    petioles: [],
    centerline: node.centerline.map(p => p.map((v, i) => v - origin[i]) as HeliosPoint),
    leaves: node.leaves.map(l => ({ ...l, faces: l.faces.map(face => face.map(p => p.map((v, i) => v - origin[i]) as HeliosPoint)) })),
  }] }] };
  return <div className={study.whorl}>
    <Drawing frame={isolated} yaw={0} elevation={90} height={1.4} title={`Top view of node ${index + 1}`} />
    <svg viewBox="-1.4 -1.4 2.8 2.8" role="img" aria-label="Leaf attachment directions">
      <circle r="0.95" fill="none" stroke="#bdcabc" strokeWidth=".015" />
      {dots.map(([x, y], i) => <g key={i}>
        <line x2={x * .95} y2={-y * .95} stroke="#8c764d" strokeWidth=".015" />
        <circle cx={x * .95} cy={-y * .95} r=".075" fill={['#3f643a', '#ac7034', '#7a698f'][i % 3]} />
        <text x={x * 1.2} y={-y * 1.2} textAnchor="middle" dominantBaseline="central" fontSize=".14" fill="#2d4539">{i + 1}</text>
      </g>)}
    </svg>
  </div>;
}

export default function HeliosProofStudy({ upstream, patched }: { upstream: HeliosProof; patched: HeliosProof }) {
  const [specimen, setSpecimen] = useState("ordinary");
  const [requestedDay, setDay] = useState(16);
  const [yaw, setYaw] = useState(45);
  const [elevation, setElevation] = useState(15);
  const [requestedNode, setNode] = useState(2);
  const selected = patched.cases.find(c => c.name === specimen)!;
  const day = Math.min(requestedDay, selected.frames.at(-1)!.day);
  const frames = [upstream, patched].map(p => p.cases.find(c => c.name === specimen)!.frames.find(f => f.day === day)!);
  const node = Math.min(requestedNode, frames[1].shoots[0].nodes.length - 1);
  const titles = { ordinary: "Ordinary juniper shoot", whip: "Juniper whip shoot", bean: "Bean · Helios library" };
  const height = specimen === "ordinary" ? 13 : specimen === "whip" ? 38 : 360;

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/experiments/tree-playground/branch-study/resources/reference">← Juniper reference comparison</Link>
      <div className={styles.intro}>
        <div><p className={styles.eyebrow}>Native Helios experiment · Organ development</p><h1>Can the engine grow the right leaves?</h1></div>
        <p>Geometry exported from the C++ simulation. Compare the original engine with a small local correction, through time and from any angle.</p>
      </div>
    </header>
    <div className={study.finding}>
      <strong>Three leaf directions. Two overlapped.</strong>
      <p>The original build repeats one direction after the first juniper node. The local patch keeps all three leaves 120° apart and stops hidden stalks reappearing during expansion. Bean is an unchanged control.</p>
    </div>
    <section className={study.controls} aria-label="Helios experiment controls">
      <label>Specimen<select aria-label="Helios specimen" value={specimen} onChange={e => setSpecimen(e.target.value)}>
        {Object.entries(titles).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select></label>
      <label>Model day<select aria-label="Helios day" value={day} onChange={e => setDay(Number(e.target.value))}>
        {selected.frames.map(f => <option key={f.day} value={f.day}>{f.day}</option>)}
      </select></label>
      <label>Rotate <output>{yaw}°</output><input aria-label="Helios rotation" type="range" min="0" max="360" value={yaw} onChange={e => setYaw(Number(e.target.value))} /></label>
      <label>Look down <output>{elevation}°</output><input aria-label="Helios elevation" type="range" min="0" max="90" value={elevation} onChange={e => setElevation(Number(e.target.value))} /></label>
    </section>
    <div className={study.presets}><button onClick={() => { setYaw(0); setElevation(0); }}>Front</button><button onClick={() => { setYaw(90); setElevation(0); }}>Quarter-turn</button><button onClick={() => { setYaw(45); setElevation(25); }}>Oblique</button><button onClick={() => setElevation(90)}>Down the shoot</button></div>
    {specimen === "bean" && <p>The bean checks branching and simple versus compound leaf arrangement. This viewer omits its leaf texture masks, so the angular surfaces show mesh boundaries rather than the final leaf outline.</p>}
    <section className={study.views} aria-label="Native Helios comparison">
      {frames.map((frame, i) => {
        const metrics = measureHeliosFrame(frame);
        return <figure key={i}>
          <figcaption><span>{i === 0 ? "UNMODIFIED UPSTREAM" : "LOCAL PATCH · 12 CHECKS PASS"}</span><h2>{i === 0 ? "Original Helios" : "Corrected attachments"}</h2></figcaption>
          <div className={study.drawing}><Drawing frame={frame} yaw={yaw} elevation={elevation} height={height} title={`${i === 0 ? "Original" : "Corrected"} ${specimen} at day ${day}`} /></div>
          <dl className={study.metrics}><div><dt>Nodes</dt><dd>{metrics.nodes}</dd></div><div><dt>Leaves / leaflets</dt><dd>{metrics.leaves}</dd></div><div><dt>Still expanding</dt><dd>{metrics.expandingLeaves}</dd></div><div><dt>Stem length</dt><dd>{metrics.length.toFixed(2)} mm</dd></div></dl>
          {specimen !== "bean" && <Whorl frame={frame} index={node} />}
        </figure>;
      })}
    </section>
    {specimen !== "bean" && <label className={study.node}>Inspect one node from above <select aria-label="Helios inspected node" value={node} onChange={e => setNode(Number(e.target.value))}>{frames[1].shoots[0].nodes.map((n, i) => <option key={i} value={i}>Node {i + 1} · {n.age.toFixed(0)} model days old</option>)}</select><span>The colored dots mark attachment directions. Overlapping dots expose the repeated direction even when leaves hide each other.</span></label>}
    <section className={study.notes}>
      <div><h2>What this proves</h2><p>Helios can initiate nodes while existing stems and leaves expand at separate rates. A custom prototype supplies the scale or awl shape. The same native engine grows the library bean’s simple and compound foliage.</p></div>
      <div><h2>What it doesn’t prove</h2><p>These juniper shoots have twelve prescribed nodes and no lateral buds. Dimensions and timing are experimental. This is an organ test, not a bush, seedling, or prediction of California juniper growth. Resources and environmental responses are not enabled here.</p></div>
      <div><h2>The shared TypeScript experiment</h2><p>Carry the measured attachment and expansion contracts into one shared TypeScript engine. Species definitions must express different leaf arrangements, bud decisions, and shoot transitions. A complete bush comes after those rules hold up across species and views.</p><Link href="/experiments/tree-playground/growth/shared">Open the shared development core →</Link></div>
    </section>
    <p className={study.provenance}>Native seed 1 · Helios {patched.upstream.slice(0, 8)} · Custom juniper prototypes · Bean mesh resolution reduced · Fixed camera scale within each specimen · Model days are uncalibrated. The two views contain the same organ counts; the patch changes placement and stalk visibility.</p>
  </main>;
}

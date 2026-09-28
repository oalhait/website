'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { advancePlantModel, createPlantModel } from '@/lib/plant-growth/development';
import { juniperDefinition, beanDefinition } from '@/lib/plant-growth/development-species';
import { geometryBounds, modelGeometry } from '@/lib/plant-growth/development-geometry';
import type { ModelGeometry } from '@/lib/plant-growth/development-geometry';
import { svgNumber } from './plant-svg';
import { projectHeliosPoint } from './helios-proof-view';
import type { Vec3 } from '@/lib/plant-growth';
import styles from './branch-study.module.css';
import study from './shared-development-study.module.css';

const stages = [0, 5, 15, 30, 75, 150, 300];
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
const reasons: Record<string, string> = {
  'shoot-born': 'A shoot has started from this bud.',
  'node-initiation': 'The apex is accumulating time toward its next node.',
  'unit-expanding': 'This growth unit has all its nodes; its last internode is still elongating.',
  'unit-rest': 'This growth unit is resting before its next unit starts.',
  'unit-resumed': 'A new growth unit has started on this same axis.',
  'terminal-unit-complete': 'This definition ends the axis after its final growth unit.',
  'environment-limited': 'The prescribed environment supplies no growth capacity.',
  'bud-immature': 'The bud is too young, or its supporting leaf is not expanded enough.',
  'below-bud-threshold': 'Local capacity and apical inhibition leave this bud below its sampled threshold.',
  'unit-branch-allocation': 'Other buds have used this growth unit’s lateral branch allowance.',
  'bud-released': 'The bud passed its threshold and started a child shoot.',
  'bud-expired': 'The bud exceeded its prescribed viability window without growing.',
};

function Drawing({ geometry, bounds, yaw, elevation, foliage, selected, title }: {
  geometry: ModelGeometry; bounds: ReturnType<typeof geometryBounds>; yaw: number; elevation: number;
  foliage: boolean; selected?: string; title: string;
}) {
  const shapes = useMemo(() => {
    const project = (v: Vec3) => projectHeliosPoint([v.x-bounds.center.x, v.y-bounds.center.y, v.z-bounds.center.z], yaw, elevation);
    const lines = [...geometry.stems, ...(foliage ? geometry.stalks : [])].map(s => {
      const points = [project(s.start), project(s.end)];
      return { key: `${s.nodeId}:${s.start.x}:${s.end.x}:${s.end.y}:${s.end.z}`, points, depth: (points[0][2]+points[1][2])/2,
        width: Math.max(s.radius * 2, bounds.radius / 350), color: selected === s.axisId ? '#b36b32' : s.young ? '#667854' : '#87714e', line: true };
    });
    const leaves = foliage ? geometry.leaves.flatMap((l, i) => l.faces.map((face, j) => {
      const points = face.map(project);
      return { key: `leaf-${i}-${j}`, points, depth: points.reduce((sum,p)=>sum+p[2],0)/points.length,
        width: 0, color: `hsl(${svgNumber(91 + l.shade * 12)} 25% ${svgNumber(32 + l.shade * 10 + (j % 2) * 5 + (1-l.fraction) * 12)}%)`, line: false };
    })) : [];
    return [...lines, ...leaves].sort((a,b)=>a.depth-b.depth);
  }, [geometry, bounds, yaw, elevation, foliage, selected]);
  const r = bounds.radius * 1.08;
  return <svg viewBox={`${svgNumber(-r)} ${svgNumber(-r)} ${svgNumber(r*2)} ${svgNumber(r*2)}`} role="img" aria-label={title}>
    <title>{title}</title>
    {shapes.map((s,i) => s.line
      ? <polyline key={`line-${i}`} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill="none" stroke={s.color} strokeWidth={svgNumber(s.width)} strokeLinecap="round" />
      : <polygon key={s.key} points={s.points.map(p=>`${svgNumber(p[0])},${svgNumber(p[1])}`).join(' ')} fill={s.color} />)}
  </svg>;
}

export default function SharedDevelopmentStudy() {
  const [species, setSpecies] = useState('juniper');
  const [day, setDay] = useState(75);
  const [seed, setSeed] = useState(1);
  const [light, setLight] = useState(1);
  const [yaw, setYaw] = useState(25);
  const [elevation, setElevation] = useState(15);
  const [foliage, setFoliage] = useState(true);
  const [fit, setFit] = useState(true);
  const [axisId, setAxisId] = useState('axis-0');
  const [nodeIndex, setNodeIndex] = useState(0);
  const definition = species === 'juniper' ? juniperDefinition : beanDefinition;
  const ensemble = useMemo(() => seeds.map(s => {
    let p = createPlantModel(definition, s);
    return stages.map(t => {
      p = advancePlantModel(p, t - p.day, () => ({ light, water: 1, temperatureC: 22 }));
      return { plant: p, geometry: modelGeometry(p) };
    });
  }), [definition, light]);
  const fixedBounds = useMemo(() => geometryBounds(ensemble.flatMap(s=>s.map(f=>f.geometry))), [ensemble]);
  const specimen = ensemble[seed-1][stages.indexOf(day)], plant = specimen.plant;
  const currentBounds = useMemo(() => geometryBounds([specimen.geometry]), [specimen.geometry]);
  const bounds = fit ? currentBounds : fixedBounds;
  const axis = plant.axes.find(a=>a.id===axisId) ?? plant.axes[0];
  const node = axis.nodes[Math.min(nodeIndex, axis.nodes.length-1)];
  const buds = plant.buds.filter(b=>b.axisId===axis.id && b.nodeIndex===node.index);
  const originBud = plant.buds.find(b=>b.id===axis.parentBudId);
  const nodes = plant.axes.flatMap(a=>a.nodes);
  const rules = definition.shoots[axis.type];
  const axisEvents = plant.events.filter(e=>e.axisId===axis.id && e.organId===axis.id);
  const changeDay = (value: number) => { setDay(value); setNodeIndex(0); };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(plant, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `${definition.id}-seed-${seed}-day-${day}.json`; a.click(); URL.revokeObjectURL(url);
  };

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/experiments/tree-playground/branch-study/resources/helios">← Native Helios proof</Link>
      <div className={styles.intro}>
        <div><p className={styles.eyebrow}>Plant development · Shared TypeScript core</p><h1>One engine. Different ways to grow.</h1></div>
        <p>A branching juniper spray and a bean shoot, grown from persistent nodes and buds. Follow what appears, what expands, and what waits.</p>
      </div>
    </header>
    <p className={study.scope}><strong>Development experiment.</strong> These are small shoot systems, not seed germination or mature plants. “Days” are model time; the species rules and environmental response are uncalibrated hypotheses.</p>
    <section className={study.controls} aria-label="Shared development controls">
      <label>Species<select aria-label="Plant species" value={species} onChange={e=>{setSpecies(e.target.value);setAxisId('axis-0');setNodeIndex(0);}}><option value="juniper">California juniper</option><option value="bean">Bean</option></select></label>
      <label>Seed<select aria-label="Plant seed" value={seed} onChange={e=>{setSeed(Number(e.target.value));setAxisId('axis-0');}}>{seeds.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
      <label>Model day<select aria-label="Model day" value={day} onChange={e=>changeDay(Number(e.target.value))}>{stages.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
      <label>Light throughout the run<select aria-label="Prescribed light" value={light} onChange={e=>setLight(Number(e.target.value))}><option value={1}>Full input · 1.0</option><option value={0.5}>Half input · 0.5</option><option value={0}>No input · 0.0</option></select></label>
    </section>
    <div className={study.toolbar}>
      <div className={study.buttons}>{[30,150,300].map(d=><button key={d} aria-pressed={day===d} onClick={()=>changeDay(d)}>Day {d}</button>)}</div>
      <div className={study.buttons}><button onClick={()=>setFoliage(!foliage)}>{foliage ? 'Show skeleton' : 'Show foliage'}</button><button onClick={()=>setFit(!fit)}>{fit ? 'Use shared scale' : 'Fit this specimen'}</button></div>
    </div>
    <section className={study.workspace}>
      <figure className={study.specimen}>
        <figcaption><span>{definition.name} · seed {seed}</span><strong>Day {plant.day}</strong></figcaption>
        <div className={study.drawing}><Drawing geometry={specimen.geometry} bounds={bounds} yaw={yaw} elevation={elevation} foliage={foliage} selected={axis.id} title={`${definition.name} seed ${seed}, day ${day}, ${foliage?'foliage':'skeleton'}, rotation ${yaw} degrees`} /></div>
        <div className={study.viewControls}>
          <label>Rotate <output>{yaw}°</output><input aria-label="Plant rotation" type="range" min="0" max="360" value={yaw} onChange={e=>setYaw(Number(e.target.value))}/></label>
          <label>Look down <output>{elevation}°</output><input aria-label="Plant elevation" type="range" min="0" max="90" value={elevation} onChange={e=>setElevation(Number(e.target.value))}/></label>
        </div>
        <div className={study.buttons}><button onClick={()=>{setYaw(0);setElevation(0);}}>Front</button><button onClick={()=>{setYaw(90);setElevation(0);}}>Quarter-turn</button><button onClick={()=>{setYaw(25);setElevation(15);}}>Oblique</button><button onClick={()=>setElevation(90)}>Top</button></div>
        <p>{fit ? 'Camera fits this specimen. Use shared scale to compare absolute size.' : 'Fixed bounds across all eight seeds and seven ages for this species and light input.'} Frame width {(bounds.radius*2.16).toFixed(1)} mm. Orange stems mark the inspected axis.</p>
      </figure>
      <aside className={study.inspector}>
        <p className={styles.eyebrow}>Inside this shoot</p>
        <h2>What is growing, and why?</h2>
        <dl className={study.metrics}><div><dt>Shoots</dt><dd>{plant.axes.length}</dd></div><div><dt>Nodes</dt><dd>{nodes.length}</dd></div><div><dt>Retained leaflets</dt><dd>{specimen.geometry.leaves.length}</dd></div><div><dt>Expanding stems</dt><dd>{nodes.filter(n=>n.stemFraction<1).length}</dd></div></dl>
        <label>Inspect axis<select aria-label="Inspect axis" value={axis.id} onChange={e=>{setAxisId(e.target.value);setNodeIndex(0);}}>{plant.axes.map(a=><option key={a.id} value={a.id}>{a.id} · {a.type} · {a.state}</option>)}</select></label>
        <p><strong>{axis.type} · {axis.state}</strong><br/>{reasons[axis.reason] ?? axis.reason}</p>
        <dl className={study.facts}>
          <div><dt>Started</dt><dd>Day {axis.bornDay}{axis.parentAxisId ? ` · ${axis.parentAxisId}, node ${axis.parentNode!+1}` : ' · initial shoot'}</dd></div>
          <div><dt>Current growth unit</dt><dd>{axis.unit+1} · {axis.unitNodeCount}/{axis.targetNodes} nodes</dd></div>
          <div><dt>Relative activity</dt><dd>{axis.activity.toFixed(3)} · prescribed, not carbon</dd></div>
          {axis.state==='resting' && <div><dt>Rest ends</dt><dd>Day {axis.restUntil}</dd></div>}
        </dl>
        {originBud?.decision && <p>Origin bud released with readiness {originBud.decision.readiness.toFixed(3)} against threshold {originBud.threshold.toFixed(3)}, at light {originBud.decision.environment.light.toFixed(1)}.</p>}
        <label>Inspect node<select aria-label="Inspect node" value={node.index} onChange={e=>setNodeIndex(Number(e.target.value))}>{axis.nodes.map(n=><option key={n.id} value={n.index}>Node {n.index+1} · {n.type} · born day {n.bornDay}</option>)}</select></label>
        <p>Stem {(node.stemFraction*100).toFixed(0)}% expanded · leaf {(node.leafFraction*100).toFixed(0)}% expanded · foliage {node.leafState}.</p>
        <div className={study.buds}>{buds.map(b=><div key={b.id}><strong>Bud {b.slot+1} · {b.state}</strong><p>{reasons[b.reason]}</p>{b.decision && <small>Day {b.decision.day} · readiness {b.decision.readiness.toFixed(3)} / threshold {b.threshold.toFixed(3)}</small>}{b.childAxisId && <button onClick={()=>{setAxisId(b.childAxisId!);setNodeIndex(0);}}>Inspect {b.childAxisId}</button>}</div>)}</div>
        <details><summary>Axis history · {axisEvents.length} events</summary><ol className={study.events}>{axisEvents.map((e,i)=><li key={i}><strong>Day {e.day}</strong> {reasons[e.reason] ?? e.reason}</li>)}</ol></details>
        <button onClick={download}>Export this plant object</button>
      </aside>
    </section>
    {specimen.geometry.leaves.length===0 && <p className={study.scope}>No visible foliage remains under this definition’s prescribed leaf lifespan. Leaf shedding does not simulate whole-plant death, flowering, fruiting, or an annual life cycle.</p>}
    <section className={study.section} aria-label="Growth through time">
      <h2>The same seed through time</h2><p>All three views use the same scale and camera. Rotate above to check whether branches separate in depth.</p>
      <div className={study.timeline}>{[30,150,300].map(d=>{
        const f=ensemble[seed-1][stages.indexOf(d)];
        return <button key={d} aria-label={`Inspect day ${d}`} onClick={()=>changeDay(d)} aria-pressed={day===d}>
          <span>DAY {d}</span><Drawing geometry={f.geometry} bounds={fixedBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Seed ${seed} skeleton at day ${d}`}/><strong>{f.plant.axes.length} shoots · {f.geometry.stems.length} nodes</strong>
        </button>;
      })}</div>
    </section>
    <section className={study.section} aria-label="Seed comparison">
      <h2>Eight seeds, the same rules</h2><p>Day {day} · skeletons at shared scale. Select a seed to inspect its leaves and buds above. No seed was selected for appearance.</p>
      <div className={study.gallery}>{ensemble.map((frames,i)=>{
        const f=frames[stages.indexOf(day)];
        return <button key={i} aria-label={`Inspect seed ${i+1}`} aria-pressed={seed===i+1} onClick={()=>{setSeed(i+1);setAxisId('axis-0');setNodeIndex(0);}}>
          <span>SEED {i+1}</span><Drawing geometry={f.geometry} bounds={fixedBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Seed ${i+1} skeleton at day ${day}`}/><strong>{f.plant.axes.length} shoots · {f.geometry.stems.length} nodes</strong>
        </button>;
      })}</div>
    </section>
    <section className={study.method}>
      <div><h2>What the core shares</h2><p>Node initiation, independent stem and leaf expansion, attachment through elongation, persistent axillary buds, growth-unit rest and renewal, leaf aging, seeded variation, and explicit computational limits. Both specimens run exactly the same loop.</p><p>Current run: {plant.status}. Water 1.0 and temperature 22°C are constant. Light is prescribed everywhere; there is no sun geometry, interception, or self-shading.</p></div>
      <div><h2>What the species supplies</h2><p>Leaf arrangement and shape, shoot transitions, dimensions, rates, bud delays and thresholds, branch allowances, and longevity. The inspected {axis.type} unit allows {rules.buds.maxLaterals.join('–')} laterals; its node interval is {rules.interval} model days at full activity.</p><p>Juniper starts as an awl-bearing extension and continues with scale-bearing ordinary units. Bean moves from opposite simple leaves to compound foliage. The transitions and timing here are test definitions, not verified species predictions.</p></div>
      <div><h2>What still needs evidence</h2><p>Bud locations and viability, growth-unit frequency, branch competition, leaf retention, and responses to light and water. There is no carbon budget, root system, secondary thickening, damage response, or wiring. A realistic mature bush remains a separate validation target.</p><Link href="/experiments/tree-playground/branch-study/resources/helios">Compare the native Helios organ experiment →</Link></div>
    </section>
  </main>;
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { youngJuniperDefinition, youngLemonDefinition } from '@plant-genesis/core/juvenile-species';
import { geometryBounds, modelGeometry } from '@plant-genesis/core/geometry';
import { studyAges, studySeeds, studyScene, type StudySettings, type StudyFrame } from '../../lib/plant-growth/juvenile-study';
import PlantDrawing from './plant-drawing';
import { subscribeStudyWorker } from './juvenile-worker';
import styles from './branch-study.module.css';
import study from './shared-development-study.module.css';

export default function JuvenileGrowthStudy() {
  const [species, setSpecies] = useState('juniper');
  const [settings, setSettings] = useState<StudySettings>({ environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: true });
  const [runs, setRuns] = useState<Record<number, StudyFrame[]>>({});
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [seed, setSeed] = useState(1);
  const [age, setAge] = useState(150);
  const [yaw, setYaw] = useState(25);
  const [elevation, setElevation] = useState(15);
  const [foliage, setFoliage] = useState(true);
  const [fit, setFit] = useState(true);
  const [axisId, setAxisId] = useState('axis-0');
  const definition = species === 'juniper' ? youngJuniperDefinition : youngLemonDefinition;
  useEffect(() => {
    setRuns({}); setError(''); setElapsed(0);
    const worker = new Worker(new URL('./juvenile-study.worker.ts', import.meta.url));
    return subscribeStudyWorker(worker, { definition, settings }, message => {
      if (message.error) { setError(message.error); return; }
      const { seed: completedSeed, frames, elapsedMs } = message;
      if (completedSeed && frames) setRuns(previous => ({ ...previous, [completedSeed]: frames }));
      if (elapsedMs !== undefined) setElapsed(elapsedMs);
    }, setError);
  }, [definition, settings]);
  const frames = runs[seed];
  const frame = frames?.find(f => f.requestedDay === age);
  const plant = frame?.plant;
  const geometry = useMemo(() => plant ? modelGeometry(plant) : null, [plant]);
  const selectedGeometries = useMemo(() => frames?.map(f => modelGeometry(f.plant)) ?? [], [frames]);
  const timelineBounds = useMemo(() => geometryBounds(selectedGeometries), [selectedGeometries]);
  const gallery = useMemo(() => studySeeds.map(s => {
    const f = runs[s]?.find(f => f.requestedDay === age);
    return f ? { seed: s, frame: f, geometry: modelGeometry(f.plant) } : null;
  }), [runs, age]);
  const galleryBounds = useMemo(() => geometryBounds(gallery.flatMap(f => f ? [f.geometry] : [])), [gallery]);
  const bounds = useMemo(() => fit && geometry ? geometryBounds([geometry]) : galleryBounds, [fit, geometry, galleryBounds]);
  const axis = plant?.axes.find(a => a.id === axisId) ?? plant?.axes[0];
  const leafLight = frame?.leafLight;
  const axisLight = leafLight?.axes.find(a => a.axisId === axis?.id);
  const change = <K extends keyof StudySettings>(key: K, value: StudySettings[K]) => setSettings(previous => ({ ...previous, [key]: value }));
  const exportPlant = () => {
    if (!plant) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'plant-study-v1', settings, scene: settings.environment === 'uniform' ? null : studyScene(settings), plant }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `${definition.id}-${seed}-${plant.day}.json`; link.click(); URL.revokeObjectURL(url);
  };
  const completed = Object.keys(runs).length;

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/experiments/tree-playground/growth/shared">← Original shoot experiments</Link>
      <div className={styles.intro}><div><p className={styles.eyebrow}>Plant genesis · young woody plants</p><h1>From one shoot to a branching plant.</h1></div><p>Follow a young juniper or lemon through repeated growth. Compare structures across seeds, then test what changes with light.</p></div>
    </header>
    <p className={study.scope}><strong>Architectural hypotheses.</strong> Growth begins with one prescribed shoot. Germination and the seedling leaf-stage transition are not modeled. Model days are not calibrated calendar ages. Branching, timing, and environmental responses still need validation.</p>
    <section className={study.controls} aria-label="Young plant controls">
      <label>Plant<select aria-label="Young plant species" value={species} onChange={e => { setSpecies(e.target.value); setAxisId('axis-0'); }}><option value="juniper">California juniper</option><option value="lemon">Lemon</option></select></label>
      <label>Seed<select aria-label="Young plant seed" value={seed} onChange={e => { setSeed(Number(e.target.value)); setAxisId('axis-0'); }}>{studySeeds.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Model day<select aria-label="Young plant day" value={age} onChange={e => setAge(Number(e.target.value))}>{studyAges.map(d => <option key={d}>{d}</option>)}</select></label>
      <label>Environment<select aria-label="Growth environment" value={settings.environment} onChange={e => change('environment', e.target.value as StudySettings['environment'])}><option value="uniform">Uniform exposure · no scene</option><option value="sky">Sun + sky · foliage interception</option><option value="wall">Sun + sky · nearby wall</option></select></label>
      <label>Available light<select aria-label="Available light" value={settings.light} onChange={e => change('light', Number(e.target.value))}><option value={1}>Full input</option><option value={0.5}>Half input</option><option value={0}>No input</option></select></label>
      <label>Water input<select aria-label="Water input" value={settings.water} onChange={e => change('water', Number(e.target.value))}><option value={1}>1.0</option><option value={0.5}>0.5</option></select></label>
      <label>Temperature<select aria-label="Temperature" value={settings.temperatureC} onChange={e => change('temperatureC', Number(e.target.value))}><option value={22}>22°C</option><option value={10}>10°C</option><option value={35}>35°C</option></select></label>
      <label>Supporting wood<select aria-label="Supporting wood" value={settings.wood ? 'on' : 'off'} onChange={e => change('wood', e.target.value === 'on')}><option value="on">Area-based thickening</option><option value="off">Initial radii only</option></select></label>
    </section>
    <p role="status">{error ? `Simulation failed: ${error}` : completed === 8 ? `Eight seeds ready · ${(elapsed / 1000).toFixed(1)}s computation` : `Growing ${completed}/8 seeds… Controls remain available.`}</p>
    {settings.environment !== 'uniform' && <p className={study.scope}>Scene mode samples light at growing points. It can over-suppress growth beneath the plant’s own leaves: leaf photosynthesis and resource transport are not modeled. Compare with uniform exposure to inspect that limitation. {settings.environment === 'wall' && 'The opaque wall is at x = 30 mm, from ground to 2 m high; it blocks light but does not stop branches passing through it.'}</p>}
    <div className={study.toolbar}><div className={study.buttons}>{[30,150,300].map(d => <button key={d} aria-pressed={age === d} onClick={() => setAge(d)}>Day {d}</button>)}</div><div className={study.buttons}><button onClick={() => setFoliage(!foliage)}>{foliage ? 'Show skeleton' : 'Show foliage'}</button><button onClick={() => setFit(!fit)}>{fit ? 'Use shared scale' : 'Fit this specimen'}</button></div></div>
    {plant && geometry && axis ? <section className={study.workspace}>
      <figure className={study.specimen}>
        <figcaption><span>{definition.name} · seed {seed}</span><strong>Model day {plant.day}</strong></figcaption>
        <div className={study.drawing}><PlantDrawing geometry={geometry} bounds={bounds} yaw={yaw} elevation={elevation} foliage={foliage} selected={axis.id} title={`${definition.name}, seed ${seed}, day ${plant.day}, ${foliage ? 'foliage' : 'skeleton'}, rotation ${yaw} degrees`} /></div>
        <div className={study.viewControls}><label>Rotate <output>{yaw}°</output><input aria-label="Young plant rotation" type="range" min="0" max="360" value={yaw} onChange={e => setYaw(Number(e.target.value))} /></label><label>Look down <output>{elevation}°</output><input aria-label="Young plant elevation" type="range" min="0" max="90" value={elevation} onChange={e => setElevation(Number(e.target.value))} /></label></div>
        <div className={study.buttons}><button onClick={() => { setYaw(0); setElevation(0); }}>Front</button><button onClick={() => { setYaw(90); setElevation(0); }}>Quarter-turn</button><button onClick={() => { setYaw(25); setElevation(15); }}>Oblique</button><button onClick={() => setElevation(90)}>Top</button></div>
        <p>{fit ? 'Camera fits this specimen.' : 'Shared scale across the currently loaded seeds at this age.'} Frame width {(bounds.radius * 2.16).toFixed(1)} mm. Orange marks the inspected axis.</p>
      </figure>
      <aside className={study.inspector}>
        <p className={styles.eyebrow}>Development, exposed</p><h2>What made this structure?</h2>
        <dl className={study.metrics}><div><dt>Axes</dt><dd>{plant.axes.length}</dd></div><div><dt>Nodes</dt><dd>{geometry.stems.length}</dd></div><div><dt>Leaves</dt><dd>{geometry.leaves.length}</dd></div><div><dt>Base radius</dt><dd>{plant.axes[0].nodes[0].radius.toFixed(2)}</dd></div></dl>
        <label>Inspect axis<select aria-label="Inspect young axis" value={axis.id} onChange={e => setAxisId(e.target.value)}>{plant.axes.map(a => <option key={a.id} value={a.id}>{a.id} · {a.role ?? a.type}</option>)}</select></label>
        <dl className={study.facts}><div><dt>Persistent role</dt><dd>{axis.role ?? 'Unspecified'}</dd></div><div><dt>Current shoot type</dt><dd>{axis.type}</dd></div><div><dt>State</dt><dd>{axis.state}</dd></div><div><dt>Growth unit</dt><dd>{axis.unit + 1} · {axis.unitNodeCount}/{axis.targetNodes} nodes</dd></div><div><dt>Started</dt><dd>Day {axis.bornDay}</dd></div><div><dt>Origin</dt><dd>{axis.parentAxisId ?? 'Initial shoot'}</dd></div><div><dt>Activity</dt><dd>{axis.activity.toFixed(2)} · prescribed</dd></div><div><dt>Latest apex exposure</dt><dd>{axis.environment.light.toFixed(2)}</dd></div></dl>
        <p>{axis.reason.replaceAll('-', ' ')}. Branches originate at persistent buds; the renderer does not create them.</p>
        {frame?.diagnostic && <p>{settings.environment === 'uniform' ? 'Prescribed exposure' : 'Mean exposure across growth queries'}: {frame.diagnostic.light.mean.toFixed(2)}. {settings.environment !== 'uniform' && `${frame.diagnostic.light.surfaceCount} leaf/obstacle surfaces in the latest day-start field.`}</p>}
        {leafLight && <div><h3>Light reaching leaves</h3><dl className={study.facts}><div><dt>Whole-plant leaf surface</dt><dd>{leafLight.leafSurfaceMm2.toFixed(1)} mm²</dd></div><div><dt>Exposure-weighted area</dt><dd>{leafLight.interceptedAreaMm2.toFixed(1)} mm²</dd></div><div><dt>Inspected axis mean</dt><dd>{axisLight && axisLight.areaMm2 > 0 ? (axisLight.interceptedAreaMm2 / axisLight.areaMm2).toFixed(2) : 'No leaf surface'}</dd></div></dl><p>{settings.environment === 'uniform' ? 'Every leaf receives the prescribed exposure, independent of orientation.' : 'Measured on this frame’s leaf faces, including orientation and shade from neighboring leaves.'} These measurements do not yet fund growth; they are not photosynthesis rates.</p></div>}
        <p>Run status: <strong>{plant.status}</strong>. {plant.status === 'capacity' && `Stopped on model day ${plant.day}; requested ${age}. This is a computational limit.`}</p>
        <button onClick={exportPlant}>Export plant + conditions</button>
        <p>The export contains the package plant object and settings used for this run. Base radius is in millimeters.</p>
      </aside>
    </section> : <div className={study.scope}>Waiting for seed {seed} under these conditions…</div>}
    <section className={study.section} aria-label="Young plant time comparison"><h2>The same plant through time</h2><p>Skeletons share a fixed scale across this seed’s ages. New growth extends the existing object.</p><div className={study.timeline}>{[30,150,300].map(d => {
      const index = frames?.findIndex(f => f.requestedDay === d) ?? -1;
      const f = frames?.[index], g = selectedGeometries[index];
      return <button key={d} onClick={() => setAge(d)} aria-pressed={age === d}><span>DAY {d}</span>{f && g ? <><PlantDrawing geometry={g} bounds={timelineBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Young plant skeleton at day ${f.plant.day}`} /><strong>{f.plant.axes.length} axes · actual day {f.plant.day}</strong></> : <p>Growing…</p>}</button>;
    })}</div></section>
    <section className={study.section} aria-label="Young plant seed comparison"><h2>Eight seeds, unchanged rules</h2><p>All seeds are shown. Skeletons share a scale at model day {age}; no favorable seed is selected automatically.</p><div className={study.gallery}>{gallery.map((entry, i) => <button key={i} aria-label={`Choose young seed ${i + 1}`} aria-pressed={seed === i + 1} onClick={() => { setSeed(i + 1); setAxisId('axis-0'); }}><span>SEED {i + 1}</span>{entry ? <><PlantDrawing geometry={entry.geometry} bounds={galleryBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Young seed ${i + 1}, day ${entry.frame.plant.day}`} /><strong>{entry.frame.plant.axes.length} axes · {entry.frame.plant.status}</strong></> : <p>Growing…</p>}</button>)}</div></section>
    <section className={study.method}>
      <div><h2>One development engine</h2><p>Both profiles use the public TypeScript package: persistent nodes and buds, independent organ expansion, growth units, rest, renewal, and leaf retention. Seeds vary sampled parameters; camera and foliage visibility never alter growth.</p></div>
      <div><h2>What this experiment assumes</h2><p>Structural and leafy shoot roles have intrinsic activity rather than losing activity at every generation. Rates, branch allowances, roles, and bud thresholds remain hypotheses. Wood thickening uses a leaf-area ratio of 600 and at most 0.01 mm radius per step; it has no carbon budget.</p></div>
      <div><h2>Reference, then validation</h2><p><a href="https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf">California juniper anatomy</a> · <a href="https://www.conifers.org/cu/Juniperus_californica.php">Natural specimens</a> · <a href="https://prosea.prota4u.org/view.aspx?id=1616">Lemon dimensions</a>. These establish morphology, not a dated juvenile growth series. Roots, germination, resource transport, and wiring are not represented.</p></div>
    </section>
  </main>;
}

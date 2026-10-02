'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { PlantDefinition } from '@plant-genesis/core';
import { youngJuniperDefinition, youngLemonDefinition } from '@plant-genesis/core/juvenile-species';
import { geometryBounds, modelGeometry } from '@plant-genesis/core/geometry';
import { createStudyExport, studyAges, studySeeds, studyResourceCoefficients, studyResourceOptions, type StudySettings, type StudyFrame } from '../../lib/plant-growth/juvenile-study';
import { plantSkeletonGeometry } from '../../lib/plant-growth/plant-skeleton';
import { measureStemExtent } from '../../lib/plant-growth/plant-extent';
import PlantDrawing from './plant-drawing';
import { subscribeStudyWorker, type StudyRun } from './juvenile-worker';
import styles from './branch-study.module.css';
import study from './shared-development-study.module.css';

const extendedStudyAges = [0, 30, 75, 150, 300, 400, 500, 600];
const standardTimeline = [30, 150, 300];
const extendedTimeline = [30, 300, 600];

type StudyResults = { definition: PlantDefinition; settings: StudySettings; run?: StudyRun; seeds: Record<number, StudyFrame[]> };

export default function JuvenileGrowthStudy() {
  const [species, setSpecies] = useState('juniper');
  const [settings, setSettings] = useState<StudySettings>({ environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: true });
  const [results, setResults] = useState<StudyResults | null>(null);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [seed, setSeed] = useState(1);
  const [age, setAge] = useState(150);
  const [yaw, setYaw] = useState(25);
  const [elevation, setElevation] = useState(15);
  const [foliage, setFoliage] = useState(true);
  const [fit, setFit] = useState(true);
  const [axisId, setAxisId] = useState('axis-0');
  const [showExport, setShowExport] = useState(false);
  const definition = species === 'juniper' ? youngJuniperDefinition : youngLemonDefinition;
  const extended = Boolean(settings.modelLimits);
  const simulatedSeed = extended ? seed : null;
  const run = useMemo<StudyRun | undefined>(() => simulatedSeed === null ? undefined : { seeds: [simulatedSeed], ages: extendedStudyAges }, [simulatedSeed]);
  const ages = extended ? extendedStudyAges : studyAges;
  const timelineAges = extended ? extendedTimeline : standardTimeline;
  const targetDay = ages[ages.length - 1];
  const seedCount = extended ? 1 : studySeeds.length;
  useEffect(() => {
    setResults(null); setError(''); setElapsed(0);
    const worker = new Worker(new URL('./juvenile-study.worker.ts', import.meta.url));
    return subscribeStudyWorker(worker, { definition, settings, run }, message => {
      if (message.error) { setError(message.error); return; }
      const { seed: completedSeed, frames, frame, elapsedMs } = message;
      if (completedSeed !== undefined && (frames || frame)) setResults(previous => {
        const previousSeeds = previous?.definition === definition && previous.settings === settings && previous.run === run ? previous.seeds : {};
        return { definition, settings, run, seeds: { ...previousSeeds, [completedSeed]: frames ?? [...(previousSeeds[completedSeed] ?? []), frame!] } };
      });
      if (elapsedMs !== undefined) setElapsed(elapsedMs);
    }, setError);
  }, [definition, settings, run]);
  const runs = useMemo(() => results?.definition === definition && results.settings === settings && results.run === run ? results.seeds : {}, [results, definition, settings, run]);
  const frames = runs[seed];
  const frame = frames?.find(f => f.requestedDay === age);
  const plant = frame?.plant;
  const geometry = useMemo(() => plant ? modelGeometry(plant) : null, [plant]);
  const selectedGeometries = useMemo(() => frames?.map(f => extended ? plantSkeletonGeometry(f.plant) : modelGeometry(f.plant)) ?? [], [frames, extended]);
  const timelineBounds = useMemo(() => geometryBounds(selectedGeometries), [selectedGeometries]);
  const gallery = useMemo(() => (extended ? [] : studySeeds).map(s => {
    const f = runs[s]?.find(f => f.requestedDay === age);
    return f ? { seed: s, frame: f, geometry: modelGeometry(f.plant) } : null;
  }), [runs, age, extended]);
  const galleryBounds = useMemo(() => geometryBounds(gallery.flatMap(f => f ? [f.geometry] : [])), [gallery]);
  const bounds = useMemo(() => fit && geometry ? geometryBounds([geometry]) : extended ? timelineBounds : galleryBounds, [fit, geometry, extended, timelineBounds, galleryBounds]);
  const axis = plant?.axes.find(a => a.id === axisId) ?? plant?.axes[0];
  const stemExtent = useMemo(() => plant ? measureStemExtent(plant) : null, [plant]);
  const leafLight = frame?.leafLight;
  const axisLight = leafLight?.axes.find(a => a.axisId === axis?.id);
  const axisBudget = frame?.resourceDiagnostic?.entries.find(entry => entry.axisId === axis?.id);
  const axisPool = axis && frame?.resource?.axes[axis.id];
  const formationBuds = plant?.buds.filter(bud => bud.axisId === axis?.id && bud.birthCompetence) ?? [];
  const exportJson = useMemo(() => showExport && frame && Boolean(frame.resource) === Boolean(settings.resource) ? JSON.stringify(createStudyExport(frame, settings), null, 2) : '', [showExport, frame, settings]);
  const change = <K extends keyof StudySettings>(key: K, value: StudySettings[K]) => setSettings(previous => ({ ...previous, [key]: value }));
  const exportPlant = () => {
    if (!plant || !frame) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(createStudyExport(frame, settings), null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `${definition.id}-${seed}-${plant.day}.json`; link.click(); URL.revokeObjectURL(url);
  };
  const completed = Object.values(runs).filter(frames => frames.some(frame => frame.requestedDay === targetDay)).length;
  const visibleReady = Object.values(runs).filter(frames => frames.some(frame => frame.requestedDay === age)).length;

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/experiments/tree-playground/growth/shared">← Original shoot experiments</Link>
      <div className={styles.intro}><div><p className={styles.eyebrow}>Plant genesis · young woody plants</p><h1>From one shoot to a branching plant.</h1></div><p>Follow a young juniper or lemon through repeated growth. Compare structures across seeds, then test what changes with light.</p></div>
    </header>
    <p><Link href="/experiments/tree-playground/growth/branching">Compare branch quotas across eight seeds →</Link></p>
    <p className={study.scope}><strong>Architectural hypotheses.</strong> Growth begins with one prescribed shoot. Germination is not modeled. Optional foliage-phase changes are imposed experiments, not predicted maturation. Model days are not calibrated calendar ages. Branching, timing, and environmental responses still need validation.</p>
    <section className={study.controls} aria-label="Young plant controls">
      <label>Plant<select aria-label="Young plant species" value={species} onChange={e => { setSpecies(e.target.value); setAxisId('axis-0'); if (e.target.value !== 'juniper') change('foliageExperiment', undefined); }}><option value="juniper">California juniper</option><option value="lemon">Lemon</option></select></label>
      <label>Study size<select aria-label="Study size" value={extended ? 'extended' : 'standard'} onChange={e => {
        const larger = e.target.value === 'extended';
        change('modelLimits', larger ? { maxDays: 600, maxNodes: 12000, maxAxes: 1200 } : undefined);
        setAge(larger ? 600 : 300);
      }}><option value="standard">Eight seeds · 300 steps</option><option value="extended">Selected seed · 600 steps</option></select></label>
      <label>Seed<select aria-label="Young plant seed" value={seed} onChange={e => { setSeed(Number(e.target.value)); setAxisId('axis-0'); }}>{studySeeds.map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Model day<select aria-label="Young plant day" value={age} onChange={e => setAge(Number(e.target.value))}>{ages.map(d => <option key={d}>{d}</option>)}</select></label>
      <label>Growth supply<select aria-label="Growth supply" value={settings.resource ? 'resources' : 'prescribed'} onChange={e => setSettings(previous => ({ ...previous, budExperiment: e.target.value === 'resources' ? previous.budExperiment : undefined, resource: e.target.value === 'resources' ? { sourceRate: 0.2, initialReserve: 100 } : undefined }))}><option value="prescribed">Prescribed capacity · control</option><option value="resources">Leaf resource budget</option></select></label>
      {settings.resource && <><label>Leaf income rate<select aria-label="Leaf income rate" value={settings.resource.sourceRate} onChange={e => change('resource', { ...settings.resource!, sourceRate: Number(e.target.value) })}><option value={0}>0 uR/mm²/day</option><option value={0.05}>0.05 uR/mm²/day</option><option value={0.2}>0.2 uR/mm²/day</option><option value={0.5}>0.5 uR/mm²/day</option></select></label><label>Starting reserve<select aria-label="Starting reserve" value={settings.resource.initialReserve} onChange={e => change('resource', { ...settings.resource!, initialReserve: Number(e.target.value) })}>{[0,10,100,1000].map(value => <option key={value} value={value}>{value} uR</option>)}</select></label></>}
      <label>Environment<select aria-label="Growth environment" value={settings.environment} onChange={e => change('environment', e.target.value as StudySettings['environment'])}><option value="uniform">Uniform exposure · no scene</option><option value="sky">Sun + sky · foliage interception</option><option value="wall">Sun + sky · nearby wall</option></select></label>
      <label>Available light<select aria-label="Available light" value={settings.light} onChange={e => change('light', Number(e.target.value))}><option value={1}>Full input</option><option value={0.5}>Half input</option><option value={0}>No input</option></select></label>
      <label>Water input<select aria-label="Water input" value={settings.water} onChange={e => change('water', Number(e.target.value))}><option value={1}>1.0</option><option value={0.5}>0.5</option></select></label>
      <label>Temperature<select aria-label="Temperature" value={settings.temperatureC} onChange={e => change('temperatureC', Number(e.target.value))}><option value={22}>22°C</option><option value={10}>10°C</option><option value={35}>35°C</option></select></label>
      <label>Supporting wood<select aria-label="Supporting wood" value={settings.wood ? 'on' : 'off'} onChange={e => change('wood', e.target.value === 'on')}><option value="on">{settings.resource ? 'Resource-funded thickening' : 'Area-based thickening'}</option><option value="off">Initial radii only</option></select></label>
      {settings.resource && <label>Branch allowance<select aria-label="Branch allowance" value={settings.budExperiment ?? 'enforced'} onChange={e => change('budExperiment', e.target.value as StudySettings['budExperiment'])}><option value="enforced">Enforce unit quota · control</option><option value="bypassed">Bypass quota · experiment</option></select></label>}
      {species === 'juniper' && <label>Foliage development<select aria-label="Foliage development" value={settings.foliageExperiment ?? 'control'} onChange={e => change('foliageExperiment', e.target.value === 'control' ? undefined : e.target.value as StudySettings['foliageExperiment'])}><option value="control">Shoot forms · original control</option><option value="seedling-held">Seedling awls · held phase</option><option value="local-transition">Initial apex changes after step 75</option></select></label>}
      <label>Bud eligibility at formation<select aria-label="Bud eligibility at formation" value={settings.budFormation?.probability ?? 'control'} onChange={e => change('budFormation', e.target.value === 'control' ? undefined : { probability: Number(e.target.value) })}><option value="control">Existing buds · control</option>{[0, 0.25, 0.5, 0.75, 1].map(probability => <option key={probability} value={probability}>{probability * 100}% probability · experiment</option>)}</select></label>
    </section>
    {settings.budFormation && <p className={study.scope}>Each modeled bud receives one eligibility draw when it forms. Excluded buds cannot release in this experiment; eligible buds still need suitable conditions and, in resource mode, funding. This probability is a sensitivity control, not a measured juniper or lemon rate. Changing it restarts growth.</p>}
    {settings.foliageExperiment && <p className={study.scope}>Seedling awls use the <a href="https://landscapeplants.oregonstate.edu/plants/juniperus-californica">reported 5–10 mm length range</a>; width is an experimental 8% of length. Other leaf rates and costs remain assumptions. {settings.foliageExperiment === 'local-transition' ? 'After step 75, only the initial apex returns to its shoot-specific leaf forms. Existing leaves and previously formed buds retain their phase. This timing is an explicit test, not a natural age threshold.' : 'The seedling phase is held throughout this run; natural transition timing is unknown.'} Leaf area affects the resource budget when enabled.</p>}
    {settings.budExperiment === 'bypassed' && <p className={study.scope}>Only the branch quota is bypassed. Bud maturity, local light, shoot types and resource costs still apply. This experiment can reach computational limits; extra branches are not evidence of biological realism.</p>}
    {extended && <p className={study.scope}>This larger run follows the selected seed only, with room for 12,000 nodes and 1,200 axes through step 600. Changing the seed or growth conditions starts a new run. Earlier stages appear as they finish. A computational stop can occur before the requested step; it does not represent a mature plant.</p>}
    <p role="status">{error ? `Simulation failed: ${error}` : completed === seedCount ? `${extended ? 'Selected seed' : 'Eight seeds'} ready · ${(elapsed / 1000).toFixed(1)}s computation` : `Growing ${completed}/${seedCount} seeds through day ${targetDay} · ${visibleReady}/${seedCount} ready at day ${age}. Controls remain available.`}</p>
    {settings.resource && <p className={study.scope}>An experimental budget now funds leaf and stem expansion, new nodes, and branches. Leaves supply relative units (uR); shoots can exchange and store them. Rates are uncalibrated, and a model day is not a calendar day. {settings.wood ? 'Supporting wood shares the same budget as leaves and elongation; insufficient resources can slow all three.' : 'Supporting wood is off, so this run keeps initial radii.'} Scene runs through day {targetDay} can take several minutes; earlier stages appear first.</p>}
    {settings.environment !== 'uniform' && <p className={study.scope}>{settings.resource ? 'Scene light is measured on leaf surfaces for resource income. Light at buds remains a separate branching signal.' : 'Scene mode samples light at growing points. It can over-suppress growth beneath the plant’s own leaves: resource transport is not modeled in this control. Compare with uniform exposure to inspect that limitation.'} {settings.environment === 'wall' && 'The opaque wall is at x = 30 mm, from ground to 2 m high; it blocks light but does not stop branches passing through it.'}</p>}
    <div className={study.toolbar}><div className={study.buttons}>{timelineAges.map(d => <button key={d} aria-pressed={age === d} onClick={() => setAge(d)}>Day {d}</button>)}</div><div className={study.buttons}><button onClick={() => setFoliage(!foliage)}>{foliage ? 'Show skeleton' : 'Show foliage'}</button><button onClick={() => setFit(!fit)}>{fit ? 'Use shared scale' : 'Fit this specimen'}</button></div></div>
    {plant && geometry && axis ? <section className={study.workspace}>
      <figure className={study.specimen}>
        <figcaption><span>{definition.name} · seed {seed}</span><strong>Model day {plant.day}</strong></figcaption>
        <div className={study.drawing}><PlantDrawing geometry={geometry} bounds={bounds} yaw={yaw} elevation={elevation} foliage={foliage} selected={axis.id} title={`${definition.name}, seed ${seed}, day ${plant.day}, ${foliage ? 'foliage' : 'skeleton'}, rotation ${yaw} degrees`} /></div>
        <div className={study.viewControls}><label>Rotate <output>{yaw}°</output><input aria-label="Young plant rotation" type="range" min="0" max="360" value={yaw} onChange={e => setYaw(Number(e.target.value))} /></label><label>Look down <output>{elevation}°</output><input aria-label="Young plant elevation" type="range" min="0" max="90" value={elevation} onChange={e => setElevation(Number(e.target.value))} /></label></div>
        <div className={study.buttons}><button onClick={() => { setYaw(0); setElevation(0); }}>Front</button><button onClick={() => { setYaw(90); setElevation(0); }}>Quarter-turn</button><button onClick={() => { setYaw(25); setElevation(15); }}>Oblique</button><button onClick={() => setElevation(90)}>Top</button></div>
        <p>{fit ? 'Camera fits this specimen.' : extended ? 'Shared stem scale across this seed’s loaded ages.' : 'Shared scale across the currently loaded seeds at this age.'} Frame width {(bounds.radius * 2.16).toFixed(1)} mm. Orange marks the inspected axis.</p>
      </figure>
      <aside className={study.inspector}>
        <p className={styles.eyebrow}>Development, exposed</p><h2>What made this structure?</h2>
        <dl className={study.metrics}><div><dt>Axes</dt><dd>{plant.axes.length}</dd></div><div><dt>Nodes</dt><dd>{geometry.stems.length}</dd></div><div><dt>Leaves</dt><dd>{geometry.leaves.length}</dd></div><div><dt>Base radius</dt><dd>{plant.axes[0].nodes[0].radius.toFixed(2)}</dd></div></dl>
        {stemExtent && <><dl className={study.facts}><div><dt>Stem height</dt><dd>{stemExtent.heightMm.toFixed(1)} mm</dd></div><div><dt>Stem spread · X × Y</dt><dd>{stemExtent.spreadXMm.toFixed(1)} × {stemExtent.spreadYMm.toFixed(1)} mm</dd></div></dl><p>Measured between actual stem endpoints, excluding foliage and stem thickness. These dimensions stay fixed when you rotate or fit the view. Compare references at a similar size; model days do not establish age.</p></>}
        <label>Inspect axis<select aria-label="Inspect young axis" value={axis.id} onChange={e => setAxisId(e.target.value)}>{plant.axes.map(a => <option key={a.id} value={a.id}>{a.id} · {a.role ?? a.type}</option>)}</select></label>
        <dl className={study.facts}><div><dt>Persistent role</dt><dd>{axis.role ?? 'Unspecified'}</dd></div><div><dt>Current shoot type</dt><dd>{axis.type}</dd></div><div><dt>State</dt><dd>{axis.state}</dd></div><div><dt>Growth unit</dt><dd>{axis.unit + 1} · {axis.unitNodeCount}/{axis.targetNodes} nodes</dd></div><div><dt>Started</dt><dd>Day {axis.bornDay}</dd></div><div><dt>Origin</dt><dd>{axis.parentAxisId ?? 'Initial shoot'}</dd></div><div><dt>Activity</dt><dd>{axis.activity.toFixed(2)} · prescribed</dd></div>{!settings.resource && <div><dt>Latest apex exposure</dt><dd>{axis.environment.light.toFixed(2)}</dd></div>}</dl>
        <p>{axis.reason.replaceAll('-', ' ')}. Branches originate at persistent buds; the renderer does not create them.</p>
        {frame?.diagnostic && <p>{settings.environment === 'uniform' ? 'Prescribed exposure' : 'Mean exposure across growth queries'}: {frame.diagnostic.light.mean.toFixed(2)}. {settings.environment !== 'uniform' && `${frame.diagnostic.light.surfaceCount} leaf/obstacle surfaces in the latest day-start field.`}</p>}
        {leafLight && <div><h3>Light reaching leaves</h3><dl className={study.facts}><div><dt>Whole-plant leaf surface</dt><dd>{leafLight.leafSurfaceMm2.toFixed(1)} mm²</dd></div><div><dt>Exposure-weighted area</dt><dd>{leafLight.interceptedAreaMm2.toFixed(1)} mm²</dd></div><div><dt>Inspected axis mean</dt><dd>{axisLight && axisLight.areaMm2 > 0 ? (axisLight.interceptedAreaMm2 / axisLight.areaMm2).toFixed(2) : 'No leaf surface'}</dd></div></dl><p>{settings.environment === 'uniform' ? 'Every leaf receives the prescribed exposure, independent of orientation.' : 'Measured on this frame’s leaf faces, including orientation and shade from neighboring leaves.'} {settings.resource ? 'The previous day’s leaf surfaces supplied this step’s budget.' : 'These measurements do not fund growth in the control.'} These are not photosynthesis rates.</p></div>}
        {plant.definition.foliageDevelopment && <div><h3>Foliage cohorts on this axis</h3><dl className={study.facts}><div><dt>Current apex phase</dt><dd>{axis.foliagePhaseId}</dd></div><div><dt>Nodes born in seedling phase</dt><dd>{axis.nodes.filter(node => node.birthFoliage?.phaseId === 'seedling').length}</dd></div><div><dt>Nodes born with shoot forms</dt><dd>{axis.nodes.filter(node => node.birthFoliage?.phaseId === 'shoot-form').length}</dd></div><div><dt>Explicit phase changes in plant</dt><dd>{plant.events.filter(event => event.foliageTransition).length}</dd></div></dl><details><summary>Inspect leaf cohorts by node</summary><ol className={study.events}>{axis.nodes.map(node => <li key={node.id}><strong>{node.id}</strong> · born step {node.bornDay}<br />{node.birthFoliage?.phaseId ?? 'Unclassified'} · {node.birthFoliage?.form ?? plant.definition.shoots[node.type].leaf.form} · target length {node.leafLength.toFixed(2)} mm · {Math.round(node.leafFraction * 100)}% expanded · {node.leafState}</li>)}</ol></details><p>Each node retains its birth phenotype. Older leaves can keep expanding and eventually shed; changing the apex phase does not redraw them.</p></div>}
        {settings.budFormation && <div><h3>Inspected axis’s bud formation</h3><dl className={study.facts}><div><dt>Decisions recorded</dt><dd>{formationBuds.length}</dd></div><div><dt>Eligible at formation</dt><dd>{formationBuds.filter(bud => bud.birthCompetence!.eligible).length}</dd></div><div><dt>Excluded at formation</dt><dd>{formationBuds.filter(bud => !bud.birthCompetence!.eligible).length}</dd></div><div><dt>Released shoots</dt><dd>{formationBuds.filter(bud => bud.state === 'released').length}</dd></div><div><dt>Expired before release</dt><dd>{formationBuds.filter(bud => bud.state === 'dead').length}</dd></div></dl><p>Birth decisions persist through waiting and expiry. Eligibility does not guarantee release or continued growth. Exclusion is not a claim that the bud’s cells died.</p></div>}
        {axisPool && <div><h3>Inspected shoot’s resource budget</h3><dl className={study.facts}><div><dt>Mobile reserve</dt><dd>{axisPool.mobileU.toFixed(3)} uR</dd></div><div><dt>Stored reserve</dt><dd>{axisPool.storageU.toFixed(3)} uR</dd></div>{axisBudget && <><div><dt>Last day’s income</dt><dd>{axisBudget.assimilation.toFixed(3)} uR</dd></div><div><dt>Maintenance paid</dt><dd>{axisBudget.maintenance.toFixed(3)} uR</dd></div><div><dt>Unmet maintenance</dt><dd>{axisBudget.maintenanceDeficit.toFixed(3)} uR</dd></div><div><dt>Construction paid</dt><dd>{axisBudget.construction.toFixed(3)} uR</dd></div>{settings.wood && <div><dt>Wood thickening volume</dt><dd>{(axisBudget.woodVolumeRealizedMm3 ?? 0).toFixed(3)} mm³</dd></div>}<div><dt>Transfer in / out</dt><dd>{axisBudget.transferIn.toFixed(3)} / {axisBudget.transferOut.toFixed(3)} uR</dd></div></>}</dl><p>Unmet maintenance halts growth on that shoot; it does not yet trigger a modeled death response.</p></div>}
        {settings.resource && <details><summary>Budget parameters · relative units</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify({ coefficients: studyResourceCoefficients(settings.resource), growthOptions: studyResourceOptions(settings) }, null, 2)}</pre></details>}
        <p>Run status: <strong>{plant.status}</strong>. {plant.status === 'capacity' && `Stopped on model day ${plant.day}; requested ${age}. This is a computational limit.`}</p>
        <button onClick={exportPlant}>Export plant + conditions</button>
        <button aria-expanded={showExport} onClick={() => setShowExport(previous => !previous)}>{showExport ? 'Hide export JSON' : 'View export JSON'}</button>
        {showExport && <textarea aria-label="Plant export JSON" readOnly value={exportJson} rows={12} spellCheck={false} style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'monospace', fontSize: '0.75rem' }} />}
        <p>The export contains the package plant object and settings{settings.resource ? ', resource pools, budget coefficients, and growth options' : ''} used for this run. Base radius is in millimeters.</p>
      </aside>
    </section> : <div className={study.scope}>Waiting for seed {seed} under these conditions…</div>}
    <section className={study.section} aria-label="Young plant time comparison"><h2>The same plant through time</h2><p>Skeletons share a fixed scale across this seed’s ages. New growth extends the existing object.</p><div className={study.timeline}>{timelineAges.map(d => {
      const index = frames?.findIndex(f => f.requestedDay === d) ?? -1;
      const f = frames?.[index], g = selectedGeometries[index];
      return <button key={d} onClick={() => setAge(d)} aria-pressed={age === d}><span>DAY {d}</span>{f && g ? <><PlantDrawing geometry={g} bounds={timelineBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Young plant skeleton at day ${f.plant.day}`} /><strong>{f.plant.axes.length} axes · actual day {f.plant.day}</strong></> : <p>Growing…</p>}</button>;
    })}</div></section>
    {!extended && <section className={study.section} aria-label="Young plant seed comparison"><h2>Eight seeds, unchanged rules</h2><p>All seeds are shown. Skeletons share a scale at model day {age}; no favorable seed is selected automatically.</p><div className={study.gallery}>{gallery.map((entry, i) => <button key={i} aria-label={`Choose young seed ${i + 1}`} aria-pressed={seed === i + 1} onClick={() => { setSeed(i + 1); setAxisId('axis-0'); }}><span>SEED {i + 1}</span>{entry ? <><PlantDrawing geometry={entry.geometry} bounds={galleryBounds} yaw={yaw} elevation={elevation} foliage={false} title={`Young seed ${i + 1}, day ${entry.frame.plant.day}`} /><strong>{entry.frame.plant.axes.length} axes · {entry.frame.plant.status}</strong></> : <p>Growing…</p>}</button>)}</div></section>}
    <section className={study.method}>
      <div><h2>One development engine</h2><p>Both profiles use the public TypeScript package: persistent nodes and buds, independent organ expansion, growth units, rest, renewal, and leaf retention. Seeds vary sampled parameters; camera and foliage visibility never alter growth.</p></div>
      <div><h2>What this experiment assumes</h2><p>Structural and leafy shoot roles have intrinsic activity rather than losing activity at every generation. Rates, branch allowances, roles, and bud thresholds remain hypotheses. {settings.resource ? 'The optional resource budget uses relative units, explicit maintenance and construction costs, and shoot-to-shoot transport. Supporting wood, when enabled, targets a leaf-area ratio of 600 with a 0.01 mm potential daily radius cap, scaled by activity and environmental capacity. This rule is uncalibrated; thickening consumes resources.' : 'Optional wood thickening uses a leaf-area ratio of 600 and at most 0.01 mm radius per step; it has no carbon budget.'}</p></div>
      <div><h2>Reference, then validation</h2><p><a href="https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf">California juniper anatomy</a> · <a href="https://www.conifers.org/cu/Juniperus_californica.php">Natural specimens</a> · <a href="https://prosea.prota4u.org/view.aspx?id=1616">Lemon dimensions</a>. These establish morphology, not a dated juvenile growth series. Roots, germination, and wiring are not represented.</p></div>
    </section>
  </main>;
}

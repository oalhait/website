'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { PlantDefinition } from '@plant-genesis/core';
import { youngJuniperDefinition, youngLemonDefinition } from '@plant-genesis/core/juvenile-species';
import { geometryBounds, modelGeometry } from '@plant-genesis/core/geometry';
import { branchingConditions, measureBranching, measureBranchOrders, experimentVariants, type BranchingExperiment, type BranchingStudyMessage } from '../../lib/plant-growth/branching-study';
import { studyAges, studySeeds } from '../../lib/plant-growth/juvenile-study';
import { subscribeStudyWorker } from './juvenile-worker';
import PlantDrawing from './plant-drawing';
import styles from './branch-study.module.css';
import study from './shared-development-study.module.css';
import comparison from './branching-growth-study.module.css';

type Results = { definition: PlantDefinition; experiment: BranchingExperiment; entries: Record<string, BranchingStudyMessage> };

export default function BranchingGrowthStudy() {
  const [experiment, setExperiment] = useState<BranchingExperiment>('quota');
  const [species, setSpecies] = useState('juniper');
  const [age, setAge] = useState(150);
  const [yaw, setYaw] = useState(25);
  const [elevation, setElevation] = useState(15);
  const [foliage, setFoliage] = useState(false);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const definition = species === 'juniper' ? youngJuniperDefinition : youngLemonDefinition;
  useEffect(() => {
    setResults(null); setError(''); setElapsed(0);
    const worker = new Worker(new URL('./branching-study.worker.ts', import.meta.url));
    return subscribeStudyWorker(worker, { definition, settings: branchingConditions, experiment }, message => {
      if (message.error) { setError(message.error); return; }
      if (!message.policy || !message.seed || !message.frames || !message.settings) return;
      const result: BranchingStudyMessage = { policy: message.policy, seed: message.seed, frames: message.frames, settings: message.settings };
      setResults(previous => ({ definition, experiment, entries: { ...(previous?.definition === definition && previous.experiment === experiment ? previous.entries : {}), [`${result.seed}:${result.policy}`]: result } }));
      setElapsed(message.elapsedMs ?? 0);
    }, setError);
  }, [definition, experiment]);
  const rows = useMemo(() => studySeeds.map(seed => ({ seed, variants: experimentVariants[experiment].map(policy => {
    const run = results?.definition === definition && results.experiment === experiment ? results.entries[`${seed}:${policy}`] : undefined;
    const frame = run?.frames.find(frame => frame.requestedDay === age);
    return { policy, frame, geometry: frame ? modelGeometry(frame.plant) : null, metrics: frame ? measureBranching(frame.plant) : null, orders: frame ? measureBranchOrders(frame.plant) : [] };
  }) })), [results, definition, age, experiment]);
  const bounds = useMemo(() => geometryBounds(rows.flatMap(row => row.variants.flatMap(variant => variant.geometry ? [variant.geometry] : []))), [rows]);
  const ready = rows.flatMap(row => row.variants).filter(variant => variant.frame).length;
  const completed = results?.definition === definition && results.experiment === experiment ? Object.values(results.entries).filter(run => run.frames.some(frame => frame.requestedDay === 300)).length : 0;

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/experiments/tree-playground/growth/juvenile">← Young plant inspector</Link>
      <div className={styles.intro}><div><p className={styles.eyebrow}>Plant genesis · branching experiment</p><h1>{experiment === 'hierarchy' ? 'How do branches become a crown?' : 'What limits the branches?'}</h1></div><p>{experiment === 'hierarchy' ? 'The same eight juniper seeds, with an extra generation using the extension shoot program before producing ordinary shoots.' : 'The same eight seeds, with one rule changed. Compare the current branch allowance with buds that can proceed past that allowance.'}</p></div>
    </header>
    <p className={study.scope}>{experiment === 'hierarchy' ? 'Both sides enforce the current quotas and fund growth. The candidate repeats the existing extension program for one more branch generation. That changes timing, leaves and tissue demand as well as lengths; it is an architectural hypothesis, not a calibrated juniper.' : 'Both sides retain bud maturity, local-light eligibility, species shoot types, resource costs and funded wood. Bypassing the quota is a diagnostic experiment, not a validated model of natural branching.'}</p>
    <section className={study.controls} aria-label="Branch comparison controls">
      <label>Experiment<select aria-label="Branch comparison experiment" value={experiment} onChange={event => { setExperiment(event.target.value as BranchingExperiment); if (event.target.value === 'hierarchy') setSpecies('juniper'); }}><option value="quota">Branch quota</option><option value="hierarchy">Extension generations · juniper</option></select></label>
      <label>Plant<select disabled={experiment === 'hierarchy'} aria-label="Branch comparison species" value={species} onChange={event => setSpecies(event.target.value)}><option value="juniper">California juniper</option><option value="lemon">Lemon</option></select></label>
      <label>Model step<select aria-label="Branch comparison day" value={age} onChange={event => setAge(Number(event.target.value))}>{studyAges.map(day => <option key={day}>{day}</option>)}</select></label>
      <label>View<select aria-label="Branch comparison view" value={`${yaw}:${elevation}`} onChange={event => { const [angle, height] = event.target.value.split(':').map(Number); setYaw(angle); setElevation(height); }}><option value="25:15">Oblique</option><option value="0:0">Front</option><option value="90:0">Quarter-turn</option><option value="0:90">Top</option></select></label>
      <label>Display<select aria-label="Branch comparison display" value={foliage ? 'foliage' : 'wood'} onChange={event => setFoliage(event.target.value === 'foliage')}><option value="wood">Bare structure</option><option value="foliage">With foliage</option></select></label>
    </section>
    <p role="status">{error ? `Comparison failed: ${error}` : completed === 16 ? `All 16 runs ready · ${(elapsed / 1000).toFixed(1)}s computation` : `${ready}/16 views ready at step ${age} · ${completed}/16 runs processed through step 300. Earlier stages appear first.`}</p>
    <p>Uniform full light · water factor 1 · 22°C · initial reserve 100 uR · leaf income 0.2 uR/mm²/step. These relative rates and model steps are uncalibrated. All cards share one scale and camera; the scale settles as results arrive. Shared frame width: {(bounds.radius * 2.16).toFixed(1)} mm.</p>
    {rows.map(row => <section key={row.seed} className={comparison.pair} aria-label={`Branch comparison seed ${row.seed}`}>
      <h2>Seed {row.seed}</h2>
      <div className={comparison.cards}>{row.variants.map(variant => <article key={variant.policy} className={comparison.card}>
        <h3>{variant.policy === 'second-extension' ? 'Two extension generations' : experiment === 'hierarchy' ? 'One extension generation' : variant.policy === 'enforced' ? 'Quota enforced' : 'Quota bypassed'}</h3>
        {variant.frame && variant.geometry && variant.metrics ? <>
          <p className={comparison.stage}>{variant.frame.plant.status === 'capacity' ? `Capacity stop at step ${variant.frame.plant.day} · requested ${age}` : `Step ${variant.frame.plant.day}`}</p>
          <div className={comparison.drawing}><PlantDrawing geometry={variant.geometry} bounds={bounds} yaw={yaw} elevation={elevation} foliage={foliage} title={`Seed ${row.seed}, program ${variant.policy}, requested step ${age}, actual step ${variant.frame.plant.day}`} /></div>
          <dl className={comparison.metrics}>
            <div><dt>Axes / nodes</dt><dd>{variant.metrics.axes} / {variant.metrics.nodes}</dd></div>
            <div><dt>Deepest branch order</dt><dd>{variant.metrics.maxOrder}</dd></div>
            <div><dt>Total stem length</dt><dd>{variant.metrics.totalLengthMm.toFixed(1)} mm</dd></div>
            <div><dt>Axes with live foliage</dt><dd>{variant.metrics.liveFoliageAxes}</dd></div>
            <div><dt>Axes adding nodes in last 30 steps</dt><dd>{variant.metrics.axesWithRecentNodes}</dd></div>
            <div><dt>First root-axis branch</dt><dd>{variant.metrics.firstRootBranchNodeIndex === null ? 'None' : `Node ${variant.metrics.firstRootBranchNodeIndex + 1} · ${variant.metrics.firstRootBranchHeightMm!.toFixed(1)} mm high`}</dd></div>
            <div><dt>Buds currently blocked by quota</dt><dd>{variant.metrics.quotaBlockedBuds}</dd></div>
          </dl>
          <details className={comparison.dimensions}><summary>Dimensions by branch order</summary><table><thead><tr><th>Order</th><th>Axes</th><th>Mean length</th><th>Mean base Ø</th></tr></thead><tbody>{variant.orders.map(order => <tr key={order.order}><td>{order.order}</td><td>{order.axes}</td><td>{order.meanLengthMm.toFixed(1)} mm</td><td>{order.meanBaseDiameterMm.toFixed(2)} mm</td></tr>)}</tbody></table><p>Order 0 is the initial axis. All woody axes count, including those labeled foliage. Lengths include completed portions of growing internodes.</p></details>
          {variant.frame.plant.status === 'capacity' && <p className={comparison.limit}>This specimen stopped at a computational limit. Its smaller elapsed step is not a completed step-{age} outcome.</p>}
        </> : <p className={comparison.waiting}>Computing this stage…</p>}
      </article>)}</div>
    </section>)}
    <section className={study.method}>
      <div><h2>{experiment === 'hierarchy' ? 'One more shoot generation' : 'One changed rule'}</h2><p>{experiment === 'hierarchy' ? 'The control follows leader → extension → ordinary. The candidate follows leader → extension → secondary extension → ordinary. Ordinary shoots still branch, extend and thicken in both. The new type copies the existing extension program; no new probability is fitted.' : 'The control limits lifetime lateral births within each growth unit. The comparison bypasses that check, while still charging every new branch. It does not change shoot types or force a crown outline.'}</p></div>
      <div><h2>Read the limits</h2><p>A denser crown is not proof of greater realism. Capacity stops censor the comparison. Retained wood is not proof of branch survival; branch death is not yet modeled. The same seed can yield different later random choices once the graphs diverge.</p></div>
      <div><h2>Inspect and continue</h2><p>The <Link href="/experiments/tree-playground/growth/juvenile">young plant inspector</Link> exposes quota and bud eligibility options alongside scene conditions and resumable export. This comparison fixes the environment so the quota’s effect is visible.</p></div>
    </section>
  </main>;
}

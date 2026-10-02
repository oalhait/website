import type { PlantDefinition } from '@plant-genesis/core';
import { iterateStudySpecimen, resolveStudyRunConfiguration, type StudyFrame, type StudyRunConfiguration, type StudySettings } from '../../lib/plant-growth/juvenile-study';

type StudyWorkerRequest = { definition: PlantDefinition; settings: StudySettings; run?: StudyRunConfiguration };

self.onmessage = (event: MessageEvent<StudyWorkerRequest>) => {
  const start = performance.now();
  try {
    const configuration = resolveStudyRunConfiguration(event.data.run);
    const extendedRun = event.data.run !== undefined;
    const runs = configuration.seeds.map(seed => ({ seed, iterator: iterateStudySpecimen(event.data.definition, seed, event.data.settings, configuration.ages), frames: [] as StudyFrame[] }));
    for (const age of configuration.ages) for (const run of runs) {
      const next = run.iterator.next();
      if (next.done || next.value.requestedDay !== age) throw new Error('Study frame sequence ended unexpectedly');
      run.frames.push(next.value);
      self.postMessage(extendedRun
        ? { seed: run.seed, frame: next.value, elapsedMs: performance.now() - start }
        : { seed: run.seed, frames: run.frames, elapsedMs: performance.now() - start });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};

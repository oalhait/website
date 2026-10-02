import type { PlantDefinition } from '@plant-genesis/core';
import { iterateStudySpecimen, studyAges, studySeeds, type StudyFrame, type StudySettings } from '../../lib/plant-growth/juvenile-study';

self.onmessage = (event: MessageEvent<{ definition: PlantDefinition; settings: StudySettings }>) => {
  const start = performance.now();
  try {
    const runs = studySeeds.map(seed => ({ seed, iterator: iterateStudySpecimen(event.data.definition, seed, event.data.settings), frames: [] as StudyFrame[] }));
    for (const age of studyAges) for (const run of runs) {
      const next = run.iterator.next();
      if (next.done || next.value.requestedDay !== age) throw new Error('Study frame sequence ended unexpectedly');
      run.frames.push(next.value);
      self.postMessage({ seed: run.seed, frames: run.frames, elapsedMs: performance.now() - start });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};

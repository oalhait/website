import type { PlantDefinition } from '@plant-genesis/core';
import { growStudySpecimen, studySeeds, type StudySettings } from '../../lib/plant-growth/juvenile-study';

self.onmessage = (event: MessageEvent<{ definition: PlantDefinition; settings: StudySettings }>) => {
  const start = performance.now();
  try {
    for (const seed of studySeeds) {
      const frames = growStudySpecimen(event.data.definition, seed, event.data.settings);
      self.postMessage({ seed, frames, elapsedMs: performance.now() - start });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};

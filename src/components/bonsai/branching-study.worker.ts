import { iterateBranchingStudy } from '../../lib/plant-growth/branching-study';
import type { StudyRequest } from './juvenile-worker';

self.onmessage = (event: MessageEvent<StudyRequest>) => {
  const start = performance.now();
  try {
    for (const message of iterateBranchingStudy(event.data.definition)) {
      self.postMessage({ ...message, elapsedMs: performance.now() - start });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};

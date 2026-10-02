import { iterateBranchingStudy, iterateFrameworkStudy } from '../../lib/plant-growth/branching-study';
import type { StudyRequest } from './juvenile-worker';

self.onmessage = (event: MessageEvent<StudyRequest>) => {
  const start = performance.now();
  try {
    const messages = event.data.experiment === 'hierarchy' ? iterateFrameworkStudy() : iterateBranchingStudy(event.data.definition);
    for (const message of messages) {
      self.postMessage({ ...message, elapsedMs: performance.now() - start });
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};

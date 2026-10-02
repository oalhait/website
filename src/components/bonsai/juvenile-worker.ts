import type { BranchingExperiment, BranchingVariant } from '../../lib/plant-growth/branching-study';
import type { PlantDefinition } from '@plant-genesis/core';
import type { StudyFrame, StudyRunConfiguration, StudySettings } from '../../lib/plant-growth/juvenile-study';

export type StudyRun = StudyRunConfiguration;
export type StudyRequest = { definition: PlantDefinition; settings: StudySettings; run?: StudyRun; experiment?: BranchingExperiment };
export type StudyMessage = { seed?: number; frame?: StudyFrame; frames?: StudyFrame[]; elapsedMs?: number; error?: string; policy?: BranchingVariant; settings?: StudySettings };
export type StudyWorker = {
  onmessage: ((event: MessageEvent<StudyMessage>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage: (request: StudyRequest) => void;
  terminate: () => void;
};

export function subscribeStudyWorker(worker: StudyWorker, request: StudyRequest, onResult: (message: StudyMessage) => void, onError: (error: string) => void) {
  let active = true;
  worker.onmessage = event => { if (active) onResult(event.data); };
  worker.onerror = event => { if (active) onError(event.message || 'The growth worker could not start.'); };
  worker.postMessage(request);
  return () => {
    active = false;
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
  };
}

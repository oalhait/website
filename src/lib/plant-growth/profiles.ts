import { californiaJuniper } from "./index.ts";
import type { SpeciesProfile } from "./index.ts";

export const juniperStudy: SpeciesProfile = Object.freeze({
  ...californiaJuniper,
  version: 2,
  branchingProbability: 0.26,
  apicalControl: 0.12,
  basalBranching: 3.5,
  terminalProbability: 0.64,
  branchAngle: 0.85,
  gravitropism: 0.015,
  phototropism: 0.025,
  tortuosity: 0.65,
});

export const lisbonLemon: SpeciesProfile = Object.freeze({
  ...californiaJuniper,
  id: "citrus-limon-lisbon-exploratory",
  internodeLength: 0.065,
  branchingProbability: 0.3,
  apicalControl: 0.28,
  basalBranching: 0.5,
  branchAngle: 1.1,
  gravitropism: 0.045,
  phototropism: 0.06,
  tortuosity: 0.22,
  leafArea: 0.004,
  leafRetention: 28,
  flushLength: 5,
  restLength: 3,
});

export const buckbrush: SpeciesProfile = Object.freeze({
  ...californiaJuniper,
  id: "ceanothus-cuneatus-exploratory",
  internodeLength: 0.022,
  branchingProbability: 0.22,
  apicalControl: 0.08,
  basalBranching: 3,
  terminalProbability: 0.65,
  lateralBuds: 2,
  branchAngle: 1.45,
  gravitropism: 0.055,
  phototropism: 0.035,
  tortuosity: 0.2,
  leafArea: 0.0015,
  leafRetention: 22,
  resourceGain: 920,
});

export const plantStudies = [
  {
    key: "juniper",
    name: "California juniper",
    scientificName: "Juniperus californica",
    profile: juniperStudy,
    foliage: "scale",
    observation:
      "Crooked, forked and often multistemmed; stiff, irregular branches.",
    hypothesis:
      "More low branching, weaker leader dominance and less upward steering. These rules do not yet reproduce mature forks or multiple basal stems reliably.",
    source: "https://www.fs.usda.gov/database/feis/plants/tree/juncal/all.html",
  },
  {
    key: "lemon",
    name: "Lisbon lemon",
    scientificName: "Citrus limon · Lisbon",
    profile: lisbonLemon,
    foliage: "broad",
    observation:
      "Vigorous, upright but spreading. Citrus extends in repeated growth flushes.",
    hypothesis:
      "Longer shoots, fewer low branches and alternating extension/rest windows: five intervals growing, three resting. This schedule is illustrative, not a measured season or lemon-specific bud-fate model.",
    source: "https://citrusvariety.ucr.edu/crc3504",
  },
  {
    key: "buckbrush",
    name: "Buckbrush shrub",
    scientificName: "Ceanothus cuneatus",
    profile: buckbrush,
    foliage: "small",
    observation:
      "A dense, stiff shrub with near-right-angle branchlets and small, usually opposite leaves.",
    hypothesis:
      "Short shoots, wide branch angles and two opposite lateral bud opportunities per node. Each bud activates independently; opposite leaves do not prove this branching rule.",
    source: "https://landscapeplants.oregonstate.edu/plants/ceanothus-cuneatus",
  },
  {
    key: "baseline",
    name: "Previous generic baseline",
    scientificName: "Original juniper hypothesis · v1",
    profile: californiaJuniper,
    foliage: "scale",
    observation:
      "The original implementation, retained to compare the effect of the new rules.",
    hypothesis:
      "A persistent upright leader with one lateral bud per node and strong upward steering. This is not a validated California juniper model.",
    source: "https://www.fs.usda.gov/database/feis/plants/tree/juncal/all.html",
  },
] as const;

export function studyForProfile(profile: SpeciesProfile) {
  return plantStudies.find(
    (study) =>
      study.profile.id === profile.id &&
      study.profile.version === profile.version,
  );
}

# California juniper: context for a plant genesis model

Recorded September 13, 2026. This is the current research context for natural tree generation. It supersedes the Chinese-juniper assumption and the foliage-first recommendation in the [initial reading guide](tree-growth-research.md). It records readings and design implications; no growth engine was implemented in this research unit.

## The outcome we are working toward

Omar identified the reference as **California juniper, Juniperus californica**. Our first milestone is to grow plausible, unwired juniper bushes from a minimal starting plant. Different random seeds should produce different individuals; the same seed, starting state, environment history, and model version should reproduce an individual’s development.

Structural credibility comes first: where axes originate, which ones continue, how their relative importance develops, and how wood accumulates. Detailed foliage appearance follows once the structures are convincing. Wiring, pruning for a bonsai style, pots, and the website’s scroll story remain subsequent work.

For an initial experiment, “from scratch” should mean a small seedling state without an authored adult trunk or crown. Simulating seed dispersal, germination chemistry, or individual cells is outside that proposed starting boundary. This is an engineering interpretation of the goal, not a claim that seedling establishment is biologically trivial.

## Reading coverage

The five core recommendations retained from the original numbered list are below. Original item 5, Flora of China, was excluded as requested. Full text means the article’s main text, methods, results, discussion, and figure/table descriptions were read; it does not mean the model was reproduced or every cited reference investigated.

| Original item | Reading | Material read in this pass | Most useful return point |
| --- | --- | --- | --- |
| 1 | Thomas, *Trees: Their Natural History*, second edition, 2014 | Publisher excerpts for chapters 6 and 7; **full book unavailable** | “The growing tree,” pp. 205–244; “The shape of trees,” pp. 245–283 |
| 2 | Barthélémy and Caraglio, *Plant Architecture*, 2007 | Full article, public CIRAD copy | Growth and branching; architectural unit; reiteration; morphogenetic gradients and meristem age |
| 3 | Perttunen et al., *LIGNUM*, 1996 | Full article, Aalto repository copy | Structural units; carbon allocation; secondary growth; model evaluation and discussion |
| 4 | Pałubicki et al., *Self-organizing Tree Models*, 2009 | Full article, author-hosted copy | Sections 4.1–4.5 and 7.3; Figures 7–13 and 19–21 |
| 6 | Beikircher and Mayr, *The Hydraulic Architecture of Juniperus communis*, 2008 | Full article, Wiley | Growth-form methods; Table 1; Figure 3; discussion |

The FSPM overview is retained as background, with its accessible abstract and indexed introduction/integration discussion revisited. A California juniper species review was also consulted to correct the target. The initial guide’s deeper shelf remains a follow-up bibliography, not a claim that all those books and papers have now been read.

## What the readings contribute

### Thomas: observe the history carried by the shape

The chapter 6 excerpt emphasizes variation in growth rates and establishment strategies. Chapter 7 relates the woody skeleton to leaf positioning and gives an example in lime trees where repeated terminal-bud loss and subsequent extension produce characteristic arches. The concrete lesson is to ask what sequence produced a visible branch. The lime example is not evidence for the same developmental sequence in California juniper.[^1]

**Use here:** annotate references with alternative explanations for junctions and changes in direction. Keep uncertainty visible when photographs cannot distinguish them. Full chapters 6 and 7, followed by trunks/branches and roots, remain an access-dependent reading task; these notes do not substitute for reading the book.

### Barthélémy and Caraglio: topology needs developmental meaning

The review separates organ initiation from elongation, immediate from delayed branching, and continuation of one growing axis from replacement by another. Branching order alone does not capture an axis’s developmental identity. Calendar age likewise does not determine the differentiation state of its growing point. Reiteration can repeat part or all of an architectural unit, rather than repeat one identical fork indefinitely.[^2]

Two cautions matter here. Diffuse branching can have organization that is difficult to see; it does not mean unconstrained randomness. Seasonal growth also does not establish an endogenous annual rhythm. The review discusses Cupressaceae in this distinction, so importing a pine-like annual whorl into our juniper would require separate evidence.[^2]

**Use here:** give continuation and lateral attachments different meanings, retain growing-point identity, and permit different axis roles. Keep organ initiation, extension, and maturation conceptually separate even if an early prototype combines their numerical updates. Do not assign a named architectural model, a fixed number of axis categories, or a reiteration rule to California juniper from this general review alone.

### LIGNUM: new shoots create costs elsewhere in the plant

LIGNUM couples segments, junctions, buds, and axes to a whole-tree carbon balance. Its annual allocation calculation includes new shoots, thickening existing wood, and aggregated roots. Growth at the extremities therefore induces supporting growth elsewhere. The pipe relationship concerns conducting sapwood, with heartwood tracked separately; it is not simply an equality between visible branch diameters.[^3]

The original implementation uses Scots pine and deliberately simplified architecture, including fixed 45-degree branch angles. It uses a centralized carbon pool with local modifiers, not fully autonomous branch budgets. Its discussion acknowledges limited validation and the need for better local light representation.[^3]

**Use here:** separate construction demand from available resources and distinguish active support tissue from accumulated wood. Preserve an existing segment’s size when supported foliage declines, rather than shrinking the whole skeleton. Borrow the accounting structure; do not copy pine branching, annual timing, fitted coefficients, or fixed root/foliage proportions as California juniper facts. A dimensionless vigor model must be labeled as such rather than presented as carbon physiology.

### Pałubicki et al.: branching opportunities and their fate are different

The model limits new branches to buds, then uses light or space and allocation rules to determine their development. This joins architectural constraints with competition. Its extended Borchert–Honda allocation biases continuing versus lateral axes; another formulation prioritizes entire axes. New shoot direction combines existing orientation, environmental opportunity, and tropism.[^4]

This is a practical visual baseline, with important limits. The authors explicitly leave objective validation against real bud fates and branch distributions for future work. Their model also omits subsequent active reorientation and passive bending of established branches. The light-driven resource is an abstraction, not a measured hormone or carbon supply.[^4]

**Use here:** test bud competition before introducing more curve controls. Exclude the paper’s procedural brushes and prescribed shape guidance from the natural-growth baseline. Retain its distinction between architecture and environment, while treating its shedding and diameter calculations as candidate approximations. A convincing picture from this algorithm is evidence of visual capability, not validation of California juniper development.

### Beikircher and Mayr: shrub and tree forms differ internally

At one Austrian site, the authors compared *J. communis* shrubs and trees. Growth-form measurements used three shrubs and three trees. Shrubs had multiple comparable axes; trees had a distinct main stem and differentiated branches. Terminal-to-longest-lateral extension averaged about 1.4 in shrub shoots and 4.2 at treetops. Hydraulic properties also differed by growth form and axis position.[^5]

These are observations, not a controlled experiment establishing the cause of the forms. The groups differed in age, and neither the species nor habitat matches our target. The numerical ratios are examples of measurable architectural differences, not defaults for *J. californica*.[^5]

**Use here:** compare relative extension and axis hierarchy within real specimens. Preserve room for multiple structural roles within one plant. Do not translate “juniper bush” into a short version of one dominant trunk, or infer a California shrub-to-tree transition from this study.

### FSPM: choose the feedback we can explain and test

Louarn and Song describe functional–structural modeling as integration of plant organization with the processes governing development. They identify integration, complexity, interoperability, and connections across scales as continuing difficulties. Their discussion also notes how often models represent only shoots or roots rather than their interaction.[^6]

**Use here:** build one explicit feedback loop first and state its boundaries. We can begin with structural development and approximate local resource availability, while exposing the root assumptions. More physiological detail should answer a concrete question or improve a measured result. Using an FSPM framework does not itself make a species profile realistic.

## What California juniper changes

The Forest Service’s California juniper review describes irregular, stiff branching and frequently multiple stems. It also describes the species as nonsprouting after fire. A shrub’s multiple stems therefore should not be explained automatically by a generic post-damage resprouting rule.[^7]

The same review discusses contrasting seedling and adult shade responses and water limitation. Some of those statements trace to broader pinyon-juniper literature. This is an older synthesis, written in 1992; its summary numbers are not a calibrated dataset for our simulator. In particular, a reported long growing season should not become an assumption of uniform daily extension.[^7]

For our model, the implications are hypotheses to investigate: allow structural irregularity; distinguish early establishment from later growth; and examine moisture alongside light. We should not optimize every old branch toward smooth curvature or assume brighter conditions always improve every developmental stage. The origin and timing of multiple basal axes still need direct California juniper observations.

## Proposed model boundaries

The following is project synthesis. It is a candidate design for a research prototype, not a specification validated by these papers.

### A persistent developmental graph

Our existing `tree-model.ts` represents branches and styling state. Its current `grow` operation changes age, thickness, and foliage without producing new shoots. The five studies use authored major forms with seeded detail. Those implementations can supply comparison images, but they do not yet meet the genesis goal.

A separate growth state should retain the information needed to reconstruct how an individual arose:

| State | Proposed responsibility |
| --- | --- |
| Individual | Taxon, provenance, initial condition, simulation clock, model/profile versions, random seed |
| Growing point | Stable identity, attachment, orientation, developmental state, eligibility and activity history |
| Axis | Ordered continuations, lateral attachments, role, and any recorded change of role |
| Shoot increment | Birth interval, originating growing point, node sequence, extension history |
| Wood | Persistent geometry, dimensions, tissue state at the chosen resolution, loss/damage events |
| Functional surface | Approximate photosynthetic area and occupancy attached to shoots |
| Environment | Explicit light and moisture assumptions, seasonal history, root/resource boundary |
| Events | What changed, when, affected identities, applicable rule, and relevant inputs |

The first engine need not implement a separate class for every row. It does need to avoid losing these distinctions in an anonymous list of line segments. Represent the plant in physical model coordinates, with display scale handled separately. Prefer 3D structural state even if the first inspection view is a simple projection, so overlap on the screen does not imply contact or identical light exposure.

### One inspectable development cycle

1. Read a consistent snapshot of the plant and environment. Compute the local conditions used by the active rules.
2. Establish eligible growing points and candidate transitions. Make delayed activation different from creating a new attachment anywhere along old wood.
3. Estimate candidate construction and maintenance demands at the chosen level of approximation. Allocate the available budget without silently generating unsupported growth.
4. Apply accepted transitions, extending existing shoots or forming new ones. Record their origins and physical dimensions.
5. Update supporting wood and functional surface. Record inactivity, death, and physical loss as distinct events if those processes are enabled.
6. Export the new state, event history, and measurements. Generate a view from that state.

This ordering needs numerical testing before adoption. For example, reducing step size should not accidentally multiply branching opportunities. Until timing is calibrated, label the clock in simulation intervals rather than claim that 60 updates reproduce a 60-year-old plant.

The plant should be able to stop extending when a rule has no valid outcome. A branch-count limit is a computational limit to report, not a biological reason to delete wood. Likewise, a stalled allocation solver must report failure rather than quietly resize the tree into a plausible picture.

### Defer foliage appearance while retaining its functional role

The structure review can use bare wood, colored axes, and simple markers for growing points. If the model’s growth depends on leaf area or shading, retain a coarse, inspectable surface estimate attached to shoots. No detailed leaf mesh, scale arrangement, texture, or bonsai foliage pad is needed for that experiment.

Turning off the foliage display must not change the growth result. Changing its functional area should. Keeping those operations separate will let us improve visual foliage later without invalidating structural comparisons.

### Reproducible variation

Treat stochasticity as variation within named developmental decisions. Separate differences between individuals from variation among shoots and variation in environmental history. Do not redraw an individual’s underlying traits at every update.

Store model version, profile version, environment history, initial state, and random seed together. Use stable organ identities and independent random streams for growth and rendering. For paired experiments, key developmental draws to identities and events where practical; one extra lateral shoot should not reshuffle every unrelated random decision.

The software contract should include identical replay within the supported runtime, equivalent uninterrupted and save/resume runs, and independence from camera position, frame rate, leaf-display settings, and collection iteration order. If floating-point behavior limits cross-runtime identity, state that boundary explicitly.

Variation across seeds should alter developmental history and measurable structure. Five foliage textures on one authored trunk would fail this goal. Equal outcomes for two particular seeds are not inherently a bug; the useful test concerns diversity across a collection under a profile that permits variation.

## How we will judge the first growth experiment

We need both a working software contract and evidence that the resulting structures resemble the target. Neither substitutes for the other.

Use identified California junipers, keeping wild plants, untrained nursery plants, and styled bonsai distinguishable by provenance and maintenance history. Observe multiple individuals and developmental stages. A single old, striking bonsai cannot tell us the typical growth trajectory of an unwired bush.

For an initial comparison, generate a fixed collection of roughly 20 seeds under shared conditions and preserve every result. That number is a practical inspection batch, not statistical validation. Compare the authored baseline, a developmental baseline, and a version with environmental feedback using the same views and reference set.

| Question | Evidence to collect | Failure that would matter |
| --- | --- | --- |
| Did the structure develop? | Timelapse and inspectable birth/attachment history | Adult branches appear through rescaling or unexplained insertion |
| Is the hierarchy plausible? | Basal-axis count, continuation patterns, relative extension and thickness | Every individual has the same trunk and mirrored tiers |
| Is variation meaningful? | Structural distributions across all seeds | Only cosmetic detail changes, or a few attractive seeds conceal failures |
| Does a proposed mechanism help? | Paired runs with that mechanism disabled | Added complexity changes the image without improving agreement |
| Does the geometry preserve history? | Bare structure over time, stable attachments, wood dimensions | Old geometry is redrawn whenever the seed or age is advanced |
| Are environmental responses supported? | Repeated observations with conditions and uncertainty recorded | A visually plausible response is accepted without target-species evidence |

Keep individuals or later observation intervals out of parameter fitting and use them for evaluation. Record ambiguous connections as ambiguous: a two-dimensional photograph cannot reliably reveal every branch attachment. Photograph the same accessible shoots over time to distinguish new extension from a change in viewpoint.

For the software, write tests for graph validity, valid transition origins, replay, save/resume, budget behavior, and rendering independence. Test boundary cases such as no available growth, missing environmental data, and computational limits. These tests prove the implementation’s contract; reference comparisons assess the biology.

## Open questions that should remain visible

- How and when do multiple basal axes arise in seed-grown California juniper? How does that differ from low branching that merely appears multistemmed?
- Which growing points persist, activate immediately, activate later, or cease? How does their behavior vary with position and developmental stage?
- What is the timing of organ initiation and extension under the target climate and moisture conditions?
- Which changes in branch direction reflect successive extension, a change of leading axis, or later mechanical reorientation?
- Which measures distinguish our target’s young bushes from generic procedural conifers before detailed foliage is shown?
- How much explanatory power do local light and a coarse resource model add beyond developmental rules alone?

Each future parameter should record units, applicable conditions, evidence, uncertainty, and whether it is measured, borrowed from another species, or an exploratory choice. Numerical controls should keep that provenance visible. The readings provide mechanisms and vocabulary; they do not supply a complete California juniper parameter set.

Generalization to another species should test whether the engine can express a different developmental strategy through documented rules and states. Sharing only geometric controls would be a weak form of reuse. Start that test after the California profile has an evaluated structural baseline.

## Sources and access

Public PDFs were read from temporary local files and were not added to the repository. Publisher access failures were worked around only by consulting public author or institutional copies. The unresolved full-book reading remains explicit below.

[^1]: Peter A. Thomas (2014), *Trees: Their Natural History*, second edition. Cambridge University Press. **Excerpts only:** [chapter 6, The growing tree](https://www.cambridge.org/core/books/abs/trees/growing-tree/6A3799113B5E2D7A4B9D4D5AE86BC4C4), [chapter 7, The shape of trees](https://www.cambridge.org/core/books/abs/trees/shape-of-trees/9E82A51807BEB96A3AD5EAF3CFD5EFAB). A readable full copy is still needed to complete this reading.

[^2]: Daniel Barthélémy and Yves Caraglio (2007), *Plant Architecture: A Dynamic, Multilevel and Comprehensive Approach to Plant Form, Structure and Ontogeny*. Annals of Botany 99:375–407. [Article](https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/), [public CIRAD PDF read](https://amapstudio.cirad.fr/_media/soft/xplo/private/private/barthelemy_caraglio_2007_ann_bot.pdf). DOI: 10.1093/aob/mcl260.

[^3]: Jari Perttunen et al. (1996), *LIGNUM: A Tree Model Based on Simple Structural Units*. Annals of Botany 77:87–98. [Aalto repository PDF read](https://aaltodoc.aalto.fi/server/api/core/bitstreams/61f04bc6-fc8f-4cc4-984f-30751f659d64/content).

[^4]: Wojciech Pałubicki et al. (2009), *Self-organizing Tree Models for Image Synthesis*. ACM Transactions on Graphics 28(3), article 58. [Author page](https://wp.faculty.wmi.amu.edu.pl/Self.html), [author-hosted PDF read](https://wp.faculty.wmi.amu.edu.pl/Self-organizing_tree_models_for_image_synthesis.pdf).

[^5]: Barbara Beikircher and Stefan Mayr (2008), *The Hydraulic Architecture of Juniperus communis L. ssp. communis: Shrubs and Trees Compared*. Plant, Cell & Environment 31:1545–1556. [Full text read](https://onlinelibrary.wiley.com/doi/full/10.1111/j.1365-3040.2008.01860.x). DOI: 10.1111/j.1365-3040.2008.01860.x.

[^6]: Gaëtan Louarn and Youhong Song (2020), *Two Decades of Functional–Structural Plant Modelling: Now Addressing Fundamental Questions in Systems Biology and Predictive Ecology*. Annals of Botany 126:501–509. [Article](https://pmc.ncbi.nlm.nih.gov/articles/PMC7489058/). Abstract and indexed introduction/integration discussion revisited; direct full-page retrieval was intermittent. DOI: 10.1093/aob/mcaa143.

[^7]: Amy B. Cope (1992), *Juniperus californica, California Juniper*. USDA Forest Service, Fire Effects Information System. [Species review](https://research.fs.usda.gov/feis/species-reviews/juncal). Botanical/ecological characteristics, seasonal development, succession, fire response, and cited-source list consulted. Treat this as a historical synthesis, including broader pinyon-juniper references, rather than a direct longitudinal growth dataset.

## Implementation checkpoint — September 26, 2026

The first [TypeScript growth core](../../../src/lib/plant-growth/README.md) now implements a minimal seedling, persistent 3D segments and buds, delayed lateral activation, seeded variation, local environment callbacks, a dimensionless shoot-construction budget, and save/resume with recorded environmental samples. A separate [growth playground](http://localhost:3000/experiments/tree-playground/growth) projects it through the existing bark and foliage painter while preserving the authored reference.

The library guide records the API, approximations, limits, and the complete 20-seed smoke experiment. This closes the initial software foundation, not species calibration: the current forms have strong upright continuation, foliage retention is a fixed interval rule, and supporting wood is an allometric approximation outside the resource budget. Assess these choices against young unwired California junipers before treating them as biological findings. Wiring remains outside this model.

## Species comparison checkpoint (2026-09-26)

The first core generated an upright leader with branches repeatedly steered upward.
That is a generic architecture, not sufficient evidence of California juniper
fidelity. Keep this version as a comparison baseline rather than silently changing
its saved profiles. The growth laboratory now offers three structural hypotheses:

| Study | Botanical evidence | Rule being tested, not established by the source |
| --- | --- | --- |
| California juniper | [USFS FEIS](https://www.fs.usda.gov/database/feis/plants/tree/juncal/all.html) describes crooked, forked, multistemmed growth and stiff, irregular branches. | Weaker leader dominance, stronger early lateral activation and less upward steering. These do not yet explain mature forks or basal stem formation. |
| Lisbon lemon | [UCR's Lisbon accession](https://citrusvariety.ucr.edu/crc3504) describes vigorous upright-spreading growth. [Texas A&M citrus guidance](https://aggie-horticulture.tamu.edu/fruit-nut/fact-sheets/citrus/) describes repeated growth flushes in its regional context. | Longer shoots and five extension intervals followed by three rest intervals. The numbers are illustrative, not an annual schedule, a lemon-specific phenology calibration, or evidence of particular terminal-bud fates. |
| Buckbrush (*Ceanothus cuneatus*) | [Oregon State](https://landscapeplants.oregonstate.edu/plants/ceanothus-cuneatus) describes a dense, stiff shrub, nearly right-angle branchlets and small, usually opposite leaves. | Short shoots, wider branch angles and independently activated opposite lateral bud opportunities. Opposite leaves alone do not establish realized branching frequency; node orientation between successive nodes remains random. |

All studies still share generic climate sensitivity, a simplified resource budget,
and persistent terminal buds. The early-branching multiplier acts on segment birth
time, not height or root-crown position. Their apparent size is not biological age,
and the viewer fits each individual separately. Broadleaf markers replace juniper
sprays for lemon and buckbrush; they are visualization cues only.

The useful next validation target is a measured architectural comparison: first-fork
height, basal stem count, branch-angle distributions, leader persistence and shoot
length distributions across multiple individuals and ages. Use photographed or
measured juveniles as well as mature specimens. Do not infer a growth mechanism
from a mature silhouette alone or tune one seed until it resembles a bonsai.

## Helios cross-check and engine audit (2026-09-26)

The current TypeScript engine is a reproducible stochastic branching prototype.
Its software contracts work, but no species profile has biological validation.
The juniper revision changed coefficients without adding the developmental
mechanisms needed to establish juniper architecture. A more appealing lemon seed
does not demonstrate that its growth rules are correct.

### What the engine actually computes

The state in `src/lib/plant-growth/index.ts` is a graph of axes, straight woody
segments and buds. Every plant starts with one vertical 2.5 cm segment and one
terminal bud. A segment carries endpoints, radius and an aggregate leaf-area
number; it is not a complete botanical node with attached functional leaf organs.
The first segment has no lateral buds, and no process adds new buds to old wood.
Consequently there is no mechanism for new root-crown stems or adventitious shoots.

Each interval performs these operations:

1. Sample light, water and temperature at every existing segment endpoint.
2. Calculate local vigor as `light × water × max(0, 1 − abs(temperatureC − 22)/22)`.
   All species share this response. Temperature controls a multiplier, not a
   developmental clock; water is an input number, not a soil/root/hydraulic state.
3. Add `leafArea × vigor × resourceGain` over the plant to a shared budget.
   There is no tissue maintenance cost, and thickening does not spend this budget.
4. Give each eligible bud another random activation opportunity. A lateral bud
   waits at least two intervals; if it loses a draw or cannot afford growth, it
   can try again later. "Apical control" is a global coefficient, not a signal
   from a particular terminal bud to its neighboring lateral buds.
5. Rank successful candidates using vigor, a terminal preference and randomness.
   Add shoots until the budget or segment capacity is exhausted. Every extension
   costs the same amount despite different length, radius and leaf area.
6. Choose direction by normalizing previous direction + independent random
   perturbation + upward bias + light-direction bias. Add a fully extended,
   straight segment immediately. Existing endpoints never move.
7. Put one lateral opportunity at the new segment's end, or two opposite ones
   for buckbrush. Azimuth is random between nodes. A terminal bud continues
   indefinitely; an activated lateral bud is spent and creates a new terminal.
8. Expire each segment's foliage at a fixed age. Increase radius according to
   supported leaf area, retaining the maximum previous radius. Carry forward
   at most three extension-cost units and record the interval.

Lemon adds a repeating whole-plant gate: five extension intervals, three rest
intervals. This is not a measured lemon season. There are no differentiated shoot
types, terminal retirement, branch mortality, shoot replacement or ground/collision
constraints. Memory/segment limits stop the whole simulation for computational
reasons. Intervals have no calibrated duration.

The viewer projects 3D endpoints to 2D and draws woody outlines. Its broadleaf
markers and juniper sprays are decoration, not the geometry sampled for light.
The canopy approximation uses aggregate foliage at segment endpoints, not the
rendered leaves. It also does not solve sunlight transport through scene geometry.

### Why these choices affect naturalness

- **Every shoot behaves similarly.** Branch order weakly reduces length and
  activation, but there is no distinction between a structural leader, lateral
  extension and a short foliage-bearing shoot. The model repeatedly reproduces
  the same architectural motif.
- **Repeated opportunities bias toward eventual branching.** With an illustrative
  independent activation chance of 0.1 on each of 20 eligible intervals, the
  probability of at least one success is `1 − 0.9^20`, approximately 88%. Actual
  probabilities vary with conditions and budget, but there is no explicit
  permanent non-branching fate to counter this effect.
- **More randomness is not more biological structure.** Juniper version 2 raised
  `tortuosity` from 0.16 to 0.65. That increases directional disturbance; it does
  not explain why a leader is replaced, why a fork persists, or how an old trunk
  develops. Turning is per extension, not calibrated curvature per unit length.
- **The basal rule is mislabeled biologically.** It tests `bornStep < 5`, not
  distance from the base or developmental identity. A late low shoot gets no
  benefit. Additional root-crown stems cannot arise at all.
- **Light feedback is incomplete.** Shade can slow shoot production, but cannot
  trigger branch loss. Changing the rendered leaf size does not change light
  interception. A single global resource pool obscures local branch economics.

These are diagnoses of the implementation, not proof of which additional
mechanism governs California juniper. Mature forked silhouettes alone cannot
identify the developmental history that produced them.

### Cross-check against Helios

Reviewed the current [Plant Architecture documentation](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html),
[Carbohydrate Model documentation](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html),
and [December 2025 architecture technical report](https://arxiv.org/html/2512.17966v1).
For source-level checks, pinned upstream commit
`da5103dfca17977ddd887abf8bd63ae5d58b4a8a`, read September 26, 2026.

The architecture documentation describes phytomers (internode plus attached
organs), multiple shoot types, bud-break delays, node limits and gradual
elongation. Its current curvature formulation retains curvature state along arc
length, rather than adding independent turns of arbitrary size at every node.
The listed model library does not include California juniper, lemon or buckbrush.
These capabilities offer implementation patterns, not ready-made species validation.

The optional carbohydrate model distinguishes per-shoot pools, photosynthetic
inputs, tissue construction, maintenance and transport. Carbon shortage can
change growth or remove shoots. Its documented defaults are based on almond;
they should not become juniper constants by copying them.

The 2025 report describes species-specific callbacks and parameterized shoot
types. It also distinguishes constructing a plant from growing it over time,
and identifies broader carbon-model calibration as further work. The report
and current documentation are different versions; formulas should be verified
against a pinned implementation before adoption.

Two concrete source checks matter:

- [PlantArchitecture.cpp](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L1457)
  assigns bud states and child shoot types. In the inspected non-dormancy path,
  failed bud-break selection can mark a bud dead. Our buds instead retry every
  eligible interval. The same file's curvature calculation maintains correlated
  perturbations and integrates turns over segment length.
- [PlantLibrary.cpp](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantLibrary.cpp#L682)
  constructs an almond trunk, disables its terminal meristem and installs scaffold
  branches. This builder is useful for a trained orchard tree; it does not show
  that those large-scale features emerged from simulated seedling development.

### Seed sensitivity experiment

At local implementation commit `199586f9e5d5498164ff3f655fe646fe8e16ee5b`, run
seeds 1–50 for each current profile for 25 intervals, with the default 1,500 segment
cap and `canopyEnvironment(uniformEnvironment())`: light 1, water 0.8, temperature
22°C, overhead light. No seeds were discarded. Each run is reproduced by
`growPlant(createPlant({ seed, profile }), canopyEnvironment(uniformEnvironment()), 25)`.

| Study | Segments, min / median / max | Axes, min / median / max | Height cm, min / median / max |
| --- | --- | --- | --- |
| Juniper v2 | 89 / 188.5 / 322 | 26 / 56 / 96 | 30.52 / 43.74 / 59.49 |
| Lisbon lemon | 16 / 45 / 103 | 4 / 13 / 31 | 43.52 / 68.15 / 92.30 |
| Buckbrush | 198 / 386 / 555 | 85 / 150 / 217 | 20.90 / 30.70 / 45.32 |

Lemon seed 17 had 33 segments and 8 axes at interval 25. All 150 runs had exactly
one child attached to the starting segment, consistent with the missing basal
bud mechanism. These measurements demonstrate seed sensitivity and structural
constraints, not naturalness or realistic growth rates. They contain no visual
ratings or comparison with measured plants. View auto-fitting can hide size
variation, so future comparisons need a shared scale as well as multiple angles.

### Recommended next development unit

Preserve the graph, deterministic replay, serialization, environment callback
and renderer separation. Replace the generic shoot-development rules before
further tuning the juniper silhouette.

1. Establish a juvenile California juniper reference set with identified species,
   scale, multiple views and developmental context where available. Decide which
   observations constrain shoot types, node placement, bud fates and first forks.
   Do not invent a root-crown resprouting mechanism from adult multistemmed habit.
2. Introduce explicit nodes/phytomers, shoot types and typed bud states: dormant,
   extending, arrested and dead. Define legal transitions, extension timing and
   shoot-type succession as species strategies. Missing evidence stays labeled
   as a hypothesis. Retain permanent IDs across developmental events.
3. Separate organ initiation from gradual elongation. Give trajectories length-based
   curvature with persistence. Soft growing tissue may elongate; mature wood should
   not be arbitrarily reshaped to improve a silhouette. Constrain shoots against
   the ground without treating that as a complete mechanics model.
4. Compare a fixed ensemble at several stages and angles. Measure branch order,
   node spacing, first-fork location, relative shoot lengths and tip persistence;
   judge against held-out observations, not a preferred seed. Include controlled
   light experiments, but avoid claiming species physiology from generic inputs.
5. Add per-shoot resource accounting and more faithful foliage/light coupling
   after architectural rules can be independently tested. Defer full hydraulics,
   mechanical wiring and photorealistic foliage.

Success for this unit is a defensible juvenile growth model across an ensemble,
with explicit failures and uncertainty. Passing deterministic software tests or
producing one attractive tree does not meet that criterion.

## Interval-400 failure and revised modeling direction (2026-09-27)

The user rejected the renewed branch at interval 400. Its earlier appearance was a useful anatomy checkpoint, but extending those rules did not establish a credible growth model. Retain this experiment as a comparison case; do not tune its probabilities or raise its limits as the main route to realism.

### What the branch experiment actually does

Audited `branch-growth.ts` after the shoot-renewal checkpoint. Each axis receives a node budget based on branching order. Extension adds fully sized 0.65 mm increments. Lateral opportunities use fixed spacing and release probabilities. Renewal grants additional increments through another order-based draw. It does not consult foliage productivity, available carbon, local exposure, neighboring geometry, or a distinct shoot role. The uniform `capacity` argument scales extension speed and gates decisions at zero; it is not an energy budget. Wood radius is derived from accumulated descendant node counts, with one radius across an axis's woody portion.

Reproduction: `growBranch(createGrowingBranch(1, "renewing"), interval)`, with default capacity. No seed filtering:

| Interval | Axes | Axes of order 4 | Resting axes |
| --- | ---: | ---: | ---: |
| 200 | 265 | 151 | 252 |
| 300 | 565 | 357 | 564 |
| 400 | 1,024 | 674 | 1,004 |

Nearly all axes are resting at each late checkpoint because they have spent their assigned budgets. This does not demonstrate resource limitation. Holding capacity at zero for 200 intervals after interval 200 retains all 265 axes while tissue continues aging; the model has no maintenance deficit or death state. The combination of repeated branching, retained axes, fixed curvature and coarse wood rendering explains implementation-level causes of the dense result. Which biological processes would quantitatively correct it remains an open question.

### Helios mechanisms to use as explicit reference contracts

Re-read the [architecture documentation](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html), [carbohydrate documentation](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html), and [2025 technical report](https://arxiv.org/html/2512.17966v1). Source checks below retain upstream pin `da5103dfca17977ddd887abf8bd63ae5d58b4a8a` rather than silently mixing implementations.

- **Shoot identity and succession:** [`sampleChildShootType`](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L5350) chooses among named shoot types. Our branching order is topology, not a substitute for compact versus extension-shoot identity.
- **Initiation versus expansion:** [the growth loop](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L9408) elongates existing internodes separately from [new phytomer production](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L9580). Our branch prototype's instant increments omit this distinction.
- **Optional resource feedback:** [the source integration](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L9654) conditionally charges maintenance and growth, transfers carbon, adjusts initiation timing and checks organ abortion. The separate carbohydrate documentation says this model is disabled by default, needs initialized reserves and photosynthetic inputs, and uses almond-based defaults. Those are not juniper constants. It also explicitly says direct carbon modulation of elongation is not implemented; do not describe every growth process as carbon-limited merely because this module is enabled.
- **Spatial response:** the architecture documentation's optional perception-cone mechanism steers new growth toward gaps. It is distinct from a light-interception model; either one alone is not a complete environmental simulation.

The source-sink framework is useful, but Helios also relies on parameterized architecture and species-specific construction. Its reported calibration limitations still matter. A plausible Helios render is not proof of seed-to-mature-tree emergence, and reproducing its APIs would not validate our California juniper rules.

### Next implementation gate

Keep the 3D graph, stable IDs, replay, event inspection, scale-leaf geometry and renderer separation. Replace the branch experiment's growth policy, reusing tested pieces of the earlier development engine where appropriate instead of creating another disconnected public engine.

The next prototype should start with one extension axis and two attached laterals so mechanisms can be tested independently of seedling architecture. This is a diagnostic fixture, not an asserted natural germination state. Its minimum scope is:

1. Explicit shoot roles and allowed child-role transitions; separate bud activation, organ initiation and elongation. California juniper's ordinary/whip distinction motivates roles, but transition rates remain assumptions until observed.
2. Per-shoot foliage area and intercepted-light inputs; uniform exposure and a scene provider share the same interface. Rendered leaf cohorts and functional leaf cohorts must agree. Account explicitly for the fixture's initial reserves or imported support.
3. A per-shoot balance for assimilation, maintenance, construction and transfer. Use stated units and parameter provenance. Immature growth and foliage expansion must be charged; reserves must not become an untracked source of free geometry. Any normalized placeholder must be labeled as such.
4. Recorded allocation/deficit decisions, then an explicit sustained-stress policy that distinguishes arrested growth, tissue death and retained dead wood. Do not equate one shaded interval with death or remove branches to improve the picture.

Acceptance combines mechanism tests and visual evidence. Check carbon bookkeeping and transfer conservation, gradual extension and attachment integrity, replay across step sizes, low-light slowdown relative to a matched full-light run, and recovery before the selected stress threshold. Compare architecture alone, spatial response, resource feedback and their combination to identify what actually changes the result. Then run a fixed seed ensemble at multiple stages against photographed branch architecture. Passing unit tests alone is not a realism checkpoint. Expand to a whole bush only after this smaller experiment is defensible; wiring remains later work.


### Resource trial implementation (2026-09-27)

The [small resource trial](http://localhost:3000/experiments/tree-playground/branch-study/resources) implements the accounting and gradual-expansion gate. It uses a fixed woody support and two growing extension laterals, rather than growing the supporting axis during the test. The policy is exposed through the existing branch-growth entry point; shared geometry, projection and drawing remain in use. Its [API and assumptions](../../../src/lib/plant-growth/README.md#resource-driven-branch-trial) define the fixture, coefficients and accounting order.

For seed 1 at model day 32, the upper extension is 15.98 mm under full exposure and 6.14 mm under an imposed 8% exposure above the support. This is a model result, not measured juniper growth. The same leaf cohorts supply assimilation and appear in the drawing; finite reserves pay both stem and leaf construction. Individual and whole-fixture carbon balances close, transfer fluxes are recorded, brief deprivation permits recovery, and sustained deficits invoke an explicit uncalibrated death rule.

The important remaining distinction is architecture versus physiology. The small silhouette is bounded by prescribed extension and compact roles, node counts and bud opportunities; resource feedback changes their development within those bounds. It does not discover a juniper architecture. Uniform-versus-local exposure isolates the resource response, while spatial steering and self-shading remain absent. The next biological gate is to compare these small shoot proportions and branching transitions against observed California juniper shoots before introducing renewal or a whole-bush generator. A passing ledger is necessary evidence for the mechanism, not evidence that the species model is correct.

## Developmental-stage audit after the resource trial (2026-09-27)

**Conclusion:** the new trial tests carbon bookkeeping and a light response; it still prescribes the architecture. The interval-400 failure cannot be repaired by resource accounting alone. The next implementation should correct how organs and buds develop, while treating the current carbon, allocation and mortality policies as competing hypotheses. No simulation behavior changed in this research checkpoint.

### Readings revisited and additional evidence

- **[Barthélémy & Caraglio (2007)](https://amapstudio.cirad.fr/_media/soft/xplo/private/private/barthelemy_caraglio_2007_ann_bot.pdf), pp. 376–381, 388–395:** organ production and expansion are distinct; branching may be immediate or delayed. Axis identity depends on position and developmental state, not just branch order. Reiteration repeats an architectural unit or part of it. These are modeling distinctions, not a California juniper transition table. The discussion of environmentally masked continuous growth in some Cupressaceae is a reason to avoid assuming obligatory winter dormancy for our species.
- **[Prigge & Gibson, California juniper](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf):** ordinary shoots have overlapping scales and short internodes; rapidly extending whip shoots can expose the stem and bear different, awl-shaped leaves. This supports differentiating shoot anatomy. It does not establish our ten-node extension unit, twelve-node compact unit, branching every third node, or a rule that compact shoots never branch. All remain fixture assumptions.
- **[Mason et al. (2014), sugar demand and apical dominance](https://pmc.ncbi.nlm.nih.gov/articles/PMC4000805/):** experiments on pea distinguish rapid bud release associated with sugar supply from subsequent branch development. This supports testing bud activation separately from sustained outgrowth; it does not license a sugar-only or auxin-only juniper rule. Read the indexed experimental results and methods; direct PMC full-page access returned a browser check.
- **[Woodruff, Bond & Meinzer (2004), turgor and shoot growth](https://research.fs.usda.gov/treesearch/7206):** the authors' abstract reports Douglas-fir measurements consistent with water-pressure constraints on shoot expansion. It is evidence to investigate a water-limited expansion process separately from carbon supply, not a juniper coefficient source or a full-paper review.
- **[Bastien, Douady & Moulia (2015), shoot tropism](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1004037):** the model combines responses to light direction, gravity and curvature, with photogravitropic comparisons against oat coleoptiles. It motivates an explicit orientation process. It does not validate applying those parameters to woody juniper or mechanically bending established branches. Light used for photosynthesis and light used as a directional cue need separate contracts.
- **[Helios architecture documentation](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html):** phytomer emergence timing, internode extension, leaf expansion and shoot identity have separate parameters. Our serial internode expansion is an additional restriction, not required by that architecture. The live documentation now also describes curvature per unit length with spatial correlation and notes a change from the older per-segment scheme. Treat this as a new documentation observation; it does not update the pinned source audit above. The [carbohydrate documentation](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html) still warns that direct carbon modulation of elongation is not explicitly implemented. Our reserve-limited elongation is our own hypothesis.

### Developmental stages and version-1 coverage

These processes overlap and recur; they are not a single linear animation from seed to adult. The audit below distinguishes missing features from intentionally omitted parts of a branch fixture.

| Process | What the version-1 resource trial represents | Gap to address |
| --- | --- | --- |
| Establishment | Pre-existing wood, two leafy shoots and 0.7 mg C reserves | No seed, germination, root or seed-reserve transition. Keep the fixture labeled; do not present it as plant genesis. |
| Organ production | Creates the next internode only after the current one reaches its target length | No independent initiation clock, preformed organs or overlapping expansion cohorts. |
| Bud development | Creates an opportunity at completed extension nodes 3, 6 and 9; fixed fate draw, three-day delay, then funds | No distinction between a bud that is temporarily inhibited and one permanently excluded by architecture; no apex-dependent competition. |
| Shoot differentiation | Two fixed extension axes produce compact axes; compact axes cannot branch | No measured progression through juvenile, extension and ordinary-shoot states, or supported continuation/replacement rules. |
| Environmental response | Scalar exposure pays for extension and foliage; gentle seeded bends set direction | No water-limited expansion, temperature response, self-shadowing, directional response or space feedback. |
| Persistent woody structure | Fixed radii; tissue changes color; twelve deficit days cause death, including all descendants of a dead support | No paid secondary thickening, conducting/living tissue distinction or validated stress damage and recovery. |

The [OSU species account](https://landscapeplants.oregonstate.edu/plants/juniperus-californica) distinguishes awl-like seedling foliage from adult scales. Therefore even a perfect adult branch module would not establish a seedling model. The [USFS California juniper review](https://research.fs.usda.gov/feis/species-reviews/juncal) associates establishment with shade and describes a dry-summer habitat. Its shade statement does not separate radiation from temperature or moisture. Our light-only trial cannot explain that establishment environment, and its low-light death treatment must not be interpreted as a species shade-tolerance experiment.

### Reproduced limitations in our implementation

Audited `src/lib/plant-growth/branch-resource.ts` at commit `4dd1267`, using `growResourceTrial(createResourceTrial(seed), 96, trialEnvironment(scenario))` for every seed 1–8.

- **Full light:** 7–9 axes, zero deaths, and 19.734–23.682 mg C remaining at day 96. Completed units still stop at prescribed node counts. Surplus carbon cannot create a new developmental program. This is not itself a bookkeeping error.
- **Low light:** all three starting axes die for every seed. That is the result of our coefficients and death policy, not measured juniper behavior.
- **Recovery:** seven seeds remain alive; seed 7 loses all five axes at day 36, twenty model days after full light returns. The support is short by only 0.0000545273 mg C on that day, completing twelve consecutive deficit days. Its death cascades to descendants holding about 0.1131 mg C in aggregate. The transfer policy can leave support underfunded while leaves have reserves, and the death counter weights a small shortfall like a large one. Conservation tests do not catch this biological assumption. Preserve this exact trajectory as a regression fixture when revising allocation/stress; survival under every deprivation treatment is not the target assertion.
- **Expansion:** code permits at most one immature internode per axis. New leaves inherit extension progress exactly; there is no independent expansion state. Separating initiation and expansion in names has not yet separated their dynamics.
- **Anatomy:** both shoot roles reuse the same scale-leaf geometry. The long-internode role is not yet an anatomically complete whip shoot. Bud azimuth uses its own phase formula, independent of the leaf whorl phase; an axillary-bud claim therefore needs an explicit shared node/leaf coordinate frame.

### Recommended implementation order

1. **Develop one coherent shoot module.** Keep carbon accounting, stable IDs and history. Represent nodes with leaf positions and bud sites, an initiation clock, and independently expanding internode/leaf cohorts. Allow multiple cohorts to expand when the chosen schedule calls for it; budget their combined demand. Distinguish continuation, temporary rest and terminal loss. Do not add a fitted preformation or seasonal rule without evidence.
2. **Test organized branching on a small spray.** Give buds persistent eligibility and inhibition states; evaluate a simple apex/position/resource policy against the fixed-fate baseline. Log the deciding inputs. Derive lateral attachment orientation from the anatomical node frame. Compare compact and extension proportions, spacing and lateral lengths with scaled references before allowing repeated generations. Increasing branch counts is not the acceptance condition.
3. **Repair stress and allocation before making physiological claims.** Use the seed-7 recovery trajectory to compare support maintenance, growing sinks and reserve protection. Track deficit severity and recovery rather than only a binary day count. Test explicit transport/death policies; do not retune the threshold solely to keep this seed alive. Model maintenance of appropriate tissue compartments before claiming whole-wood respiration.
4. **Add environmental processes in controlled comparisons.** Start with a stated uniform water/temperature/light environment, then supply spatial values through the same interface. Separate absorbed light, directional cues and water-limited expansion. Compare architecture alone, resources, orientation and their combination with matched seeds. Keep a scene sun optional and keep defaults reproducible. Girth and later renewal follow the accepted small module; seedling establishment and whole-bush development remain separate validation milestones.

The highest-value missing evidence is a time series of identified, unwired California juniper shoots: scaled close-ups from two directions, node and bud positions, shoot type, dates, extension and lateral outcomes. Use separate observations for seedling establishment. Existing mature photographs constrain appearance and dimensions but cannot reveal which buds waited, which shoots resumed, or why a fork formed. Continue targeted literature work and implement testable mechanisms together; a molecular-scale simulator or another broad reading list is not required before the next useful experiment.


### Shoot-development implementation checkpoint (2026-09-27)

Version 2 of the resource trial implements the first three audit recommendations within the same small fixture. Initiation now has its own clock, while stems and leaves have independent expansion rates and share a finite construction budget. Bud sites share the leaf-whorl coordinate frame, persist through waiting/inhibition, and record the inputs to each release decision. A finite growth unit can finish initiating organs before those organs finish expanding.

The seed-7 failure motivated a policy change beyond its individual trajectory: connected living axes fund maintenance before construction; woody maintenance uses a living-tissue fraction; stress tracks deficit severity and recovery. Dead support no longer automatically kills funded descendants. These are explicit competing modeling assumptions. In particular, daily redistribution ignores transport rates, and retaining living descendants without hydraulics is not a biological survival claim.

Across seeds 1–8 at day 96, full exposure and the low-light-then-recovery treatment each produce nine live, completed axes. Upper-side shade produces nine live axes, six completed; sustained darkness kills the three starting axes. All full-light seeds converging on nine axes exposes the fixture's remaining prescribed topology. It is not evidence of natural architectural diversity. The seed-7 recovery regression now passes without changing the twelve-unit death threshold; ledger and tissue-construction balances also remain closed.

The viewer now exposes overlapping node cohorts and bud decisions so visual judgment can be tied to the mechanism. It still lacks measured California juniper timing, shoot-type transitions, proper whip foliage, hydraulics and renewal. Version-1 exports are rejected because these dynamics changed. The next useful comparison is a scaled ordinary/extension shoot reference and its lateral development, before repeating this module across a bush. Keep the version-1 audit above as provenance, not as a description of current behavior.

## Helios leaf-growth and cross-species feasibility audit (2026-09-27)

**Assessment:** Helios has the abstractions needed to attempt California juniper shoot and foliage development. It does not supply a ready-made, validated juniper model. Its strongest contribution to this project is a reusable development engine with explicit species definitions. Our next milestone should test that separation across contrasting plants, rather than make the current juniper fixture more elaborate.

This is a source-level assessment, not a successful Helios juniper simulation. Re-fetched `PlantArchitecture.cpp`, `PlantArchitecture.h`, and `PlantLibrary.cpp` at `da5103dfca17977ddd887abf8bd63ae5d58b4a8a`, still upstream HEAD when checked. Read them alongside the live architecture/carbohydrate documentation and Bailey's December 2025 technical report. No Helios binary was built or executed for this audit.

### What would represent the reference foliage?

The [Prigge–Gibson description](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf) describes leaves in whorls of three and six longitudinal ranks. Ordinary shoots have short internodes and overlapping scales; whip shoots can have longer internodes and awl-shaped leaves. The close-up therefore calls for leaves attached along developing shoots, not foliage clusters pasted onto branch endpoints. These descriptive traits constrain geometry; they do not determine growth rates or bud outcomes.

| Requirement | Candidate Helios representation | Remaining work |
| --- | --- | --- |
| Overlapping scales pressed against the stem | Custom 3D leaf prototype with a defined base, orientation and size | Model attachment, thickness and overlap; a broad-leaf texture is insufficient. |
| Three separate leaves per node | Three attachment slots, one leaf per slot; test a 60° phase between successive whorls | Verify the actual generated positions and frames. Three leaflets on one petiole would represent different anatomy. |
| Leaves without visible stalks | Preserve attachment slots while suppressing petiole geometry | Check numerical attachment offsets at millimetre scale. |
| New leaves expanding while stems elongate | Separate organ initiation, leaf expansion and internode expansion | Supply measured or explicitly hypothetical timing and mature dimensions. |
| Ordinary versus whip foliage | Separate shoot definitions, prototypes and transition policies | Establish when each develops; neither role nor transition is inferred from a photograph. |
| Persistent foliage and repeated growth | Leaf cohorts/lifespan, bud states and shoot succession | Calibrate retention and continuation; finite node caps alone do not explain cessation. |

The [architecture API](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html) permits procedural or imported organ geometry and custom prototype callbacks. This makes a scale leaf representable. Expansion normally enlarges that supplied prototype; it does not derive a scale leaf's anatomy from cellular development. Shape changes beyond the supported deformations need additional rules.

Two implementation details need a small executable test before adopting the settings above:

- [Sessile attachments](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L2139): zero petiole length/radius suppresses its mesh while retaining an internal orientation centerline. Setting the *number* of petioles to zero instead removes the leaves. Test resulting leaf bases, not just visible stalk absence.
- [Whorl orientation](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L2598): the petiole loop mutates its shared rotation axis when applying node phyllotaxis, then applies the slot rotation. This raises a source-level concern about phase accumulation across multiple slots. It is not a confirmed runtime defect. Explicitly measure three distinct 120°-spaced attachments and alternating node phase before claiming native whorl support works for this configuration.

### What actually generalizes in Helios?

The [technical report](https://arxiv.org/html/2512.17966v1) separates a shared hierarchy of plants, shoots and repeated node/internode/leaf/bud units from species parameters and custom behavior. Its stated broad species scope is angiosperms; juniper is a gymnosperm. The audited library contains neither juniper nor lemon. Extensibility is evidence of feasibility, not validation for either species.

The [bean implementation](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantLibrary.cpp#L2193) is a useful concrete contrast: its early shoot definition has two simple leaves per node, while the later definition has a compound leaf with three leaflets. It defines separate geometry, node limits, branching parameters and child-type transitions within the same engine. This is more meaningful evidence of generality than changing the silhouette or random seed of one branching rule.

Species definitions can include lifecycle callbacks; they need not be numeric presets alone. However, a callback that constructs a whole target tree would evade the test. Shared code should execute organ creation, attachment, expansion, aging and bud/shoot events. Species code should choose anatomically meaningful parameters and developmental decisions. Audit manually installed starting scaffolds separately from growth that emerged during simulation.

Helios also retains assumptions and limits. Shoot node caps and seasonal caps are explicit; continuation still depends on the chosen species program. The optional [carbohydrate model](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html) uses almond-based defaults and explicitly documents that direct carbon modulation of elongation is not implemented. Its physiological sophistication is not evidence that every species or environmental response is calibrated. Our reserve-limited expansion remains our own hypothesis, not a reproduced Helios result.

### Consequence for our implementation

The current resource trial is a useful mechanism fixture: overlapping expansion, persistent buds, replay and a closed carbon ledger. Its two supplied extension axes, restricted bud sites, nonbranching compact axes and fixed growth-unit sizes still prescribe its developmental possibilities. The [long-horizon measurements](juniper-development-evidence.md) show that full-light geometry has already stopped changing by day 96 and remains unchanged at 150 and 300. Randomness within that fixture cannot establish generality. Increasing node caps or adding recursion would not resolve the missing developmental evidence.

Keep this fixture as a regression case. The next implementation should exercise one shared TypeScript development engine through species definitions, with rendering and environment providers separate. Do not introduce another disconnected juniper-only engine. Uniform light/water/temperature inputs and scene-derived inputs should enter through the same contract; spatial light interception and directional growth cues are distinct processes.

### Recommended next experiment and acceptance

1. **Run a minimal Helios juniper-organ experiment.** Build a few nodes with three custom sessile scales, followed by ordinary and whip shoot definitions. Export measured leaf bases, orientations, dimensions, leaf area and growth states over time. Resolve the attachment/phase questions above and inspect all views before extending to a bush. This tests representation, not natural juniper growth rates.
2. **Exercise the same contracts in TypeScript across contrasting species.** Use California juniper for whorled scales and shoot differentiation, bean for simple-to-compound foliage and developmental transition, and a library-backed woody species such as olive for persistent branching. Lemon can follow with its own evidence; it should not be an olive model with different leaves. Require these examples to run without species-name branches in the shared growth loop.
3. **Evaluate development and appearance separately.** Check organ counts/arrangement, attachment integrity during elongation, independent expansion, bud transitions, reproducible seeded variation, and growth/rest/death reasons. Compare a fixed seed ensemble at early stages and days 150/300, with front, quarter-turn and side views. Long-horizon success means explained, plausible development or rest—not compulsory growth every day. Treat calendar-day predictions as uncalibrated until supported by observations.
4. **Validate the species models against observations.** Mature photographs constrain form; time series constrain timing and transitions. Keep parameter provenance and uncertainty visible. Passing shared-engine contracts supports a generative plant-development claim; matching measured trajectories is a further requirement for predictive biological claims.

The defensible target is a TypeScript generative plant-development engine inspired by FSPM and Helios, with explicit, testable species models. Generality means shared mechanisms can express materially different plants. It does not require pretending one parameter-free rule explains every tree, nor does a generic API alone demonstrate it.

### Native organ experiment: feasibility tested (2026-09-27)

Built the pinned Helios C++ engine on the CPU and ran two custom juniper organ fixtures plus its built-in bean model. The [reproducible harness](../../../scripts/helios-proof/README.md) records parameters, source pin, patch and verification commands. The [native comparison page](http://localhost:3000/experiments/tree-playground/branch-study/resources/helios) displays exported geometry through model day 32 for juniper and day 16 for bean. This advances the first experiment above; it does not replace the TypeScript development engine or validate a whole bush.

The suspected whorl issue is now reproduced at runtime: after the first node, a three-slot, 60°-phase configuration produces repeated directions, for example 330°, 150°, 330°. A per-slot rotation reference restores three distinct 120° spacings while preserving 60° phase between successive nodes. A second failure surfaced during growth: suppressed zero-size petiole meshes can reappear when leaves expand. Persisting the suppression decision prevents this. These are local experimental corrections, not submitted or generally qualified upstream changes.

The corrected native experiment passes twelve contract checks; the unmodified build reproduces four expected failures. Bean geometry and development exports remain identical across the patch, and repeating the patched run with seed 1 produces identical output bytes. The independent stem/leaf expansion and simple/compound foliage contracts pass in the unmodified engine too. This is concrete evidence that a shared native development system can express distinct organ arrangements; it is not yet evidence that our TypeScript engine generalizes.

Two details matter for future adapters. First, even a zero-length petiole retains a 0.1 mm internal orientation segment; absence of a rendered stalk is not exact surface attachment. Second, Helios's later per-internode vertex arrays omit shared junctions. Restore the previous endpoint before independently drawing or measuring each internode, or total stem length is silently undercounted. Both behaviors are covered or measured in the harness.

The juniper fixtures deliberately have twelve nodes and no lateral buds. They distinguish scale and awl meshes and test organ development, but neither the developmental timing nor the prototype anatomy is fitted to observations. The next engine work remains the shared TypeScript organ/bud/shoot contracts and contrasting species definitions, followed by an evidence-based branching and renewal test. Do not extend this twelve-node native fixture recursively and call it a calibrated juniper bush.


### Shared TypeScript development checkpoint (2026-09-27)

The [shared study](http://localhost:3000/experiments/tree-playground/growth/shared) now exercises juniper and bean through one species-independent development loop. The [core guide](../../../src/lib/plant-growth/README.md#shared-development-core-version-3) records the API, units, decision rules and limits. The old version-2 engine moved to `development-legacy.ts` with compatibility exports; prior branch/resource/native studies remain comparisons.

The native experiment informed three concrete contracts: independent stem/leaf expansion while new nodes appear, separately computed leaf-slot orientations, and persistent attachment during supporting-stem elongation. Juniper has three 120°-separated sessile leaves per node with successive 60° phase. Bean transitions from two simple leaves to trifoliate foliage. Leaf geometry comes from procedural prototypes; the shared core does not derive leaf anatomy. The TypeScript implementation is independently written and is not numerically equivalent to Helios.

Persistent buds now record age, threshold, state and decision inputs. Ordinary juniper shoots can form children and successive units. Growth/rest is not forced through synchronized global renewal windows. Delays, relative activity, viability, apical inhibition and per-unit branch allowances are still supplied hypotheses. They explain the generated outcome mechanically but do not establish that real California juniper uses those particular rules. In particular, a branching candidate at each leaf axil is an experimental assumption, not an anatomical claim from the supplied photograph.

Unfiltered full-input seeds 1–8 reach day 300 without hitting limits: juniper has 64–124 axes and 464–941 nodes; bean has 5–16 axes and 35–102 nodes. The juniper seed-1 trajectory has 2/18/91 axes at days 30/150/300. Continued branching fixes the old fixture's early structural plateau; it does not demonstrate correct branch density or growth rate. Bean foliage ages out under a prescribed lifespan; that is not a complete annual lifecycle simulation.

Replay tests cover batching, trusted JSON continuation, connected child and leaf attachments during elongation, whorl spacing, independent expansion, bud expiry and environmental recovery. Presentation must round SVG numeric attributes: native Node and browser trigonometry produced last-bit differences that caused hydration warnings despite equivalent geometry. Do not alter simulation coordinates merely to silence a rendering mismatch.

This checkpoint demonstrates shared developmental machinery across two contrasting definitions. The next biological work is to constrain branching locations, renewal timing, shoot dimensions and leaf retention with observations, then test spatial competition. Keep environment capacity distinct from carbon accounting and from a directional light field. Adding recursive branches or a second species alone cannot validate a generative growth algorithm's biological fidelity.

### Comparison with Helios: structural progress and remaining shortcuts (2026-09-29)

Rechecked the shared core against the pinned native source (`da5103dfca17977ddd887abf8bd63ae5d58b4a8a`) and current [architecture documentation](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html). Our shared shoot/node/bud representation and independent organ expansion follow the same architectural approach. This is conceptual coverage, not numerical parity: the native fixtures verify organ contracts, while our bean and juniper definitions use separately authored parameters and policies.

A non-obvious limitation in our defaults creates an implicit branch-depth ceiling. Each juniper child inherits 0.65 times its parent's activity. Bud readiness cannot exceed that activity under valid environment inputs, while all release thresholds are at least 0.2. At depth four, maximum readiness is `0.65^4 = 0.17850625`; these axes can extend and renew but cannot produce depth-five children. A seed-1/day-300 probe found 25 depth-four axes and no deeper axes, consistent with the mathematical constraint. This is an algorithmic restriction, not evidence about juniper. The per-unit allowance of one or two laterals is another prescribed architectural constraint.

The pinned Helios source already contains coarse leaf-shadow grids, seasonal branch shedding and sibling growth-priority updates (`PlantArchitecture.cpp`, around lines 6875–7115). These were not exercised by our native organ fixtures. Their documented scope is particular perennial dormancy cycles, with shoot-type restrictions and different behavior when carbohydrate modeling is enabled. They offer mechanisms to study, not a California juniper policy to copy unchanged. Our shared core has no geometry-to-growth feedback, dynamic branch promotion, shoot mortality or secondary thickening; it samples one environment value at the apex for all expanding organs on that axis.

Helios's optional [carbohydrate model](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html) adds shoot carbon pools, production, costs and transport. It is disabled by default, uses almond-derived defaults, and explicitly documents that direct carbon modulation of elongation is not implemented. Neither its framework nor our generic API validates a juniper model automatically.

Recommended next comparison: retain this checkpoint as the baseline, measure local exposure from generated foliage, and evaluate dynamic shoot priority and supported-area thickening before expanding species breadth. Use fixed seeds in uniform light, one-sided obstruction and crowding; measure exposure, branch recruitment/survival, organ growth and girth alongside images. First add matched native/TypeScript organ fixtures with identical inputs to distinguish contract agreement from numerical agreement. Environmental response and species calibration remain separate questions; full physics and bonsai mechanics need not precede these controlled tests.

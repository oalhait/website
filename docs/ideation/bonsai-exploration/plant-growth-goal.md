# Natural tree growth package

Status: active. This records the goal and evidence required, not a completion claim.

Latest checkpoint: larger live viewer and natural juvenile reference review, October 2, 2026. See the final checkpoint below and physical branch measurements in [validation notes](plant-growth-validation.md).

Omar's objective is a reusable tree-growth package instantiated in the existing app, with trees that develop as credible natural organisms. The first whole-plant target is a **young, unwired California juniper bush with believable development over time** (confirmed October 2, 2026). Multiple species and the package remain part of the objective. Bonsai references can inform anatomy and later intervention work; trained silhouettes cannot validate unwired growth.

## Required outcome and evidence

| Requirement | Evidence needed |
| --- | --- |
| Standalone package | Compiled JavaScript and TypeScript declarations, no app dependency, installed tarball exercised from an independent consumer; versioned state and reproducible continuation |
| Actual development | Plants start from an explicit juvenile state and produce connected organs and branches over time; no prebuilt mature silhouette or renderer-created branches |
| Credible juvenile juniper | Identified natural references, source-backed structural constraints, multiple seeds and ages inspected in 3D; provenance and unknown parameters disclosed |
| Reusable mechanisms | Contrasting woody species expressed through species programs and the same core; leaf-shape swaps alone are insufficient evidence |
| Environmental feedback | Standalone prescribed exposure and scene-derived exposure share an interface; canopy/obstruction affect subsequent development, with controlled experiments that can disprove expected behavior |
| Woody structure | Branch hierarchy, persistent axes, renewal and supporting wood remain coherent through growth; arbitrary depth ceilings are not mistaken for biological constraints |
| App instantiates package | The running app imports the public package, exposes growth/conditions and inspection, and exports resumable state; desktop/mobile interactions verified |
| Independent validation | Helios organ benchmarks separate numerical differences from contract agreement; biological comparisons are distinct from software invariants |

The package must make assumptions inspectable. A growth simulator can represent developmental mechanisms without simulating every cell or every physiological process, but an unexplained rule producing a pleasant shape is not evidence of realistic growth. Known-age trajectories and calibrated calendar rates must not be invented when available references only establish morphology.

## Baseline before extraction — October 2, 2026

The shared v3 engine began with persistent nodes and buds, independent stem/leaf expansion, species definitions, seeded replay and a [browser study](http://localhost:3000/experiments/tree-playground/growth/shared). Its implementation lived inside the website. This baseline has no canopy feedback or secondary thickening and uses prescribed rest periods and branch allowances. Its juniper activity multiplier of 0.65 and minimum bud threshold of 0.2 prevent depth-four branches from producing depth-five children, even under full input. The [native Helios proof](../../../scripts/helios-proof/README.md) established selected organ contracts; it did not benchmark the TypeScript trajectory or validate natural juniper branching.

## Execution order

1. Extract the existing core into a portable package while preserving the baseline.
2. Review primary biological evidence and compare matched native/TypeScript organ fixtures in parallel.
3. Use those findings to implement and test canopy-dependent growth decisions and supporting wood.
4. Develop whole-plant species programs and instantiate them through the package in the app.
5. Audit the actual outputs against the requirements above, including visual review with Omar. Keep the goal active while biological or integration evidence remains missing.

Workers have exclusive file ownership; the orchestrator accepts only reproduced evidence and owns integration/commits. No pushes, external publication, or production deployment are part of this goal.

## Package checkpoint — October 2, 2026

The unchanged v3 baseline now lives in [`@plant-genesis/core`](../../../packages/plant-growth/README.md), with compiled ESM and declarations. The app study imports its public exports. An isolated packed consumer reproduced both species and JSON continuation, and the app retained its existing development outputs. This extraction establishes portability; it does not improve or validate natural growth. The [biological evidence matrix](plant-growth-validation.md) defines the next experiments and records missing juvenile calibration data.

## Whole-plant study checkpoint — October 2, 2026

The public package now includes daily scene coupling, optional leaf-area-based wood thickening, opt-in shoot-type activity, persistent axis roles, and young juniper/lemon definitions. The [new app study](http://localhost:3000/experiments/tree-playground/growth/juvenile) instantiates these definitions and computes eight seeds in a web worker. It exposes model ages, rotation, skeleton/foliage, axis inspection, prescribed conditions, experimental scene interception, and plant/condition export. The original shared study remains a control.

At full prescribed light, seeds 1–8 of both young profiles reach 300 model days without exhausting the default computational limits. Root verification confirms identical batch/continuation states and preserved earlier node IDs. The juniper ensemble spans 100–167 axes and 1,048–1,758 nodes. These are observed program outputs, not target biological distributions. The juniper profile follows Prigge–Gibson’s three-leaf arrangement and organ-dimension constraints; the conflict with accounts describing two leaves remains unresolved. Neither profile has a dated juvenile calibration series.

At this checkpoint, the strongest unresolved mechanism was environmental coupling: the scene's point exposure was a proxy for growth supply, with no leaf assimilation or resource transport. Self-shading can suppress the juniper excessively. The [validation notes](plant-growth-validation.md) retain this failure and define a source–sink experiment that can test it. Passing package, continuation, or browser checks does not resolve this biological gap. The overall goal remains active.


## Resource-budget checkpoint — October 2, 2026

An opt-in resource path now separates light reaching leaf surfaces from light controlling bud release. It adds per-axis mobile/storage reserves, paired transport, maintenance, and construction charged against measured leaf area and stem volume. Branch births must pay for their initial tissue and reserve transfer. The original prescribed-capacity path remains a control. This borrows the source–sink decomposition from Helios; the relative units and allocation rules are our explicit experiment, not a port or physiological calibration.

The public package and young-plant app expose both uniform and scene-fed resource inputs. Eight-seed computation publishes earlier ages before later ages. The inspector shows pools and daily charges, while JSON includes coefficients and reserves for continuation. Root verification reconciled geometric construction with the ledger over 75 steps for juniper and lemon, reproduced zero-input and zero-environment controls, and verified runtime caps. An isolated tarball consumer resumed both profiles exactly within Node. Actual browser-exported lemon state continued from step 300 to 301 with the same topology as a fresh Node replay; numeric differences were at most 2.85e-14 across browser and Node runtimes.

In the live scene study, juniper seed 1 reached step 300 with 55 axes and 677 nodes using 100 initial mobile units and the displayed coefficients. All eight seeds' step-150 structures were available while later steps computed. These counts are observations, not biological targets. The accounting removes a mechanism-level obstacle to supplying shaded growing points, but it does not establish credible whole-bush architecture.

At this checkpoint, resource mode kept initial stem radii: adding the existing unbudgeted thickening operation would create wood without paying for it. The funded-secondary-growth checkpoint below addresses that accounting gap. The main validation gaps remain juvenile foliage phase/cohorts, persistent shoot hierarchy and crown formation across natural references, species-specific parameter evidence, roots and seasonal conditions. Photos establish visible morphology; no undisturbed, dated California juniper growth series has been found in the bounded research so far. The goal remains active.


## Funded secondary growth checkpoint — October 2, 2026

Supporting wood can now share the resource budget with leaf expansion and primary elongation. The optional rule uses day-start supported leaf area to set a radius target, caps daily radial growth, and charges the complete change in cylinder volume, including simultaneous elongation and thickening. Existing partial internodes can thicken; newborn nodes participate the next day. These are explicit modeling assumptions. Helios supplies the supported-foliage and volume-accounting concepts, but its complete carbohydrate model and biological parameter values have not been ported.

Root verification independently reconciled actual geometry and construction over 75 steps for both species, checked a partially elongated cylinder against an analytical funded solution, and matched the previous engine exactly with wood disabled through step 300 for seeds 1 and 5 of both profiles. All 337 repository tests, TypeScript and changed-source lint passed. The actual app's funded lemon export resumed from step 300 to 301 in an isolated installed tarball; topology and nonnumeric state matched a fresh replay, with numeric differences at most 2.85e-14 across runtimes.

Desktop and mobile controls expose the option, the secondary volume charge, and resumable growth options. The live juniper scene at step 150 had all eight seeds available; seed 1 had 15 axes, 102 nodes and a 0.50 mm base radius. At step 300 it had 56 axes, 630 nodes and a 1.13 mm base radius. The live uniform lemon seed 1 reached step 300 with 16 axes, 138 nodes and a 2.72 mm base radius. These are outputs under the displayed experimental settings, not biological targets or calibrated ages.

The visual review still shows a strongly prescribed central leader and lateral hierarchy. Funded thickening increases stem radii but does not establish a natural young bush or validate mechanical strength. The next structural investigation isolates per-unit branch quotas from fixed shoot-type transitions and bud release timing; removing quotas is an experiment, not a presumed biological correction. Juvenile leaf-cohort preservation remains a separate requirement because changing leaf dimensions also changes resource income. The overall goal remains active.

## Branch-quota checkpoint — October 2, 2026

The package now exposes an opt-in quota bypass that preserves every other release and funding check. A [paired study](http://localhost:3000/experiments/tree-playground/growth/branching) compares all eight seeds for both young species at a shared scale. The inspector also exposes the option and includes it in resumable exports. Existing callers retain quota enforcement.

The passive audit found repeated exclusions of individually affordable buds. In the subsequent 32-run comparison, every control reached step 300; every bypass reached the unchanged 300-axis cap first (juniper steps 86–99, lemon 180–191). No latest-day maintenance deficit appeared at the saved snapshots; cumulative deficits were not recorded. These censored results show that funding alone does not select branch population under the current abundant-source conditions. They do not validate either architecture. The [validation notes](plant-growth-validation.md) preserve conditions, per-seed outcomes and the distinction between a computational cap and biological evidence.

All 350 repository tests, TypeScript and changed-source lint passed. Desktop and mobile interactions were exercised, including species, age, camera, foliage and capacity labels. A real browser export with bypass and funded wood resumed from step 75 to 76 in an isolated installed package: topology and nonnumeric state matched fresh replay; maximum numeric difference across runtimes was 2.28e-13. Independent geometry and ledger checks also passed.

The next structural experiment separates modeled axillary sites from leaf count and one-time bud eligibility from later outgrowth. It should begin with finite synthetic fixtures, preserving the present species defaults. California-juniper bud occupancy, delayed differentiation and framework reiteration still lack calibration; a denser rendering cannot supply it. The goal remains active.

## Bud-formation checkpoint — October 2, 2026

Species programs can now select modeled leaf axils and assign a one-time bud-eligibility probability independently of later release. Both development paths preserve these decisions and retain maturity and expiry checks; resource mode additionally retains maintenance and funding checks. Existing species defaults remain unchanged. The app inspector exposes probability as an experimental control, reports formation/release/expiry separately, and exports the definition and persistent decisions. Results are tied to the selected species and settings so an earlier run cannot appear under newly selected conditions.

The 48-run sensitivity study confirmed that reducing eligibility changes branch density and delays saturation; it did not solve the fixed architectural hierarchy. All 24 juniper runs reached the unchanged axis cap, while nine lemon runs completed step 300. The [validation notes](plant-growth-validation.md) record each terminal step and the censoring. No probability was selected as a natural rate.

All 362 repository tests, TypeScript and changed-source lint passed. An independent old/new comparison preserved default funded-wood output exactly through step 300 for both species, seeds 1 and 5. The actual app's probability-0.5 juniper export resumed from step 75 to 76 in an isolated installed package with exact topology and nonnumeric state; maximum numeric difference versus fresh replay was 1.14e-13 across runtimes. Desktop and 390-pixel mobile controls, species switching, zero-eligibility behavior and export state were verified.

This checkpoint establishes distinct bud sites, birth eligibility and funded outgrowth as package capabilities. Natural whole-plant validation remains incomplete. Further work must address the prescribed structural/foliage hierarchy and juvenile leaf cohorts, then judge trajectories against identified natural references; additional probability tuning alone cannot establish the requested young juniper bush.


## Extension-generation checkpoint — October 2, 2026

The app now supplies an alternative juniper definition to the existing package: a second generation uses the extension shoot program before producing ordinary daughters. This changes no engine API or public species default. The paired page offers both the quota experiment and this whole-program contrast, with all eight seeds, a shared scale, actual cap steps, and physical dimensions by branch order. Ordinary axes remain woody in both variants; the experiment delays their program's onset rather than introducing previously absent wood.

At the matched step 150, candidate seed 1 has 44 axes / 277 nodes versus 25 / 174 in control, with mean order-two length 16.47 versus 5.22 mm. The quarter-turn view shows more secondary ramification, but both retain a dominant continuing leader. All eight candidates reach the unchanged 300-axis cap at steps 255–299, whereas controls reach step 300. The candidate is therefore an architectural contrast, not an accepted natural-bush model. It also changes leaf area, timing, activity and lateral allowances, so the outcome cannot be attributed to topology alone.

Finite tests verify quota-derived bounds of 9 and 27 axes, funded realization, zero-funding limits and a role-label negative control. All 369 repository tests, TypeScript and changed-source lint passed. Independent centerline measurements matched reported lengths within 1.23e-11 mm across the 16-run ensemble. A serialized app-harness candidate resumed from step 75 to 150 exactly in the independently installed package on Node 26.8.2. Node 20.4.0 preserved topology and nonnumeric state with one numeric difference of 5.56e-17; this was a harness fixture, not a browser export. Desktop and mobile comparisons, branch-order tables and cap labels were verified without horizontal overflow at 390 pixels.

A bounded environmental audit now compares the original programs under actual scene interception with full-exposure controls. For seeds 1 and 5, scene inputs delayed bypassed juniper saturation from steps 86/95 to 170/176; both bypassed lemons reached step 300 below capacity instead of stopping at 188/189. One enforced juniper run was runtime-censored at step 299. The validation notes retain all eight outcomes and the missing cumulative-deficit measurement. Scene input changes both leaf income and bud exposure, so the next experiment should separate those channels before tuning architecture again. The whole-plant goal remains active; neither a deeper program nor these environmental responses supplies the missing natural-growth evidence.


## Independent light channels — October 2, 2026

The completed 16-run factorial shows that both leaf income and local bud signaling materially affect the present programs. With quota bypass, juniper seed 1 at the matched step 75 has 192 axes under full input, 105 with scene-derived leaf income alone, 67 with scene-derived bud signals alone, and 41 with both. Seed 5 and both lemon specimens show the same direction; the validation notes retain matched ages and the four capacity-censored juniper runs. These are responses of our equations, not a validated species growth law.

The research supports retaining separate resource and signaling channels but does not calibrate the juniper gate. New daily accumulation also corrected earlier snapshot-only claims about maintenance deficits. A diagnostic fix now stores the actual bud light instead of 1 in newly recorded decisions; growth equations and existing exports are unchanged. All 370 tests, TypeScript and changed-source lint passed for that fix.

The next whole-plant work must address developmental identity and architecture, not tune another light threshold to improve appearance. The current program still assigns a permanent leader and confuses seedling foliage with adult whip morphology. Persistent foliage cohorts remain relevant to structure because their areas supply growth. Any proposed correction must preserve old organs and expose its developmental assumptions, then be compared across seeds and identified natural references. The overall goal remains active.

## Persistent foliage checkpoint — October 2, 2026

Leaf identity can now develop independently of structural shoot identity. Optional phase catalogs and explicit apex/bud commands capture each node's birth phenotype; existing leaves retain their form while continuing expansion and retention. Buds inherit the phase present when they form. This is an exposed hypothesis, with no automatic species maturation rule. Shared leaf geometry keeps rendering, light, maintenance and construction consistent.

The young-plant page compares the original control, held seedling awls and a local change to the initial apex after step 75. The inspector shows each cohort's birth step and form. Reported seedling leaf length informs one dimension; width, timing and inheritance remain assumptions. Existing species defaults are unchanged. Independent old/new comparisons reproduced architecture, geometry and funded growth exactly through step 300 for juniper, lemon and bean, seeds 1 and 5. The actual browser export resumed in an isolated installed package with exact topology and nonnumeric state and numeric differences no larger than 1.14e-13 across runtimes.

All 384 repository tests, TypeScript and changed-source lint passed on the final stable candidate. Desktop and mobile checks covered the three foliage modes, cohort inspection, species switching and export.

This makes developmental hypotheses testable without replacing old organs. It does not solve the dominant leader or validate a natural young California-juniper bush. The next structural work should use identified natural juvenile references to constrain axis succession and branching, then evaluate complete trajectories across seeds. Bonsai photographs can inform eventual trained forms but cannot validate unwired growth. The overall goal remains active.


## Attainable-size checkpoint — October 2, 2026

The current original juniper programs reach the 3,000-node safety ceiling at only about 12 cm stem height: steps 392 and 356 for seeds 1 and 5 under uniform funded growth. The equivalent lemon runs stop near 90 cm at steps 749 and 702. The validation notes retain conditions and exact results. These are computational stops, not maturation. This corrects the emphasis of the preceding checkpoint: the permanently privileged leader remains an assumption, but its presence on such a small plant is not refuted by an adult bush photograph.

The app now exposes actual stem height and horizontal spans independently of camera fit, with tests for geometry-based measurement and translation invariance. Growth equations, species defaults and package state are unchanged. All 386 repository tests, the final measurement fixtures, TypeScript and changed-source lint passed. Desktop and 390-pixel mobile inspection confirmed stable dimensions under rotation and no horizontal overflow.

Next, profile the cost of retaining literal nodes and buds, then establish a larger explicitly bounded simulation envelope without changing organ scale or inventing missing biological transitions. The goal remains active: larger uncensored plants and evidence-matched structural trajectories are still required before whole-bush realism can be judged.


## Literal-node scaling checkpoint — October 2, 2026

The funded core now indexes bud signals once per step and reuses day-local geometry. Two preserved juniper workloads ran about 2.1–2.25 times faster with exactly equal state and diagnostics. Six original species/seed comparisons retained their complete default trajectories through step 300. This removes measured numerical overhead without changing growth or dropping organs.

Callers can now select larger finite node, axis and lifetime budgets; defaults and per-call step bounds remain unchanged. Under a 12,000-node budget, original juniper seeds 1 and 5 reached about 18 cm stem height before stopping at steps 554 and 517. These are larger censored simulations, not mature bushes or a biological validation. The validation notes retain full conditions and accounting checks.

All 396 tests, TypeScript and changed-source lint passed, along with installed-package budget and export-continuation checks. The running app retained its default trajectory. Larger headless states still need a practical app viewer: the current SVG creates an element for every leaf face. Next, separate rendering cost from simulation detail and expose the larger envelope for inspection across sizes, views and seeds. Natural-development evidence and overall goal completion remain pending.


## Larger-viewer checkpoint — October 2, 2026

The app can now inspect an explicitly larger selected-seed simulation through requested step 600 while retaining the original eight-seed comparison. Large trees use canvas with every stem and leaf face preserved; camera controls, skeletons, axis selection and exports still refer to the same package object. The timeline avoids constructing unused foliage meshes.

The browser's first 12,000-node juniper reproduced the headless stop at step 554. Its full downloaded plant/resource state retained exact topology and nonnumeric data, with only numerical differences below 7.3e-12. All 404 tests, TypeScript and changed-source lint passed; desktop/mobile interactions and the contrasting lemon view were checked. These checks validate the viewer and transport of simulation state, not natural development.

The next biological comparison must match physical size and developmental stage. The larger plants still measure about 18 cm, and both investigated juniper seeds remain censored by the node budget. Persistent leader identity, shoot-role renewal and dense low-branch production remain hypotheses to examine against natural juveniles. Increasing the budget or judging silhouette alone cannot choose the missing rules. The overall goal remains active.


## Natural-reference checkpoint — October 2, 2026

Three newly inspected field observations provide useful California-juniper morphology: pointed and compact scale-like foliage coexist, and young-looking plants can have either a conspicuous ascending axis or a broader crown of ascending tips. The [validation notes](plant-growth-validation.md#natural-juvenile-photo-review--october-2-2026) retain observer, date, photo IDs, visible features and limitations. None supplies a measured 10–30 cm whole-plant stage or repeated history.

This evidence supports keeping foliage identity independent of architectural labels. It does not choose between seedling maturation and whip/ordinary dimorphism, calibrate a transition, or establish when a primary leader should cease. Existing phase experiments already represent the alternatives; another arbitrary growth-rule change would not resolve this evidence gap. No engine or profile changed in this checkpoint.

The physical target is being clarified with Omar: a 10–30 cm juvenile, a 50–100 cm established young bush, or both with a believable transition. That preference determines the next comparison scale; it does not change the reusable package, multiple-species or natural-development objective. The overall goal remains active.

A separate runtime gap is now explicit: the original juniper profile retains leaves for 650 model steps, while both 12,000-node trials stop earlier. Those trials therefore do not exercise the first prescribed foliage turnover. A bounded, unchanged-program seed-1 pilot through requested step 750 will test that horizon with a larger declared computational budget and report any censoring. This does not assign the retention parameter a biological calendar or infer branch mortality from leaf loss.

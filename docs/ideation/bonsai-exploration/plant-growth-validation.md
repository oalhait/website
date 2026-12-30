# Plant growth validation: young California juniper

Research and acceptance design, retrieved 2026-10-02. The first biological target is a young, unwired, unpruned California juniper (*Juniperus californica*) growing from a minimal juvenile state. This document separates botanical evidence from engineering hypotheses. It does not provide a calibrated age clock, a complete juvenile dataset, or permission to treat Helios parameters as juniper parameters.

## What can be claimed now

The strongest species-specific evidence is qualitative architecture and organ morphology. The USDA Forest Service describes California juniper as crooked, forked, multistemmed, with stiff irregular stems, and reports shade dependence below 30 cm, mature shade intolerance, water-limited growth, and slow dominant-tree height and diameter increments. Those observations constrain the direction of a juvenile model but do not tell us first-fork height, basal-axis genesis, bud fate, or the duration of a growth unit [C1]. A one-page flora account gives measured organ-scale bounds and distinguishes ordinary from rapidly extending whip shoots [C2]. A taxonomic/photo account supplies identified natural reference views and quotes a multistemmed shrub/tree with spreading-to-ascending branches, but it does not provide age series [C3].

The extracted shared development package is a useful engineering baseline. It keeps axis, node, bud, attachment, environment, and event identities, but its parameters remain hypotheses. `packages/plant-growth/src/species.ts` defines `juniperDefinition` with `ordinary` and `extension` shoot roles; `createPlantModel`, `addAxis`, and `addNode` in `packages/plant-growth/src/development.ts` create axes, nodes, and per-node bud slots; `developAxis` and `developBuds` apply one capacity proxy, one positional inhibition proxy, a per-unit lateral quota, and child activity inheritance. In `developBuds`, a child receives `a.activity * s.buds.activity`; the ordinary juniper profile sets `s.buds.activity` to `0.65` and its minimum threshold to `0.2`. A depth-four axis therefore has maximum inherited readiness `0.65^4 = 0.17850625`, below the minimum threshold, so it cannot create depth-five children under full capacity. This is a computational limit, not an observed natural depth limit.

The contrasting woody profile should be Lisbon lemon (*Citrus limon*), with the profile explicitly named as a cultivar/accession and propagation context. UCR describes Lisbon as vigorous, large, thorny, upright but spreading, densely foliated, productive, and producing several crops per year; it also records clone-to-clone variation in vigor, thorn abundance, compactness of branching, and foliage density [C4]. UC Agriculture and Natural Resources describes several citrus growth flushes, with the largest in spring, and says Lisbon needs pruning to remain manageable in its regional guidance [C5]. These are useful contrast signals, not evidence that a seed-grown lemon and a California juniper share a calendar or bud program.

## Evidence matrix

| Developmental mechanism | Observed support | Species specificity | Measurable prediction for the package | Unknowns and counterevidence |
| --- | --- | --- | --- | --- |
| Seedling establishment is a distinct state | California juniper seedlings under 30 cm are described as shade dependent, while mature plants are not shade tolerant; water is reported as the growth-limiting factor [C1, Botanical Description and Successional Status]. | California juniper, but the review is a 1992 synthesis and some citations are broader pinyon-juniper literature. | A juvenile scenario with moderate shelter can maintain a seedling that fails or grows slowly in exposed/dry conditions. The model must label this as establishment response, not an adult light optimum. | No repeated *J. californica* seedling cohort or measured shade-response curve was found. Height and diameter rates in [C1, Seasonal Development] are for dominant trees, not juveniles. |
| Crooked, forked, multistemmed habit | The Forest Service species review states crooked, forked, multistemmed growth and stiff irregular stems [C1, Botanical Description]. The Gymnosperm Database quotes shrubs or trees as multistemmed, seldom single-stemmed, with spreading-to-ascending branches [C3, Description]. | California juniper. The wording is descriptive, not a frequency distribution or genesis experiment. | Across an unfiltered seed ensemble, the package should permit more than one structural axis and should not force a single permanent leader or mirrored tiers. Report basal-axis count, first fork, leader persistence, and angle distributions. | Adult habit does not identify whether stems arose at the root collar, from early axillary buds, after damage, or through later leader replacement. FEIS says the species is nonsprouting after fire [C1, Fire Adaptations], so a generic post-fire resprout rule would be contradicted. |
| Separate ordinary and whip shoot identities | The flora account describes densely branched ordinary shoots with internodes shorter than their scale leaves, and rapidly growing whip shoots with longer internodes that may leave stem exposed; new shoot units are under 25 mm [C2, page 1, lines 1-8]. | Directly California juniper, but from a local flora account rather than a juvenile time series. | The profile should distinguish compact foliage-bearing units from extension/whip units. For ordinary units, `internode < leaf length` should be testable; for whip units, `internode > leaf length` should be possible. Child-role transitions must be recorded. | The source does not give the frequency, duration, age transition, or bud-break probability of either role. A single fixed segment length cannot stand for both. |
| Growth units and meristem identity | The architectural review separates organ initiation, elongation, growth units, axis differentiation, immediate versus delayed branching, and reiteration; chronological age does not determine meristem developmental character [C6, sections “Growth and branching”, “Architectural unit”, and “Morphogenetic gradients”]. | General plant architecture; not a California-juniper parameter set. | State must retain shoot role, growth-unit identity, origin, continuation versus lateral relation, and initiation versus expansion events. Same-age axes may legitimately have different developmental roles. | No target-specific axis-category classification or transition matrix was found. Do not name a California-juniper architectural model from this review alone. |
| Apical control and lateral-bud fate | Pałubicki et al. formulate bud/branch competition for light or space with internal signaling as an image-synthesis hypothesis [C7, abstract and sections 4.1–4.5]. Helios implements bud-break probabilities and shoot-type-specific transitions [C8, Plant Architecture documentation, phytomer and shoot-parameter sections]. | Mechanistic pattern is generic; the values in both models are not California juniper evidence. | Candidate buds need stable identity, position, age, state, and a terminal-versus-lateral decision. A bud may be waiting, released, inhibited, or dead; repeated random retries must be an explicit hypothesis. | No longitudinal California-juniper bud-fate data were found. The current `developBuds` decision path, including `readiness`, `inhibition`, and `n.quota`, is an engineering proxy, not observed apical control. |
| Phyllotaxis and attachment opportunities | The flora account reports three leaves per node and six vertical leaf rows [C2, page 1, lines 1-4, 9-15]. FEIS summarizes leaves in whorls of two [C1, Botanical Description], creating a source conflict that must remain visible. Helios treats a phytomer as internode plus attached organs and exposes phyllotactic angle and maximum vegetative buds as explicit parameters [C8, Plant Architecture documentation, lines 558-625]. | Organ arrangement is species-specific; the conflicting California-juniper counts may reflect source, taxonomic, or descriptive differences. | Keep leaf arrangement and bud arrangement separate in the profile. Add a source/provenance field and a diagnostic render for node attachments. Never infer “three leaves” as “three branches.” | No source found here resolves the two-versus-three conflict for the target population. Do not silently choose a branch quota from leaf count. |
| Local light, crowding, and self-pruning | Pałubicki et al. propose competition for light or space; Helios uses a coarse shadow grid, branch mortality, and growth priority in its parameter-based perennial mode [C7; C8, Plant Architecture documentation, lines 368-376]. | General architecture/image-synthesis mechanisms. FEIS supports a target-specific establishment shade contrast but not branch-level mortality [C1]. | Compare matched trees with a leaf functional surface, explicit occlusion, and an obstruction added above or inside the crown. Record bud exposure, extension, lateral release, and any later mortality separately. | No direct California-juniper study was found that maps local shade to individual bud release or self-pruning. A pretty shadow response is not target validation. |
| Whole-tree resource balance and roots | LIGNUM couples segments, junctions, buds, axes, carbon allocation, secondary growth, and aggregated roots; new shoot construction competes with thickening and root demand [C9, model description and allocation sections]. Helios’ optional carbohydrate model charges photosynthesis, maintenance, organ construction, radial growth, and transfer, but its defaults are based on almond [C8, Carbohydrate Model documentation, lines 9-24 and 41-55]. | Modeling mechanism, not species evidence. | If the package introduces a root/soil compartment, expose it with per-shoot or per-axis demand/maintenance seams. A new lateral must spend a stated construction budget; low light/water should change future development through the environment path. | Neither LIGNUM nor Helios supplies a calibrated California-juniper carbon or hydraulic profile. Helios explicitly says its defaults are almond; copying them would be a species error. A root/soil compartment is a design proposal, not a demonstrated minimal biological requirement. |
| Persistent wood and girth | FEIS reports dominant California-juniper diameter growth of 1–5 mm/year [C1, Seasonal Development]. Helios documents a monotonic girth rule based on downstream leaf area and says radius does not decrease when leaves are lost [C8, Plant Architecture documentation, lines 880-882]. | The rate is target-specific but adult/dominant; the girth rule is an engineering approximation. | Old segments retain identity and endpoints; radius is monotonic and support demand is related to descendants. A foliage toggle must leave the structural graph and stored radius unchanged. | No target-specific cambial/girth relationship, wood density, or juvenile radius series was found. Do not equate visible branch diameter with a pipe-model coefficient or shrink old wood when leaves shed. |
| Loss and branch mortality | California juniper is described as nonsprouting and fire-sensitive [C1, Fire Adaptations and Plant Response to Fire]. Helios documents branch mortality at seasonal boundaries and distinguishes branch shedding from suppressing bud break [C8, Plant Architecture documentation, lines 368-377]. | Nonsprouting is target-specific for fire response; Helios’ branch mortality is a model policy. | Treat dormant, inhibited, dead, shed foliage, and dead wood as different states. A later self-pruning experiment must preserve old wood where the chosen policy says shedding affects distal living shoots only. | No target-specific self-pruning or branch-longevity series was found. Do not infer ordinary shoot death or fire response from adult photos. |
| Multi-age development and calendar | FEIS gives mature size and slow annual increments, but also says the growing season is 340–360 days [C1, Site Characteristics and Seasonal Development]. UCR/UCANR describe repeated lemon flushes [C4, C5]. | Calendar values are site-, age-, species-, and cultivar-dependent. | Use model stages or observed intervals until a dated target series exists. A 300-step run may be a long simulation, not 300 days or years. | No California-juniper age series was found. Do not turn the 340–360-day growing season, adult 5–10 cm/year, or citrus flush counts into simulator clocks. |
| Contrasting woody strategy: Lisbon lemon | UCR’s accession record describes a vigorous, upright-spreading, large, thorny, densely foliated tree and records clone variation [C4, lines 40-84]. UCANR describes several citrus flushes and different rootstock effects [C5, lines 17-34]. | Lisbon lemon accession/cultivar and Southern California citrus guidance; not a generic *Citrus* or seedling law. | A reusable package should express flush cohorts, short rest/renewal intervals, upright-spreading tendency, and a clone/rootstock metadata field. The same seed under different profile IDs should differ in developmental rules, not only leaf geometry. | UCR’s record is budwood on Yuma Ponderosa lemon rootstock, and UCANR is horticultural guidance. Neither is an unwired seedling age series. |

## Source-backed parameter ledger

These are bounds or comparison facts to expose in a profile ledger. “Observed” means the source states it; “engineering” means a candidate control; “unknown” must remain unset or visibly exploratory.

| Parameter or state | California juniper evidence | Lisbon lemon comparator | Package treatment |
| --- | --- | --- | --- |
| Ordinary shoot node scale | New shoot units `<25 mm`; ordinary scale leaves `1–3 mm`; initial stems `<0.5 mm` [C2]. | No equivalent Lisbon juvenile node series in the selected sources. | Use millimetres for an organ-scale profile; keep model stage separate from age. |
| Whip/extension unit | Whip leaves `2.5–4 mm`; whip internodes often exceed leaf length [C2]. | No equivalent source-backed bound here. | Give extension units a separate role and test `internode/leaf` ratio; do not reuse ordinary values. |
| Leaf arrangement | C2 says 3 leaves/node and 6 rows; C1 says whorls of 2. | No target value used. | Store arrangement as unresolved source alternatives until specimen review; never derive bud quota from it. |
| Habit and axis hierarchy | Crooked, forked, multistemmed, stiff irregular stems [C1]; multistemmed, spreading-to-ascending [C3]. | Vigorous, large, thorny, upright-spreading, densely foliated [C4]. | Use for qualitative ensemble checks. Numerical acceptance distributions require a measured reference sample. |
| Establishment light/water | Seedlings `<30 cm` shade dependent; mature plants not shade tolerant; water growth-limiting [C1]. | UCANR says young citrus needs careful moisture and is frost-sensitive; rootstock affects vigor [C5]. | Expose light, water, soil/root-space and provenance. Do not fit a single `optimumTemperature` to these statements. |
| Adult growth magnitude | Dominant trees: `5–10 cm/year` height and `1–5 mm/year` diameter [C1]. | No Lisbon rate adopted. | Use only as a long-horizon order-of-magnitude check after a real time mapping exists; no calendar calibration now. |
| Girth/thickening | Diameter increment is observed for dominant trees [C1]. | Citrus branches/twigs/roots store food [C5], but no girth coefficient adopted. | Persistent wood with monotonic radius is required. Coefficients remain exploratory and must record units and source. |
| Flush/growth-unit rhythm | California juniper flowers in spring; seeds germinate early spring; no juvenile shoot rhythm established [C1]. | Several citrus flushes; biggest spring flush in UCANR guidance [C5]. | Use event-labelled cohorts and optional seasonal gates. Keep calendar durations unset pending data. |

## Smallest defensible whole-tree starting state

For this validation, the smallest engineering state worth testing is a juvenile establishment state rather than a single decorative spray. This is a package boundary proposal, not a demonstrated biological minimum:

1. A root-collar record with provenance and environmental inputs. An aggregated root/soil compartment with moisture history and an explicit “root geometry unresolved” boundary is an optional design seam for resource experiments; existing evidence does not show that it is the minimal sufficient biological state. A single vertical 2.5 cm segment is a software fixture, not a California-juniper observation.
2. One primary seedling axis with a growing point, ordered nodes/phytomers, attached leaf-area cohorts, and latent lateral buds. Allow a profile-controlled set of root-collar/basal opportunities only as an exploratory hypothesis; the sources do not establish how multiple basal axes arise.
3. Persistent woody segments with parent attachment, birth interval, axis role, age, radius, living/dead state, and supported functional surface. Existing wood must survive display changes and foliage loss according to the selected loss policy.
4. A local environment interface that can return light/occlusion, water/soil availability, and temperature or season labels at a bud or cohort. Root-space assumptions and an aggregate resource budget are optional modeling seams for the first version; if used, they must be exposed as abstractions rather than called measured carbon physiology.
5. An event log for initiation, elongation, unit completion, bud decisions, inhibition, release, death, shed foliage, and thickening. A renderer consumes this state; it must not become the source of growth decisions.

This is enough to run a whole-tree hypothesis without prescribing a monolithic rewrite. It also makes later profile differences possible: California juniper can express irregular multi-axis, ordinary/whip transitions; Lisbon lemon can express flush cohorts and an upright-spreading bias through named profile rules.

## Mechanism progression

1. **Instrument the baseline.** Keep current deterministic replay, graph connectivity, stable attachments, and event history. Add measurements for basal-axis count, first fork, leader persistence, axis order, internode/leaf ratio, insertion angles, shoot lengths, radius by age, and local exposure. Mark every coefficient as observed, borrowed, or exploratory.
2. **Separate shoot roles and growth units.** Implement ordinary versus whip/extension roles as named transitions. Initiation, expansion, maturation, and bud release must be separate events. A per-node quota should become an explicit experiment, not an assumed botanical law.
3. **Add local functional feedback.** Build a 3D leaf/occupancy surface used both for rendering diagnostics and bud/apex exposure. Run matched obstruction and crowding trials. Preserve a no-feedback control so the contribution of the mechanism can be measured.
4. **Add support and girth.** Keep persistent wood, charge construction and maintenance at the chosen abstraction, and grow radius monotonically from stated support/load variables. Do not use Helios’ almond defaults as California-juniper values [C8].
5. **Add loss only after a held-out test.** Distinguish leaf turnover, bud death, distal shoot shedding, and dead wood. Use a reversible ablation to show what self-pruning contributes; do not delete shaded branches merely to match a silhouette.
6. **Add multi-age and species profiles.** Use stage labels until dated California-juniper observations support a calendar. Then add Lisbon as a profile-level test with accession/rootstock metadata and flush cohorts. A shared package is justified only if the differences live in profile rules and state interfaces rather than in renamed hard-coded branches.

## Acceptance experiments

The first four are engineering proof or preservation checks. The biological judgments are separate: the software can pass while the generated trees remain biologically unsupported.

### A. Seed-ensemble genesis

Run the same juvenile initial state and environment for seeds 1–20 at four labelled stages. Record full graph JSON and metrics: basal-axis count, first-fork height, first-fork node index, leader persistence, axis-order counts, shoot-length distribution, insertion-angle distribution, and radius by axis age.

Pass signals: each run is connected and replayable; variation changes developmental history, not just color; a subset can form multiple axes without every seed becoming a mirrored tier; old attachments persist. Falsifiers: one topology for all seeds, a crown added by rescaling, all branches born from terminal tips, or no measured difference between stages. This establishes an engineering capability and a candidate naturalness comparison; it does not prove a California-juniper frequency distribution.

### B. Leaf-less structural audit

Run each saved state with foliage display on and off, and with functional leaf area held constant versus set to zero only in a controlled ablation. Compare graph IDs, endpoints, unit history, and radii.

Pass signals: hiding foliage leaves the developmental result unchanged; zero functional area changes only the documented resource response; bare wood remains connected and inspectable. Falsifiers: camera/display toggles change the tree, old wood disappears with foliage, or the renderer invents structure. This is an engineering preservation test, not evidence that the resulting skeleton is natural.

### C. Light obstruction and crowding

Use paired runs with identical seed/profile/history: open exposure, an upper canopy blocker, and an interior crowding treatment. Sample exposure at each eligible bud and apex. Measure bud release, extension length, unit completion, foliage occupancy, and any later mortality by position.

Pass signals: local conditions affect local decisions, the obstruction is visible in the functional surface, and the no-feedback control remains distinguishable. Falsifiers: only a global scalar changes, rendered leaf size does not affect exposure, or the blocker changes geometry without changing recorded conditions. The target-specific expectation is limited to establishment shade dependence and water limitation [C1]; branch-level shade response remains unverified.

### D. Multi-age wood and support

Advance the same seeds through four or more stages and measure unchanged endpoints, radius monotonicity, supported leaf area, axis roles, and the ratio of older to new wood. Compare the final stage to the broad FEIS adult order of magnitude only if a calendar mapping is explicitly supplied [C1].

Pass signals: old wood persists and thickens by a documented support rule, new construction consumes a stated budget, and stage changes add organs rather than redraw the crown. Falsifiers: radii shrink when leaves shed, branch thickness is constant by generation, or the final silhouette is achieved by moving old endpoints. This proves a whole-tree state contract; FEIS rates still do not calibrate juvenile time.

### E. Natural versus trained reference review

Whole-plant reference candidates in the Gymnosperm Database include the small northern Santa Rosa Mountains tree (2002-03-08), Box Canyon trees (2012-03-08), and the large tree west of Borrego Springs (2004-04-09) [C3, photo captions]. Their ages and developmental histories are unknown. The millimetre-scale twig/cone image (2014-01-17) and juvenile foliage on a garden tree (2004-04-13) are organ references, not additional juvenile whole-plant specimens; juvenile foliage does not establish plant age or pruning history. Review at least three identified whole-plant specimens or views, recording unknown ages and ambiguous junctions. Keep the National Bonsai Foundation California juniper (in training since 1967) and Wikimedia North American Collection 220 (in training since 1980) as trained anti-targets [C10, C11].

Pass signals: the model’s bare structure can be judged without bonsai pads, wire bends, deadwood styling, or hidden pruning; metrics are compared across a reference set. Falsifiers: only trained bonsai can be matched, a single attractive seed is selected, or a 2D crossing is treated as a known attachment. This is the first direct naturalness review, but photos alone cannot recover developmental history.

### F. Species-profile contrast

Run matched seeds through California-juniper and Lisbon-lemon profiles with the same package API. For juniper, inspect irregular/multistemmed habit, ordinary/whip unit ratios, and establishment response. For Lisbon, inspect flush cohorts, upright-spreading tendency, dense foliage, and metadata for rootstock/clone. Measure whether profile changes affect roles, timing labels, and topology rather than only leaf meshes.

Pass signals: profile-specific rules produce measurable differences while replay and graph invariants remain shared. Falsifiers: species are distinguished only by color or leaf form, or a shared calendar is silently imposed. UCR and UCANR support the contrast descriptors, not a seedling calibration [C4, C5].

## Engineering checks versus naturalness evidence

Engineering checks include deterministic same-seed replay, save/resume equivalence, valid parent attachments, finite geometry, stable IDs, capacity reporting, foliage-display independence, and an explicit negative test for malformed environment input. The current suite passes these implementation contracts; it cannot show that the outputs are California junipers.

Naturalness evidence requires reference provenance and a stated measurement protocol: multiple identified plants, stage or age labels where known, fixed views or 3D scans where possible, uncertainty for hidden junctions, and held-out comparisons. A mature bonsai is useful for understanding what training can produce, but it is not evidence for an unwired juvenile trajectory. A single silhouette, a successful render, a Helios analog, or a plausible parameter value cannot establish target-species development.

## Counterevidence and unresolved questions

- Seedling foliage and whip-shoot foliage must not be treated as the same developmental stage. Oregon State's species account describes seedling awl leaves of 5–10 mm, versus adult scales of 1–2 mm [C12]. The current profile instead uses Prigge–Gibson's 2.5–4 mm awl/whip range [C2]. This supports a shoot-form experiment, not a validated seedling trajectory. No measured transition age is supplied by these accounts; do not invent one merely to join the two ranges.
- FEIS says leaves occur in whorls of two, while the Prigge–Gibson flora account says three leaves per node and six vertical rows [C1, C2]. Keep both citations and inspect identified material before locking phyllotaxis.
- California juniper’s multistemmed adult habit does not establish basal stem initiation. FEIS’s nonsprouting fire response argues against using generic postfire resprouting to explain the habit [C1].
- FEIS adult dominant-tree growth rates are not juvenile rates and have no stated individual age series [C1]. No calendar mapping is justified.
- The cited lemon flush study in the project notes uses sweet orange; it is a growth-unit comparison source, not Lisbon lemon calibration. Keep any transferred phase labels exploratory. UCR’s Lisbon record is an accession description, not a seedling experiment [C4].
- Helios has a general architecture framework, but its model library table does not include California juniper or Lisbon lemon [C8, Plant Architecture documentation, existing plant library]. Its carbohydrate defaults are almond [C8, Carbohydrate Model documentation, lines 41-55]. The pinned native source at commit `da5103dfca17977ddd887abf8bd63ae5d58b4a8a` is evidence of implementation mechanisms, not species calibration.
- Roots, soil heterogeneity, hydraulic conductance, mechanical bending, and weather-driven phenology are not resolved by this pass. An aggregated root/soil boundary is a proposed experiment interface, not a demonstrated minimal requirement; use it only with explicit predictions and limitations.

## Sources and locators

All web sources below were retrieved 2026-10-02. Publication dates are source dates, not parameter calibration dates.

- **[C1]** Amy B. Cope, “*Juniperus californica*, California juniper,” USDA Forest Service FEIS, written September 1992, DOI `10.2737/feis-species-review-juncal`. [Species review](https://research.fs.usda.gov/feis/species-reviews/juncal). Locators: Botanical Description; Seasonal Development; Successional Status; Fire Adaptations; web lines 137–182 in the retrieved page.
- **[C2]** B. A. Prigge and A. C. Gibson, “*Juniperus californica*,” UCLA/Santa Monica flora account, one-page PDF. [PDF](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf). Locator: page 1, lines 1–15 in the retrieved text; access date 2026-10-02.
- **[C3]** Christopher J. Earle, “*Juniperus californica*,” The Gymnosperm Database. [Species and photo account](https://www.conifers.org/cu/Juniperus_californica.php). Locators: photo captions and Description, web lines 10–37 and 54–63; page last modified 2026-01-29, accessed 2026-10-02. The natural image references are captioned as a small tree in the northern Santa Rosa Mountains (2002-03-08), trees at Box Canyon (2012-03-08), a twig/foliage/cone view with millimetre scale (2014-01-17), and juvenile foliage on a garden tree (2004-04-13). The page quotes Adams (1993) for morphology; photo ages are not supplied.
- **[C4]** Givaudan Citrus Variety Collection, UC Riverside, “Kaweah #1 Lisbon lemon,” *Citrus limon*, CRC 3010. [Accession](https://citrusvariety.ucr.edu/crc3010). Locators: accession/source lines 40–70, clone variation lines 71–87; accessed 2026-10-02.
- **[C5]** Charles Davis and Thorv Hessellund, UC Agriculture and Natural Resources, “Citrus Cultural Practices.” [Extension guidance](https://ucanr.edu/node/129787/printable/print). Locators: Citrus Growth and Development lines 17–34; young-tree and pruning guidance lines 63–80; accessed 2026-10-02. Regional horticultural guidance, not a Lisbon seedling trial.
- **[C6]** Daniel Barthélémy and Yves Caraglio, “Plant Architecture: A Dynamic, Multilevel and Comprehensive Approach to Plant Form, Structure and Ontogeny,” *Annals of Botany* 99 (2007): 375–407, DOI `10.1093/aob/mcl260`. [Open article](https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/). Locators: “Growth and branching,” “Architectural unit,” “Reiteration,” and “Morphogenetic gradients and meristem age.” General architectural framework; not a juniper recipe.
- **[C7]** Wojciech Pałubicki et al., “Self-organizing Tree Models for Image Synthesis,” *ACM Transactions on Graphics* 28(3), article 58 (2009), DOI `10.1145/1531326.1531364`. [Author page and paper](https://wp.faculty.wmi.amu.edu.pl/Self.html). Locators: abstract; sections 4.1–4.5 and 7.3 in the paper. The authors’ own page describes light/space competition as a biological hypothesis for image synthesis; it is not California-juniper validation.
- **[C8]** Plant Simulation Lab, Helios 1.3.89, “Plant Architecture Model Plugin Documentation” and “Carbohydrate Model,” plus Brian N. Bailey, “A generalized framework for procedural generation of three-dimensional static and dynamic plant model geometries,” technical report v1 (December 2025). [Architecture docs](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html), [carbohydrate docs](https://plantsimulationlab.github.io/Helios/_carbohydrate_model_doc.html), [technical report](https://arxiv.org/html/2512.17966v1). Locators: phytomer lines 558–625; growth/mortality lines 359–377; girth lines 880–882; carbohydrate overview/defaults lines 9–55; technical report calibration discussion lines 115–118. Helios is an engineering comparator. Pinned native source checked at `da5103dfca17977ddd887abf8bd63ae5d58b4a8a`; no target species is in the documented library.
- **[C9]** Jari Perttunen et al., “LIGNUM: A Tree Model Based on Simple Structural Units,” *Annals of Botany* 77 (1996): 87–98. [Institutional PDF](https://aaltodoc.aalto.fi/server/api/core/bitstreams/61f04bc6-fc8f-4cc4-984f-30751f659d64/content). Locators: structural-unit representation, allocation, secondary growth, and model-evaluation/discussion sections. Scots pine application; mechanisms are reusable abstractions, parameters are not juniper evidence.
- **[C10]** National Bonsai Foundation, “North American Collection.” [Collection record](https://www.bonsai-nbf.org/north-american-collection/). Locator: California Juniper entry, web lines 204–213; in training since 1967. Trained mature bonsai; anti-target for unwired genesis.
- **[C11]** Sage Ross, “California Juniper bonsai 220, October 10, 2008,” Wikimedia Commons. [Image record](https://commons.wikimedia.org/wiki/File:California_Juniper_bonsai_220,_October_10,_2008.jpg). Locators: description/date/source lines 112–118; training since 1980. Trained specimen with reliable photo metadata, not natural-growth evidence.
- **[C12]** Oregon State University, Landscape Plants, “Juniperus californica.” [Species account](https://landscapeplants.oregonstate.edu/plants/juniperus-californica). Locator: description distinguishing adult scale leaves from seedling awl leaves; accessed 2026-10-02. Also describes opposite pairs or whorls of three, so the profile's fixed three-leaf arrangement remains a simplification. This account supplies morphology, not longitudinal transition timing.
- **[C13]** Ron Vanderhoff, Calflora observation mu423, observed 2020-03-22, updated 2021-06-05. [Observation record](https://www.calflora.org/entry/occdetail.html?seq_num=mu423). Retrieved indexed text and verified the live browser record and photographs on 2026-10-02; observer identification, not an independently reidentified specimen. First noticed as a seedling in 2014, with juvenile and mature foliage reported in 2020, after repeated grading damage. The record does not supply germination date or undisturbed phase-transition timing.

## Queue recommendation

Accept this research unit as the biological design gate, not as species calibration. Queue the next implementation experiment around C1/C2 constraints: juvenile establishment state, explicit ordinary/whip roles, a small latent-bud ensemble, persistent girth, and measured bare-structure outputs. Self-pruning, calendar timing, and basal-axis probabilities need longitudinal observations; experiments E–F only check morphology and implementation and cannot establish those processes. Mature-bush claims require an appropriate whole-plant reference sample. Keep the branch-depth ceiling as a negative engineering case until a role/resource mechanism replaces inherited activity with a documented, testable rule.

## Whole-plant architecture experiment — October 2, 2026

The original juniper program was a spray: its first extension switched permanently to ordinary compact units. The inherited activity multiplier also imposed a depth ceiling independently of light. The optional `shoot-type` activity policy removes that ancestry penalty while preserving the original model as a control. Persistent axis roles distinguish architectural identity from the type of its current growth unit. These changes remove implementation constraints; they do not supply a physiological resource-allocation model.

The young juniper hypothesis begins with one upright shoot. Its leader produces continuing structural axes, which carry compact ordinary shoots. The latter can ramify through persistent buds. This hierarchy is an explicit hypothesis for early development, not a measured reconstruction of California juniper. It does not assume that an adult multi-stem photograph proves repeated basal sprouting in a seedling. Leaf dimensions and short unit lengths remain within the [Prigge/Gibson description](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf); the timing, angles, quotas, and division into roles need observational testing.

The contrasting lemon program uses larger single leaf blades, stronger apical inhibition and longer resting flushes. [PROSEA's botanical account](https://prosea.prota4u.org/view.aspx?id=1616) supplies the leaf-dimension envelope. The [Universitat de València citrus monograph](https://www.jardibotanic.org/fotos/pdf/publicacion_3_84_CITRUS-ENGLISH.pdf), printed page 13, describes spiral phyllotaxis, usually 3/8, and a change in spiral direction between flushes. The experiment uses a 135° divergence and does not yet reverse that spiral. One visible blade per node simplifies citrus's unifoliolate leaf morphology. [UCR's Lisbon accession](https://citrusvariety.ucr.edu/crc3010) supports an upright, spreading habit, but its cultivated, grafted tree is not a source of juvenile seedling growth rates. The program's name is therefore a hypothesis, not an accession-level simulation.

### A failed environmental assumption worth retaining

The scene adapter rebuilds actual leaf interception each model day. In an overhead-light test the old juniper spray largely stalls under its own leaves; several sky samples still produce much less growth than prescribed uniform light. The ray intersections can be correct while the biological coupling is wrong: illumination at a bud or apex is not the same quantity as photosynthetic supply from leaves. A shaded meristem may receive assimilates from illuminated foliage elsewhere. Currently the same point exposure directly limits expansion and bud readiness, with no stored resources or transport. Do not tune arbitrary ambient light to conceal this failure or present it as a validated shade response.

The app keeps uniform exposure as the default architectural control and exposes scene feedback as an experiment. A useful next mechanism is explicit source–sink accounting: measure leaf exposure, define an inspectable assimilation proxy, allocate a conserved resource budget to growth and maintenance, and test shaded meristems supplied by lit leaves. The parameters would still require calibration; adding a budget alone would not establish biological accuracy. Root effects, seasonal dormancy, damage, mechanics and wiring remain outside the present model.

### Juvenile phase is distinct from shoot form

The bounded follow-up search found no undisturbed, dated California-juniper series covering first branching and foliage transition. This is a search limit, not evidence that such observations do not exist. Calflora's dated record [C13] reports mixed juvenile and mature foliage on a repeatedly damaged plant. Its photographs show a dense ascending crown and projecting leaves along a shoot bearing short scale-covered laterals. Hidden junctions and damage history prevent reconstructing its natural branching program. It cannot calibrate a normal transition age or identify the meristems responsible for recovery. FEIS's nonsprouting classification concerns fire response; it does not establish that all damaged living shoots fail to recover.

The [identified juvenile-foliage photograph](https://www.conifers.org/cu/ju/cal/05.jpg), captioned Rancho Santa Ana Botanic Garden, 2004-04-13 [C3], was visually inspected. It shows projecting, pointed leaves around the shoots, unlike the appressed scales in the mature twig reference. There is no ruler or known plant age in that image. It supports a foliage-form comparison, not a developmental clock or reconstructed branching graph.

A next phase experiment should keep meristem phase separate from structural/leafy shoot role, retain each leaf cohort's identity at initiation, and permit mixed cohorts without rewriting old organs. Compare the present shoot-form control with juvenile-held morphology and an explicitly prescribed transition on one meristem. Under prescribed light with foliage feedback disabled, changing phase alone should preserve the axis graph and old wood. The transition's time must remain a test input until observations support an autonomous rule. This can test representation; it cannot validate the branching program.

## Branch selection: isolate architecture from resource supply — October 2, 2026

The young-juniper definition currently imposes three separate controls. Its leader produces extension axes; extension axes produce ordinary axes; ordinary axes continue producing ordinary axes. Each type also continues into itself. Consequently an ordinary axis cannot become a new framework axis, regardless of light or resources. The per-unit lateral quota is a separate lifetime allowance copied onto the unit's nodes, not a daily release rate. Finally, the positional inhibition rule favors older proximal buds while an axis is active and changes its positional inhibition factor abruptly to one when it rests; activity, environmental capacity and the other eligibility checks still apply. These are inspectable model choices, not established California-juniper development rules.

Helios provides a useful contrast. In the [pinned phytomer creation path](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L1458), non-dormancy bud opportunities receive an activation draw and become active or dead. The [bud-break probability](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L5401) retains positional minimum, maximum and decay parameters. Active buds then pass a [separate delay before child shoot creation](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L9510). This separates opportunity, competence and outgrowth; it does not mean every affordable bud grows, and it is not evidence for California-juniper probabilities. Our current eligible buds instead retry the same threshold decision until release or expiry.

The original experiment design was to first count buds excluded by the quota at the actual decision point, including their full birth demand and the parent's then-available reserve. Count unique buds separately from repeated bud-days. Individually affordable buds are not necessarily jointly affordable. If quota exclusions are material, compare quota enforcement with a funded-only bypass while retaining child types, delays, local-light signals, maintenance, construction costs and computational limits. Preserve the control as the default. Reaching the computational cap under bypass would show that resource accounting alone does not bound branch population within that experiment’s computational envelope; a denser result would not itself validate natural growth.

Use the same eight seeds, conditions, stage labels, scale and camera for both policies. Report capacity stops as censored runs. Measure actual lengths and branching order alongside counts, and distinguish retained wood from low branches with live foliage and continued extension: this engine has no branch-death process, so a branch remaining in the graph does not prove biological survival. After branching diverges, sequential axis IDs may change later random keys; the paired seed is not a guarantee that every later shoot remains a matched counterfactual.

### Observed quota audit and ablation

The passive audit counted 1,212,726 quota-rejected bud-days across juniper seeds 1–8 through step 300. Every rejected candidate was individually affordable at its decision point. Unique rejected buds ranged from 1,986 to 3,380 per seed; repeated bud-days are not additional bud sites. Seed 1 first rejected a candidate at step 22, with 134.353068 uR available and 0.237579 uR required for its complete birth. Instrumented and untouched runs agreed exactly, including resources and diagnostics. This establishes a material quota effect under these conditions, not joint affordability or a biological branching rule.

The public package now supports an explicit `budExperiment.unitQuota` option. Omission or `enforced` preserves the control; `bypassed` skips only the lifetime quota. The [paired browser comparison](http://localhost:3000/experiments/tree-playground/growth/branching) displays all eight seeds at a common scale, with matching camera controls and actual stopping steps. The inspector exports the option with the resumable state.

Both arms used uniform full light, water factor 1, temperature 22°C converted through each species definition, initial mobile reserve 100 uR and storage zero, and the study's relative resource coefficients (source 0.2, leaf/wood/bud maintenance 0.005/0.001/0.001). Funded wood used area ratio 600 and maximum radius increment 0.01 mm. No coefficient is a measured species rate. The unchanged computational limits were 300 axes and 3,000 nodes.

| Species / seed | First differing step | Enforced actual terminal step | Bypassed actual terminal step / axes / nodes |
| --- | ---: | ---: | --- |
| Juniper 1 | 22 | 300 | 86 / 300 / 911 |
| Juniper 2 | 25 | 300 | 95 / 300 / 1,176 |
| Juniper 3 | 27 | 300 | 89 / 300 / 1,072 |
| Juniper 4 | 27 | 300 | 96 / 300 / 1,189 |
| Juniper 5 | 27 | 300 | 95 / 300 / 1,186 |
| Juniper 6 | 25 | 300 | 96 / 300 / 1,160 |
| Juniper 7 | 30 | 300 | 99 / 300 / 1,294 |
| Juniper 8 | 19 | 300 | 90 / 300 / 1,160 |
| Lemon 1 | 57 | 300 | 188 / 300 / 1,145 |
| Lemon 2 | 56 | 300 | 185 / 300 / 1,120 |
| Lemon 3 | 56 | 300 | 182 / 300 / 1,166 |
| Lemon 4 | 65 | 300 | 186 / 300 / 1,130 |
| Lemon 5 | 65 | 300 | 189 / 300 / 1,181 |
| Lemon 6 | 58 | 300 | 191 / 300 / 1,072 |
| Lemon 7 | 62 | 300 | 186 / 300 / 1,109 |
| Lemon 8 | 51 | 300 | 180 / 300 / 1,126 |

Every bypassed run stopped at the axis cap and is censored; none represents a completed step-300 trajectory. At step 75, before censoring, juniper averaged 6.4 axes under enforcement and 162.9 under bypass. Lemon averaged 4.9 versus 77.8 at step 150, also before censoring. The saved snapshots in all 32 runs had zero latest-day maintenance deficits; the runner did not accumulate deficits between snapshots. An independent numeric runner checked 220,853 axis-day ledger entries with no closure violations; the largest absolute residual was 9.31e-10 uR. A separate geometry oracle reconciled leaf polygons and stem cylinders with construction charges through 75 steps for both species, with maximum error below 3e-11 uR.

The result shows that resource funding alone does not control branch population within this experiment's computational envelope. It does not establish that either silhouette is biologically correct, that real junipers lack quotas, or that hitting 300 modeled axes is itself unnatural. Abundant resources, prescribed bud sites, positional readiness and the fixed shoot hierarchy remain explicit assumptions. Keep quota enforcement as the default while investigating bud population and activation separately.

### Next distinction: sites, competence and outgrowth

The current engine makes one modeled bud per leaf slot whenever a shoot has child types. The California-juniper descriptions establish leaf arrangement and ordinary/whip morphology, but do not establish that bud population. Our release loop repeatedly compares a bud's changing readiness with its fixed threshold; it does not draw a fresh activation lottery each day.

[Fink's 1984 anatomical study](https://bsapubs.onlinelibrary.wiley.com/doi/10.1002/j.1537-2197.1984.tb12483.x), *American Journal of Botany* 71:44–51, reports persisting meristems in apparently empty axils of six conifers, with subsequent bud formation in some species or treatments. The publisher abstract was inspected; the full paper was not. None of its six species is *Juniperus*. It supports separating axillary potential from developed outgrowth, but supplies no California-juniper occupancy, probability or lifetime.

The next bounded mechanism experiment should represent selected existing axillary sites independently of leaf count, then store a one-time eligibility decision for each modeled bud. Test this first on finite synthetic shoots with terminal children, retaining delay, light, maintenance and full birth funding. A rejected eligibility draw must neither retry every day nor be mislabeled as demonstrated cell death. Preserve old definitions and snapshots exactly when the feature is omitted. This would test a reusable representation inspired by one Helios pathway; it would not yet justify a new juniper default. Delayed differentiation, damage reactivation and ordinary-to-framework transitions remain separate open mechanisms.

### Birth-eligibility experiment: implemented result

The package now implements optional axillary-slot selection and a persistent birth-eligibility draw in both growth paths. Synthetic finite-shoot fixtures verify independent leaf geometry, original axil attachments, no repeated draws, ordinary expiry and maintenance, complete birth funding, and separately funded subsequent elongation. Existing species definitions are unchanged. The inspector exposes a common probability across shoot types and restarts growth when it changes; the complete definition and decisions are exported.

The sensitivity run used the same uniform, abundant-resource conditions as the quota ablation, with quota bypass and funded wood enabled. It tested probabilities 0.25, 0.5 and 1 across both species and all eight seeds, without choosing a probability from appearance.

| Species | Synthetic probability | Actual terminal steps, seeds 1–8 | Completed step 300 |
| --- | ---: | --- | ---: |
| Juniper | 0.25 | 177, 174, 161, 179, 150, 160, 178, 155 | 0/8 |
| Juniper | 0.5 | 119, 115, 117, 120, 117, 119, 125, 110 | 0/8 |
| Juniper | 1 | 86, 95, 89, 96, 95, 96, 99, 90 | 0/8 |
| Lemon | 0.25 | 300, 300, 300, 300, 300, 300, 300, 300 | 8/8 |
| Lemon | 0.5 | 276, 248, 265, 266, 251, 291, 300, 253 | 1/8 |
| Lemon | 1 | 188, 185, 182, 186, 189, 191, 186, 180 | 0/8 |

The remaining 39 of 48 runs reached the unchanged 300-axis cap and are censored. At step 75, before censoring, mean juniper axis counts were 14.0, 47.5 and 162.9 respectively. All recorded snapshots had zero latest-day maintenance deficits; cumulative deficits were not retained. All runs had zero ledger-closure violations (maximum absolute residual 1.16e-9 uR). Probability-one results matched every common structural, geometric, reserve and deficit metric from the prior bypass comparison for all 16 species/seed pairs at all four snapshots, within relative tolerance 1e-8. This is a metric comparison, not a full-state equality claim.

Root verification separately established exact default preservation against the previous compiled package through step 300 for both species, seeds 1 and 5, with funded wood. The actual browser's juniper seed 1 at step 75 and probability 0.5 had 43 axes and 113 nodes. Its root axis held 33 birth decisions: 15 eligible, 18 excluded and 6 released. A probability-zero lemon reached step 300 with one axis and 15 nodes; 15 buds were excluded, one had expired and none released. These observations distinguish eligibility, expiry and shoot formation without treating a bud as a new branch merely because it exists.

Lower probabilities delay branching and capacity stops, but do not change the prescribed shoot-type hierarchy. Every tested juniper probability still reached the cap before step 300. This does not identify a correct natural branching frequency or justify selecting a smaller probability until a silhouette looks attractive. Structural differentiation, persistence of growth, foliage phase and real-specimen comparisons remain necessary; an independent bud-fate rule is a reusable capability, not a completed plant-genesis model.

## Extension generations and physical branch hierarchy — October 2, 2026

The current juniper program limits extension-type axes to order 1: leader → extension → ordinary, with ordinary axes recursively branching and all types continuing their own units. This does **not** prohibit woody branches at higher orders. Ordinary axes can extend and thicken; their `foliage` role is a label, not a mechanical classification. Compare actual lengths and diameters alongside type paths.

Beikircher and Mayr's [2008 study of *Juniperus communis*](https://onlinelibrary.wiley.com/doi/full/10.1111/j.1365-3040.2008.01860.x) measured growth-form differences between three shrubs and three trees at one Austrian site. Shrub shoots had more comparable lateral axes; tree forms showed a stronger stem/branch hierarchy. The age groups differed. Its Methods, Results and Table 1 support comparing dimensions and extension relationships rather than branch counts alone. This is another species and a cross-sectional study, not California-juniper developmental calibration. Prigge–Gibson's California-juniper description distinguishes ordinary and whip morphology but supplies no whip-axis order ceiling or transition matrix.

The [comparison page](http://localhost:3000/experiments/tree-playground/growth/branching), under **Extension generations · juniper**, now tests leader → extension → secondary extension → ordinary. Secondary extension copies the existing extension program, continues into itself and produces ordinary daughters. The original extension is redirected to this new type. Quotas stay enforced, competence overrides are absent, and computational limits are unchanged. The public species default and engine are unchanged; the app supplies an alternative definition through the package's existing API.

This is an entire shoot-program contrast. Compared with an ordinary daughter, the copied program has longer internodes, awl leaves, different activity, radius, curvature, resting duration, unit size, bud delays and lateral allowances. Consequently it changes source area, construction demand and branch timing as well as topology. No result should be attributed to geometric branching alone. It is a delayed differentiation hypothesis, not demonstrated reiteration or a measured species rule.

Before the whole-plant comparison, finite fixtures disabled further units and made ordinary shoots terminal. Their quota-derived bounds are 9 axes for control and 27 for the candidate. Both architecture-only and funded growth realized the expected paths across all eight seeds without exceeding those bounds. Zero resources prevented new construction; changing only role labels preserved geometry and resource outcomes. The comparison's physical measurements group all axes by topological order, reporting count, mean built length and mean basal diameter regardless of role.

### Whole-plant contrast results

Both programs ran under the same uniform-resource conditions used for the quota-enforced control, with funded wood enabled and no birth-competence override. All control seeds reached step 300. Every candidate reached the 300-axis cap earlier; those terminal snapshots are censored.

| Seed | Control axes at step 300 | Candidate actual cap step | Candidate nodes at cap |
| --- | ---: | ---: | ---: |
| 1 | 111 | 278 | 2,575 |
| 2 | 98 | 299 | 2,810 |
| 3 | 124 | 268 | 2,414 |
| 4 | 136 | 267 | 2,537 |
| 5 | 167 | 255 | 2,606 |
| 6 | 121 | 274 | 2,623 |
| 7 | 135 | 259 | 2,487 |
| 8 | 106 | 273 | 2,480 |

At the matched, uncensored step 150, seed 1 changed from 25 axes / 174 nodes to 44 axes / 277 nodes. Mean order-two axis length changed from 5.22 to 16.47 mm; mean basal diameter changed from about 0.33 to 0.46 mm. Total stem length changed from 259.59 to 448.53 mm. These are physical differences, not relabeling. Across all 16 runs and five recorded ages, an independent centerline-length calculation agreed with the reported totals within 1.23e-11 mm and verified the per-order length and basal-diameter measurements. Both programs obeyed their declared extension-generation depth.

The quarter-turn browser comparison at a shared physical scale shows more visible secondary branching in the candidate. Both still retain a dominant continuing leader. The candidate therefore tests a real expressiveness restriction without establishing a young bush growth law. Its additional source area, changed quotas on the copied type and different timing remain coupled to the outcome. Earlier capacity exhaustion is a limit of this comparison, not grounds to enlarge the cap or select a favorable seed.


## Scene interception versus full leaf exposure — October 2, 2026

A bounded follow-up used the original young juniper and lemon programs, seeds 1 and 5, with quotas enforced or bypassed. It retained the prior resource coefficients, 100 initial mobile units, zero initial storage, funded wood (area ratio 600; maximum radial increment 0.01 mm/step), and no birth-competence override. The app's unobstructed sky supplies a directional source `(1,0,1)` of weight 3, zenith of weight 1, and eight azimuth sources at elevation component 0.6 of weight 0.5. Boundary light and water are 1; temperature is 22°C. The scene adapter rebuilds interception from current geometry each step.

Unlike the uniform control, which gives every leaf full prescribed input, the scene accounts for leaf orientation and occlusion. It also changes local bud exposure. The comparison therefore changes both resource income and the bud-release signal; it does not isolate carbon limitation, self-shading or bud response individually.

| Species / seed | Quota | Actual terminal step | Result | Axes / nodes | Intercepted / surface area |
| --- | --- | ---: | --- | ---: | ---: |
| Juniper 1 | Bypassed | 170 | Axis cap | 300 / 1,110 | 0.2085 |
| Juniper 1 | Enforced | 300 | Completed | 56 / 630 | 0.2581 |
| Juniper 5 | Bypassed | 176 | Axis cap | 300 / 1,031 | 0.2076 |
| Juniper 5 | Enforced | 299 | Runtime censored | 79 / 869 | 0.2556 |
| Lemon 1 | Bypassed | 300 | Completed | 41 / 274 | 0.1593 |
| Lemon 1 | Enforced | 300 | Completed | 10 / 70 | 0.2648 |
| Lemon 5 | Bypassed | 300 | Completed | 42 / 261 | 0.1601 |
| Lemon 5 | Enforced | 300 | Completed | 14 / 122 | 0.2677 |

The juniper seed-5 enforced run stopped at the runner's 165-second soft deadline while the model remained running; there is no step-300 observation. Both capacity stops are also censored. Under the matched uniform control, bypassed junipers reached the same cap at steps 86 and 95, and lemons at 188 and 189. Scene-fed growth delayed juniper saturation and allowed both lemons to reach step 300 below capacity. This makes the environment a material part of the earlier quota result, rather than evidence that an unlimited source–sink model intrinsically regulates population.

All eight runs passed the day-start leaf-area/interception crosscheck and resource-ledger closure check. Maximum surface-area and intercepted-area discrepancies were 1.75e-9 and 2.19e-10 mm²; maximum ledger residual was 2.33e-10 uR. These verify numerical accounting, not the assumed physiology. Latest-day maintenance deficit was nonzero in juniper seed 1 with bypass at step 150 (0.00298 uR) and its terminal step 170 (0.00870 uR). Other recorded snapshots had zero latest-day deficit. The runner did not retain cumulative deficits, so those zeros cannot describe the complete trajectories.

This is a two-seed sensitivity study with uncalibrated relative resources and model steps. Neither the directional sky nor the remaining branch counts establish realistic California-juniper development. A useful next experiment separates scene-derived leaf income from scene-derived bud exposure using the existing resource-provider interface. Keep the same species programs and seeds while changing one channel at a time, and retain cumulative deficits from the start. That can identify which mechanism limits branching before changing another species parameter.


### Why separate bud signaling from leaf income?

The resource engine advances extension clocks with activity, water and temperature; leaf income pays for realized construction. Local bud light instead multiplies readiness and affects release ordering. It does not directly slow the extension clock. The scene samples that signal at the supporting node endpoint as normalized directional transmission. This is not measured PPFD, spectrum or hormone concentration. A diagnostic bug that recorded every resource bud's light as 1 has been corrected; readiness already used the supplied signal, so the correction changes newly recorded evidence rather than growth. Previously exported decisions are not retroactively repaired.

Three primary experiments help constrain interpretation. [Mason et al. (2014)](https://www.pnas.org/doi/10.1073/pnas.1322045111) used pea decapitation, transport and sucrose experiments to implicate sugar redistribution in early bud release. [Corot et al. (2017)](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2017.01724/full) found that sugar feeding did not rescue low-light outgrowth in intact rose, whereas cytokinin did. A [2026 citrus nursery experiment](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0347764) found budbreak responses dependent on supplemental spectra and rootstock, but used grafted Washington Navel orange with manipulated rootstocks. Relevant methods, results and figure descriptions were inspected; supplements and raw data were not reproduced. None supplies a California-juniper threshold or validates our instantaneous scalar gate.

The pinned [Helios competence pathway](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L5401) uses positional probability, with a separate [outgrowth delay](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L9510). Its [seasonal priority calculation](https://github.com/PlantSimulationLab/Helios/blob/da5103dfca17977ddd887abf8bd63ae5d58b4a8a/plugins/plantarchitecture/src/PlantArchitecture.cpp#L6988) uses shoot-tip exposure in another context. These source sections were read; they do not establish parity with our bud-point rule.

Keep the two channels separate and retain the existing growth rule pending stronger evidence. Removing the light gate because carbon is available would overgeneralize; adding another light multiplier to extension would also need justification. The factorial identifies what our current equations do, not which equation nature uses. A later biological benchmark must distinguish bud release from sustained, funded child growth and record the plant's developmental and environmental context.


### Leaf-income × bud-signal factorial

Sixteen runs separated the two input channels for the original juniper and lemon programs, seeds 1 and 5. Quotas were bypassed in every case; all other coefficients, reserves, sky, water, temperature and funded-wood settings matched the scene audit. Each leaf channel supplied either its complete surface area or scene-intercepted area. Each bud channel supplied either 1 or scene transmission at its supporting node. The target was step 150, with snapshots at 30, 75 and 150 and cumulative resource totals collected every step.

At matched, uncensored ages, both interventions reduced branching under these settings:

| Species / seed / comparison step | Full leaves, full buds | Scene leaves, full buds | Full leaves, scene buds | Scene leaves, scene buds |
| --- | ---: | ---: | ---: | ---: |
| Juniper 1 / 75 | 192 | 105 | 67 | 41 |
| Juniper 5 / 75 | 146 | 107 | 41 | 36 |
| Lemon 1 / 150 | 70 | 26 | 15 | 11 |
| Lemon 5 / 150 | 70 | 25 | 16 | 11 |

Values are axis counts. Juniper full/full runs reached the 300-axis cap at steps 86 and 95; scene-leaf/full-bud runs reached it at 108 and 114. Those four trajectories are censored. The other twelve completed step 150 without runtime censoring. Full-leaf/scene-bud junipers finished with 270 and 235 axes; scene/scene finished with 231 and 175. The four lighting combinations subsequently change geometry and therefore future inputs; the whole-run contrasts include those feedbacks and are not isolated biochemical effect sizes.

With the other channel held at full input, switching the bud signal to scene exposure reduced axis count more than switching leaf income did at these comparison ages. This is a conditional contrast, not a universal ranking of the mechanisms. Leaf income also mattered, so the environmental result cannot be described as only a bud gate or only carbon starvation. This supports retaining separate, inspectable channels while leaving their calibration unresolved. It does not justify removing the light gate, fitting another threshold from appearance, or declaring the remaining axes biologically correct.

The experiment exposed a reporting error in the earlier quota and eligibility studies: those runners accumulated ledger-closure checks daily but measured deficits only from the final one-day result at each snapshot. Their zero-deficit wording has been corrected above and in the goal record. The new cumulative totals include 0.00138 uR for full/full juniper seed 1, 0.64201 / 0.58223 uR for scene-leaf/full-bud junipers, and 0.05115 / 0.00285 uR for scene/scene junipers. All other factorial runs had zero accumulated deficit through their actual terminal step. These small shortfalls are observed model outputs, not physiological estimates; the model still does not turn prolonged deficit into shoot mortality.

The manual scene provider and canonical scene adapter reproduced plant and resource state exactly over 30 steps for seed 1 of both species. Uniform input matched an independently calculated polygon-area provider over the same interval. All sixteen trajectories had zero ledger-closure violations. Light measurements describe the geometry at the start of the last step, while axis/node counts and pools describe its end. Where leaves receive full input but buds use the scene, hypothetical intercepted area is distinct from the supplied resource input. These distinctions must remain visible in future comparisons.


## Foliage identity independent of shoot identity — October 2, 2026

The package now captures leaf phenotype when each node is formed. Optional meristem phases select leaf form and dimensions without replacing the structural shoot program. Explicit commands can change a live apex or unreleased bud; older leaves retain their form, sampled length, expansion rate and lifespan. Buds inherit the phase present at formation, so a later parent-apex change does not automatically alter already waiting buds. This inheritance policy is a hypothesis, not measured juniper physiology. No age, height or season triggers an automatic transition.

A single node-leaf geometry primitive supplies both the renderer and resource preview costs. Light interception, maintenance and construction therefore see the same persistent organs. A phase command creates no tissue and changes no existing leaf area or reserve. Subsequent larger leaves must fund their actual area. Phase omission preserves existing programs: an independent comparison with the archived package reproduced complete architecture, geometry, resource state and diagnostics exactly through step 300 for juniper, lemon and bean, seeds 1 and 5.

The [young-plant playground](http://localhost:3000/experiments/tree-playground/growth/juvenile) adds a held seedling phase and an explicit initial-apex transition after step 75. The seedling profile uses Oregon State's [5–10 mm awl-leaf envelope](https://landscapeplants.oregonstate.edu/plants/juniperus-californica); width at 8% of length, sampling distribution, other rates and costs are experimental. The other phase restores each structural shoot's existing leaf program, including whip awls. This avoids treating every post-transition leaf as a scale leaf. The fixture changes only axis 0 before step 76; its day-75 snapshot precedes the command. Node inspection exposes birth step, phase, form, target length and expansion state.

The generic core retains arbitrary phase IDs and broadleaf forms; no juniper-specific phase law is built into the engine. Current model version 3 gains optional fields rather than an automatic migration. Complete JSON preserves phase catalogs, organ phenotypes and applied transition events. Future scheduled commands remain the caller's responsibility. The new representation does not validate a natural phase schedule or resolve the permanently prescribed leader and whole-bush architecture.

The actual app's uniform, funded-wood juniper export resumed from step 150 to 151 in an isolated installation of the packed library. Topology and nonnumeric state matched a fresh replay; maximum numeric difference across browser and Node was 1.14e-13. A subsequent JSON round trip reproduced complete continuation exactly in Node 26.8.2. Desktop and 390-pixel mobile checks covered cohort inspection, the pre-command step-75 snapshot, held foliage, species switching and export. At step 150, seed 1 had 22 axes and 157 nodes; the initial axis retained 11 seedling nodes and had produced five nodes under its restored shoot program. These are fixture outputs, not biological targets.

## Attainable size before computational censoring — October 2, 2026

A longer pilot retained the original juniper and lemon programs, seeds 1 and 5, quota enforcement, no foliage-phase experiment, uniform light/water 1, temperature 22°C, source coefficient 0.2, initial reserve 100 and funded wood. Requested snapshots were 75, 150, 300, 500, 750 and 1000. Every run stopped at the existing 3,000-node ceiling before the requested horizon; none reached the 300-axis ceiling first. Later requested snapshots repeat the same terminal state and are not later development.

| Species / seed | Actual stop step | Axes / nodes | Stem height | Stem spread X × Y |
| --- | ---: | ---: | ---: | ---: |
| Juniper 1 | 392 | 252 / 3,000 | 126.19 mm | 120.22 × 80.76 mm |
| Juniper 5 | 356 | 254 / 3,000 | 119.69 mm | 87.30 × 100.78 mm |
| Lemon 1 | 749 | 257 / 3,000 | 893.58 mm | 617.66 × 561.00 mm |
| Lemon 5 | 702 | 238 / 3,000 | 921.78 mm | 477.65 × 535.04 mm |

Dimensions are axis-aligned bounds of actual stem endpoints, excluding leaves and radial thickness. Junipers at step 300 were only 103.27 and 108.79 mm tall. The current envelope therefore cannot establish whether these programs produce a larger bush. This is a numerical reachability finding, not evidence that the small plants' leaders are biologically wrong or that a larger computational limit would validate them. Two seeds per species diagnose the limit; they do not estimate population distributions.

New source inspection reinforces the stage distinction. Adams's [California-juniper treatment](https://www.phytologia.org/uploads/2/3/4/2/23422706/903255-314adamskeytojuniperuscanadaandus.pdf), printed pp. 265–266, describes adult multistemmed habit but no juvenile axis succession. Angne et al.'s [2021 UC field report](https://ucnrs.org/wp-content/uploads/2021/03/Implications-of-sex-and-location-on-California-junipers.pdf), Methods pp. 3–4, explicitly excludes plants below one meter and samples growth at eight accessible crown positions. Those measurements cannot calibrate our centimeter-scale plants. The attributed Emming seedling captions remain possible references; the newly traced 2016 photograph was access-denied, so no new image-derived topology or time series is claimed.

The inspector now reports measured stem height and spread independently of camera fit and rotation. The next engineering step is to measure the runtime and state cost of literal nodes before choosing a larger simulation envelope. Preserve internode dimensions, attachment topology, leaf area, resource balances and bud state; do not silently enlarge nodes to obtain a bush silhouette. An upright small plant and an adult bush must be compared at documented sizes and stages. Terminal death, low-axis promotion and additional extension generations remain unvalidated hypotheses rather than corrections justified by this audit.

## Literal-node scaling checkpoint — October 2, 2026

Profiling the original uniform, funded juniper programs at step 300 found repeated linear bud searches in input validation and repeated construction of the same day's leaf geometry. The validator now builds one transient first-match bud index. Input validation, resource costs and wood support share the same day-local geometry and areas. There is no persistent geometry cache, discarded organ or changed growth equation. The public validator still checks complete leaf/bud ownership, dimensions and input coverage.

An interleaved before/after benchmark used the same preserved step-300 snapshots, three measured repeats after warmup, and 20 daily public API calls. On Node 26.8.2 / Apple M2 Max, seed 1 median time fell from 1,828.3 to 869.1 ms; seed 5 from 2,996.3 to 1,330.3 ms. Complete plant, resource and diagnostic outputs matched exactly in each comparison. These approximately 2.10× and 2.25× results describe those uniform workloads, not scene-ray tracing or every runtime. JSON state at step 300 occupied 2.17 and 3.16 MB; serialized size is not retained heap memory.

Independent comparisons reproduced the previous default architecture, geometry and complete funded results exactly through step 300 for juniper, lemon and bean, seeds 1 and 5. A mixed-foliage, probability-0.5, quota-bypass continuation also matched exactly from step 150 to its capacity stop at 167. Its requested 30-step horizon was censored; it did not reach step 180.

### Larger caller-selected budgets

`ModelLimits` now separates the unchanged default budget from caller-selected positive safe integers. Larger budgets change permitted work, not node scale, foliage, branching or rates. They are copied into plant state and survive JSON continuation. The 1,000-step per-call bound remains, and stopped plants are not automatically revived. This changes the public creation contract; existing callers that omit limits retain the previous result.

A pilot with the same original juniper programs and uniform funded conditions selected 12,000 nodes, 1,200 axes and 600 total steps. Neither seed reached the requested step 600:

| Seed | Actual node-cap step | Nodes / axes | Stem height | Stem spread X × Y |
| --- | ---: | ---: | ---: | ---: |
| 1 | 554 | 12,000 / 855 | 175.86 mm | 158.04 × 129.58 mm |
| 5 | 517 | 12,000 / 854 | 182.50 mm | 120.93 × 161.16 mm |

Both passed the former node and axis ceilings with literal nodes and buds intact. All daily per-axis resource ledgers closed within the relative numerical tolerance; maximum absolute discrepancies were 6.98e-10 and 3.49e-10 uR. No branch mortality, self-shading or new developmental law was added to these uniform runs. A fourfold node budget produced only roughly five to six additional centimeters of height under these programs; that does not by itself validate or refute their dense ramification.

All 396 repository tests, TypeScript and changed-source lint passed. Six custom-budget contracts passed from an independently installed tarball. The saved mixed-foliage browser export still resumed from step 150 to 151 with exact topology/nonnumeric state and at most 1.14e-13 numerical difference against fresh replay across runtimes. The live app's default funded seed-1 juniper at step 300 retained 111 axes, 1,202 nodes and 103.3 mm stem height. The app still uses the original default envelope; the larger pilot is headless evidence. Next, make larger specimens inspectable without requiring one DOM element for every leaf face, preserving the full simulation object separately from rendering.


## Larger specimens in the live viewer — October 2, 2026

The young-plant study now offers an explicit selected-seed run through step 600 with a 12,000-node / 1,200-axis budget. The original eight-seed, 300-step study remains the default. Both modes use the same package and conditions. Custom runs send each snapshot once, retain earlier stages for inspection, and restart when the seed or growth conditions change. Exports include the selected limits in both settings and plant state. Requested stages beyond a computational stop display the actual stopped step.

Rendering switches from individual SVG elements to canvas above 4,000 projected shapes. Projection, depth order, camera, colors, line widths and every organ face are retained; this changes presentation, not simulation detail. Each larger juniper fixture projects 12,000 stems and 144,000 leaf faces. The extended timeline constructs stem geometry directly without generating unused foliage meshes. Canvas backing follows the displayed size and device pixel ratio. Small specimens retain SVG. Canvas antialiasing may differ, and serializing the outer SVG alone would not capture its canvas pixels. Plant JSON exports are unaffected.

The actual browser seed-1 funded uniform run reached the same capacity step 554 and 855 axes as the independent headless pilot. Its downloaded plant and resource state matched all nonnumeric fields and topology, with maximum numerical difference 7.28e-12 (maximum scaled difference 8.44e-15). The 37.9 MB pretty-printed export includes 12,000 nodes; this is file size, not heap use. Desktop and 390-pixel mobile checks covered rotation, top view, skeleton, axis selection, shared time scale, earlier stages, return to the eight-seed study and lemon rendering. The mobile page had no horizontal overflow.

All 404 repository tests, TypeScript and changed-source lint passed. This makes the larger numerical experiment inspectable. It adds no mortality, developmental succession or evidence that the 18 cm plants predict the form of a mature bush. Comparison with identified, similarly sized natural juveniles remains necessary.


## Natural juvenile photo review — October 2, 2026

The larger viewer made physical stage a material comparison constraint: the two extended juniper runs are only about 18 cm tall. A bounded search found useful field photographs, but no inspectable, undamaged whole plant with both a reliable 10–30 cm measurement and a developmental history. These records improve the qualitative reference set without supplying a growth-rate or branching-law calibration.

The following observer-published iNaturalist records identify the subject as *Juniperus californica*, mark it as wild, and have research-grade identification status. That status concerns the observation workflow; it does not establish measured age, height, or absence of past damage. Record metadata and the named original photos were independently inspected.

| Reference | Observed features | Limits for the model |
| --- | --- | --- |
| [Jordan Collins, March 9, 2023, observation 150707255](https://www.inaturalist.org/observations/150707255), photos 259920637 and 259920653 | Close view shows pointed, exposed leaves alongside compact scale-covered lateral sprays on connected shoots. The wider view shows an ascending, irregular young-looking plant. | The observer describes juvenile growth, but there is no ruler or whole-plant height. A hand in the close view is not a calibrated measure. No initial-apex history is available. |
| [Marianne Guarena, May 3, 2021, observation 77274304](https://www.inaturalist.org/observations/77274304), photo 126370436 | Dense pointed foliage and compact green scale-like sprays coexist; several ascending woody axes are visible through the foliage. The observer describes a young specimen whose foliage changed. | The photograph does not date that change, expose every attachment, or establish which visible axis is the original leader. Height and disturbance history are unknown. |
| [Ken-ichi Ueda, November 21, 2020, observation 65370136](https://www.inaturalist.org/observations/65370136), photo 105202140 | Broad lower crown with multiple ascending tips in dry grassland; the observer regarded it as a possible seedling. | No scale object, germination record or exposed root collar. The visible outline cannot determine whether lower axes arose basally or from a hidden main stem. |

Pointed leaves alone do not distinguish seedling heteroblasty from whip/ordinary-shoot dimorphism. Oregon State describes [seedling awls of 5–10 mm](https://landscapeplants.oregonstate.edu/plants/juniperus-californica), while the previously inspected Prigge–Gibson treatment distinguishes longer whip leaves from ordinary scales. The new photographs support coexistence of different leaf forms; their observer captions do not resolve the developmental mechanism or justify a height-triggered transition. In particular, neither an all-awl default for every 18 cm plant nor automatic loss of the leader follows from these images.

Keep the original shoot-form profile and the optional persistent seedling/mixed-cohort experiments distinct. The package already represents those alternatives. Do not add terminal death, basal sprouting, or low-branch renewal merely to match these single-view outlines. The next comparison should declare the intended physical size, then record visible architecture separately from hidden topology and inferred history. A repeated, scaled observation would be needed to evaluate axis succession or a transition schedule.

The photographs are linked, not copied into the repository or app. Collins and Guarena photos carry CC BY-NC attribution; Ueda's observation metadata is CC0 but its photo is CC BY. Those licenses are not interchangeable. No new engine or species parameter was chosen from this research.
# First foliage-turnover horizon — October 2, 2026

A fresh original-profile juniper, seed 1, continued beyond the earlier 12,000-node stops. It retained the preceding uniform resource coefficients, initial mobile reserve of 100 uR, quota enforcement and funded wood (support ratio 600, maximum radius increment 0.01 mm/step). Creation limits were 750 steps, 80,000 nodes and 8,000 axes, with a separate ten-minute execution budget. Every leaf and bud received full exposure; water and temperature factors were 1. This is an abundant-input control, not the previously tested scene-interception treatment.

| Actual step | Nodes | Axes | Live modeled leaves | Nodes with shed foliage | Stem height |
| --- | ---: | ---: | ---: | ---: | ---: |
| 300 | 1,202 | 111 | 3,606 | 0 | 103.27 mm |
| 600 | 17,320 | 1,195 | 51,960 | 0 | 193.14 mm |
| 649 | 25,061 | 1,705 | 75,183 | 0 | 212.83 mm |
| 650 | 25,248 | 1,721 | 75,741 | 1 | 212.83 mm |
| 700 | 36,290 | 2,400 | 108,831 | 13 | 231.49 mm |

The original node shed its three leaves at step 650, exactly its prescribed lifespan. Its stem persisted and its radius increased from 4.83008 to 4.84008 mm. Resource inputs sample day-start geometry: those leaves contribute to step 650 income, then disappear from step 651 input. Shedding is recorded in node state; it does not currently create a separate event or imply branch death.

At step 700, assimilation was 21,806.22 uR versus 664.55 maintenance and 922.88 construction. Cumulative unpaid maintenance remained zero. These coefficients leave substantial surplus; the result does not calibrate carbon physiology. Only 39 leaves had been lost by this point, because almost all represented foliage was younger than the fixed retention threshold. This short post-turnover window cannot establish whether an older canopy reaches a balance, nor whether the retention value is appropriate for California juniper.

The run separates a verified mechanism from an unresolved biological question: chronological leaf loss works while wood persists, but merely waiting for first shedding does not turn the small, densely ramified program into a validated young bush. Full exposure also omits canopy self-shading, which earlier paired experiments showed materially changes growth. Do not fit a mortality rule, reduce lifespan, or interpret excess resource units as measured plant physiology from this control alone.

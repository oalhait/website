# California juniper development: evidence and validation gaps

Checked September 26, 2026. Companion to [the plant-genesis learnings](plant-genesis-learnings.md). Target: unwired, unpruned *Juniperus californica* beginning from a minimal seedling.

**This search did not establish a calibrated juvenile reference set.** It found a size-described seedling account, organ-scale botanical descriptions, identified photographs and adult field measurements. None supplies repeated measurements of juvenile branching, bud fate or first-fork development. These sources can constrain experiments; they cannot validate our developmental coefficients.

## Evidence cards

### 1. Prigge & Gibson: ordinary shoots and whip shoots

[UCLA/Santa Monica flora account, one-page PDF](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf), by B. A. Prigge and A. C. Gibson.

The authors distinguish densely branched ordinary shoots with internodes shorter than their scale leaves from rapidly extending whip shoots whose longer internodes can leave stem exposed. They describe new shoot units under 25 mm long and ordinary scale leaves 1–3 mm long; whip leaves are awl-shaped and 2.5–4 mm long. This is organ-scale morphology, not an age-labeled seedling series. The local account also notes only one remaining male individual at its historical Agoura Hills locality.

**Constrains:** separate shoot roles and relative internode spacing. A simulated segment several centimetres long must not silently stand for one scale-leaf node.

**Does not constrain:** juvenile proportions of those roles, role transitions, bud-break probability, lifetime node limits, terminal cessation or first-fork timing. The account describes three leaves per node; this is not evidence that three branches develop at each node.

### 2. USFS FEIS: establishment and disturbance limits

[Cope, 1992, California juniper species review](https://research.fs.usda.gov/feis/species-reviews/juncal), especially Botanical Description, Seasonal Development, Regeneration Processes and Fire Adaptations.

The review describes seedlings below 30 cm as shade-dependent, in contrast with mature plants. It identifies seed-based regeneration and nonsprouting, fire-sensitive behavior. Its 5–10 cm/year height increment and 1–5 mm/year diameter increment concern dominant trees; the underlying citation is a general pinyon-juniper silviculture chapter, not a longitudinal California-juniper seedling dataset. Its photographs illustrate habitat, cones and a dead burned plant, not juvenile architecture.

**Constrains:** do not infer root-crown resprouting from multistemmed adults. Separate establishment conditions from mature-plant preferences.

**Does not constrain:** a numerical light optimum, juvenile growth rate, basal branch initiation or shoot succession. The reported shade association does not isolate light from moisture and temperature effects.

### 3. Jan Emming: a seedling with stated size and approximate age

[PlantFiles species discussion](https://davesgarden.com/guides/pf/go/57548), March 2015 contribution attributed to Jan Emming and posted by Kell; [gallery containing the seedling captions](https://davesgarden.com/guides/pf/showimage/235597).

The reproduced grower account identifies a spontaneously established California juniper beside a *Ferocactus rectispinus* at Destination:Forever Ranch and Gardens in Arizona. It reports a height of four inches, about 10 cm, and an age of several years. The cactus planting date is 2010; that is **not** a known germination date for the juniper. The gallery credits the photographs to Emming.

**Evidence quality:** attributed firsthand observation republished by another member, not a measured cohort or independently verified identification. The account supplies the size; no dimensions or branching counts were extracted from the photograph in this review.

**Constrains:** a useful candidate juvenile reference and a warning against assigning chronological age from height alone.

**Does not constrain:** normal growth rate, first-fork age or architecture distributions. Cultivated surroundings and a harsh microsite limit generalization. Obtain the original record and identification before treating it as calibration data.

### 4. C. J. Earle: identified field and organ photographs

[Gymnosperm Database, California juniper photo account](https://www.conifers.org/cu/Juniperus_californica.php).

The photographer's captions identify a small tree in the northern Santa Rosa Mountains (March 8, 2002), trees at Box Canyon (March 8, 2012), a twig/cone image with a millimetre scale (January 17, 2014), and juvenile foliage on a tree at Rancho Santa Ana Botanic Garden (April 13, 2004).

**Constrains:** these are traceable reference candidates with location/date metadata; the twig image can support organ-scale work after its ruler and projection are inspected.

**Does not constrain:** the small tree's age or height; “small” is not a developmental stage. Juvenile foliage on a garden tree does not establish that the entire plant is juvenile. This pass verified the captions, not image-derived measurements. No geometry was fitted to these photographs.

### 5. Bolsinger: measured woodland structure, not seedling ontogeny

[California's western juniper and pinyon-juniper woodlands, PNW-RB-166, 1989](https://research.fs.usda.gov/download/treesearch/22527.pdf), especially printed p. 7, PDF page 12.

This statewide field inventory distinguishes California juniper's crooked, forked, often multiple-stem structure from western juniper's frequently straighter, single-stem form. Its measurement method uses root-collar diameter because conventional main-bole volume methods are unsuitable for these bushlike trees. The inventory sampled woodland structure in 1981–84.

**Constrains:** mature structural comparisons should include basal stems and branch hierarchy, rather than only height or a central trunk silhouette.

**Does not constrain:** how those stems formed, whether terminal buds ceased, or juvenile node spacing. Measurements and photographs for western juniper or pinyon in the same report must not be relabeled California juniper.

### 6. Oregon State: foliage stages and a phyllotaxy cross-check

[Oregon State University Landscape Plants, California juniper](https://landscapeplants.oregonstate.edu/plants/juniperus-californica).

The horticultural account describes spreading-to-ascending branches, a rounded crown and adult scale leaves in pairs or whorls of three. Seedling leaves are described as awl-like and 5–10 mm long. Its adult habit photographs lack a stated age or measurement scale.

**Constrains:** adult foliage cannot serve as a complete seedling template. Node arrangement needs an explicit representation if the model claims to simulate individual nodes.

**Does not constrain:** which arrangement dominates at each juvenile stage or how many associated buds grow. FEIS mentions pairs; Prigge & Gibson describe threes locally; OSU permits both. Preserve that uncertainty rather than choosing one account as a universal branching law.

## What these sources justify building

Distinct extension and compact foliage-bearing shoot roles have direct morphological support. Explicit bud states, finite branching opportunities, gradual elongation and shoot succession are useful **candidate mechanisms**, but their California-juniper transition rules remain hypotheses. Correlated curvature is a geometry mechanism, not evidence of a particular developmental cause. Neither adult forks nor bonsai appearance proves routine terminal abortion in undamaged juveniles.

Keep simulation intervals separate from years. Keep aggregate segments separate from botanical internodes unless lengths and node counts are calibrated. Mark every numerical coefficient as measured, transferred from another species, or assumed; current developmental defaults belong in the last category.

## Ensemble acceptance rubric

1. **Reproducibility:** freeze profile version, environment history, seed range and evaluation stages. Run the same seeds at each stage; report all seeds, including stalled or sparse individuals. This is an engineering check, not biological validation.
2. **Inspectable development:** each axis must have an origin and a recorded sequence of extension, bud decisions and any succession. Established wood must not be reshaped to match an adult outline. Explain forks through recorded events.
3. **Comparable views:** use the same physical scale and at least two orthogonal views, with skeleton and foliage separate. Report height, spread, total axis length, branch-order distribution, first-fork height, basal-stem count, internode or aggregate-segment lengths, and terminal-to-lateral extension ratios. Expose the unit represented by each segment.
4. **Evidence matching:** compare individuals at documented size and developmental stage, not an invented age. Unscaled adult photos may support qualitative habit comparisons only. The current cards provide no defensible numeric pass range for juvenile branching metrics.
5. **Environmental response:** paired runs may test proposed light/water mechanisms using the same seeds. Changes must follow declared rules. Passing that test proves sensitivity and consistency, not that the response matches California juniper physiology.
6. **Biological acceptance remains pending:** obtain identified, unwired seedlings photographed with a ruler in two views and repeated over growth periods. Record provenance, dates, light/water context, nodes, shoot roles and individual bud outcomes. Use a separate held-out set before claiming species fidelity. Do not select only the individuals whose silhouettes match a preferred bonsai form.


## Shoot renewal checkpoint: September 27, 2026

The approved branch experiment now supports successive growth units. The evidence supports separating anatomical structure from growth timing, but does **not** establish the renewal rules used in this experiment.

- [Prigge & Gibson’s California juniper account](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf) distinguishes compact ordinary shoots from rapidly extending whip shoots. It gives organ dimensions and describes new winter shoots bearing cones. It does not provide longitudinal vegetative observations, terminal resumption rates, or a count of vegetative growth cycles per year. Reproductive timing cannot calibrate our vegetative renewal schedule.
- [Helios Plant Architecture](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html), especially `max_nodes` / `max_nodes_per_season`, separates a shoot’s lifetime limit from additional extension in later seasons. Bud timing, release probability and dormancy are separate concerns. That is architectural inspiration, not a California juniper parameter source. The current documentation also contradicts itself about the polarity of `growth_requires_dormancy` between the parameter table and insertion-angle prose; do not copy that flag’s behavior without checking its implementation.

Implementation choice: keep the approved first 200 intervals, then prescribe two renewal windows. Resting terminals may resume on their existing axes, preserving all prior geometry. Inactive terminals can be reconsidered next window. Lateral opportunities retain their original one-time fate rule. New node ranges and probabilities are explicitly experimental; no calendar duration, winter requirement, mortality, or species calibration is inferred.

The fixed seed cohort should expose failure rather than select pleasing individuals. All eight seeds hit a trial 640-axis safety ceiling by interval 400, making their shoot counts artificially identical. Raising the ceiling to 1,600 yielded 673–1,024 axes without saturation. This is evidence that the comparison needed more computational headroom, not evidence that those densities are natural. Without resource competition, shading, or mortality, the model has no biological mechanism to regulate that density.

The next evidence need is repeated observations of identified ordinary and whip shoots: where extension resumes, how long pauses last, whether old lateral opportunities remain viable, and how retained foliage relates to subsequent growth. A mature photograph alone cannot resolve those mechanisms.

## Shoot-proportion comparison (2026-09-27)

The [reference comparison](http://localhost:3000/experiments/tree-playground/branch-study/resources/reference) compares the version-2 resource fixture with Omar's supplied branch photograph. The two generated views use identical scale and orthogonal projections; the photograph is independently fitted. No 3D dimensions or insertion angles were digitized from its tilted ruler and occluded junctions. This is a morphology audit, not a time-series calibration.

### Measure the output, not the settings

The [Helios architecture documentation, “Measuring What the Model Actually Built”](https://plantsimulationlab.github.io/Helios/_plant_architecture_doc.html) distinguishes organ dimensions delivered by the geometry from the distributions requested in parameters. Its adjacent reconstruction section also separates prescribed existing geometry from the parameters governing subsequent growth. That distinction applies directly to our supplied support and initial laterals.

`measureResourceShoots` measures internodes from 3D endpoints, sums their centerline lengths, and measures child insertion relative to the local parent internode. It keeps current lengths distinct from targets and counts initiated versus mature nodes. It does not infer biological age from those measurements. Zero-length organs retain identity and do not supply a fictitious insertion angle.

Full light at day 96, all eight seeds, engine checkpoint `b66160c`:

| Delivered quantity | Extension axes (16) | Compact axes (48) |
| --- | --- | --- |
| Centerline length | 20.70–23.77 mm | 7.60–8.99 mm |
| Internode length | 1.80–2.59 mm | 0.55–0.85 mm |
| Insertion angle at parent | 53.13–53.26° (supplied fixture) | 35.71–37.87° |
| Length relative to parent | 60.9–69.9% | 32.7–43.4% |
| Completed node count | 10 | 12 |
| Direct children | 3 | 0 |

The compact-angle cluster follows the fixed 0.8 parent-direction / 0.6 radial-direction blend, with a small perturbation in the first internode. It is not evidence that natural laterals cluster near 37°. The narrow length distribution follows twelve similarly distributed internodes. More seeds cannot add architectural alternatives absent from these rules.

### What constrains the next revision

Re-read the [Prigge & Gibson species account](https://www.smmflowers.org/mobile/ANF-descriptions/Juniperus_californica_UCLA_SantaMonicas.pdf), especially its separation of ordinary and whip shoots. The supplied photo qualitatively supports a hierarchy of wood, branched green shoots and unequal short laterals, but hidden junctions prevent a complete topology reconstruction. Both current roles use one scale-leaf shape; neither the role name nor a length inside a flora range establishes a correct shoot identity.

Do not compare bare-stem diameter with the flora's foliage-bearing shoot width. Do not treat a modeled axis as a measured annual shoot unit without identifying boundaries. Leaf overlap is also not a universal numeric target: Prigge & Gibson describe slight overlap along a vertical row, while the Adams description reproduced by the [Gymnosperm Database](https://www.conifers.org/cu/Juniperus_californica.php) allows none or slight overlap. That page's identified twig photograph is useful provenance; its captions alone do not supply dimensional measurements.

**Decision:** leave the engine's version-2 trajectory intact during this comparison. The next experimental change should decouple shoot identity from branch generation and test explicit continuation/child-role transitions on a small spray. Compare the resulting lateral-length and insertion-angle distributions, not just the outline. Keep rates, branching opportunities and transition probabilities marked as assumptions. Repeated identified shoot observations are still needed to choose among developmental explanations; increasing generations until the photograph looks dense would repeat the interval-400 failure.


### Long-horizon and quarter-turn diagnosis (2026-09-27)

The resource horizon now permits 300 model days without changing version-2 growth behavior. For seed 1 under full light, days 96, 150 and 300 each retain nine axes, 95 nodes and 127.87798 mm of centerline including supplied wood. Reserves rise from 33.19827 to 80.73713 to 212.78950 mg C. All eight full-light seeds retain exactly the same segment geometry from day 96 through 300. These tests establish a structural plateau, not sustained plant growth. Seed 7's upper-shade treatment eventually completes all nine axes by day 300; the earlier plateau result must not be generalized to every treatment.

The quarter-turn cluster has a specific geometric cause. The supplied extension directions are almost in the XY plane, while both retain positive X components. Rotation about X takes their large Y separation into viewing depth at 90°, so their projections overlap the support and each other. Laterals add depth, but the seed-1 day-96 whole-fixture centerline spans are still 37.38 mm in Y versus 12.36 mm in Z. A 45° view and bare structure expose this effect. Changing the camera does not repair the branching program, and overlapping projections do not by themselves prove a physical intersection. No collision or spatial-competition solver is present.

The reference viewer now exposes continuous rotation plus a structural/reserve comparison at all three horizons. The light-trial viewer also permits days 150 and 300. Completed organs remain funded and foliage persists indefinitely under the present rules; there is no renewal, leaf turnover, storage ceiling or root allocation. The reserve rise is therefore a limitation to make visible, not a calibrated prediction or a reason to multiply branches. Next work should test continuation and child-role transitions alongside an explicit 3D orientation policy on a small spray, keeping those assumptions separate from the initial fixture and from display projection.

# Modeling a living tree: a juniper-first research guide

Research date: September 13, 2026. Scope: reading recommendations, evidence, and a proposed research direction. This document does not implement a growth simulator or identify the juniper in our reference photographs.

## The central finding

The field we want is **functional–structural plant modeling**, usually abbreviated FSPM. It connects the arrangement of a plant's organs with processes such as resource capture and growth. Architecture influences the conditions experienced by those organs; their subsequent development changes the architecture. This is an established research area, although integrating processes and generalizing across species remain substantial challenges. [Louarn and Song, 2020](https://academic.oup.com/aob/article/126/4/501/5877839)

Our distinction should therefore be **a shape generator versus a developmental model**, rather than algorithms versus nature. Both are algorithmic. The question is whether the rules describe how a plant develops, and whether observations can contradict them.

For this project, I recommend a modest initial claim: a model of the shoot architecture of one identified juniper cultivar, with explicit developmental history and a few measurable environmental responses. Calling it a complete biological simulation would set the wrong expectations. Conversely, making another attractive silhouette would not resolve the problem we have discovered.

The reading sequence below moves from observing trees, to describing their structure, to implementing development, to checking it against specimens. The proposed software and observation protocol are my synthesis, not findings established by any single paper.

## Start with these six readings

### 1. Peter A. Thomas — Trees: Their Natural History, second edition (2014)

**Best first book for learning to look at trees.** Read chapters 6 and 7 on growth and shape, then chapter 3 on trunks and branches and chapter 4 on roots. The publisher's contents also identify a later chapter on age, damage, and death. [Cambridge contents and publication details](https://assets.cambridge.org/97805211/33586/frontmatter/9780521133586_frontmatter.pdf)

Use it to build an observational vocabulary before selecting equations. Keep a photograph or actual branch beside the book and ask what each visible feature records. A branch junction, an extending shoot, and an old woody segment should stop looking like interchangeable pieces of a drawing.

**Access and level:** published book; library or purchased access for the full text. I checked the publisher's preview and contents, not the complete book. This is an introductory reading recommendation, not a source for numerical juniper parameters.

### 2. Daniel Barthélémy and Yves Caraglio — Plant Architecture (2007)

**The most important conceptual paper for the object model.** Architectural analysis separates a plant's developmental organization from its variable expression under environmental constraints. Especially useful are axis differentiation, growth units, and the distinction between chronological age and the developmental character of a meristem. Two recently formed shoots need not have equivalent roles or futures. [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/)

Read the sections on growth, branching, physiological age, and reiteration. Reiteration describes duplication of an architectural unit or part of it; it offers a richer vocabulary for complex crowns than indefinitely repeating the same fork.

**Bring back:** a labeled sketch separating successive extensions along an axis from lateral axes. **Limit:** this is a general botanical framework, not a measured Chinese-juniper growth recipe. **Access and level:** open-access review; terminology-heavy, best read with its diagrams. Direct retrieval was intermittent; the publisher abstract and indexed full-text sections were available.

### 3. Jari Perttunen and colleagues — LIGNUM: A Tree Model Based on Simple Structural Units (1996)

**The closest foundational match to “a tree object that grows.”** LIGNUM represents segments, branching points, and buds, coupling structure to resource production and use. Its original application uses annual steps and Scots pine; roots are aggregated rather than resolved into a detailed branching system. [Publication record](https://researchportal.helsinki.fi/en/publications/lignum-a-tree-model-based-on-simple-structural-units), [institutional PDF](https://aaltodoc.aalto.fi/server/api/core/bitstreams/61f04bc6-fc8f-4cc4-984f-30751f659d64/content)

Read the structural units first, then the growth and allocation calculations. My recommendation is to borrow the separation of units and processes before borrowing formulas. For our first prototype, an explicitly approximate resource budget would be more inspectable than a large physiology implementation with unmeasured constants.

**Bring back:** a diagram showing what stores state and what creates new state. **Limit:** pine parameters and its annual resolution do not automatically apply to juniper or bonsai interventions. **Access and level:** mathematical research paper; public repository copy indexed, although direct PDF retrieval failed during this pass.

### 4. Wojciech Pałubicki and colleagues — Self-organizing Tree Models for Image Synthesis (2009)

**The strongest practical bridge to the interactive workbench.** The model combines bud placement and developmental organization with competition for light or space and internal allocation rules. It supports pruning and bending. Crucially for our earlier attempts, its discussion identifies weaknesses in both repetitive recursive structures and unconstrained competition-based branching. [Author page and paper](https://wp.faculty.wmi.amu.edu.pl/Self.html)

Start with the model overview and figures comparing branching control, then read bud fate and shoot formation. This gives us a concrete candidate baseline for experiments, rather than another arbitrary noise function.

**Bring back:** predictions about how changing terminal-versus-lateral growth priority changes a crown. **Limit:** its goal is convincing image synthesis. Its successful pictures do not establish cultivar-specific physiology. **Access and level:** freely readable author PDF; approachable for a programmer comfortable with vectors and graph traversal.

### 5. Flora of China — Juniperus chinensis

**The anatomical reference that should constrain our foliage.** The treatment describes both needlelike and scalelike leaves, including needlelike leaves on adult plants. Scale leaves are closely appressed and arranged in opposite pairs with successive pairs rotated; needlelike leaves may occur in pairs or whorls of three. It also describes variation from pyramidal crowns to broad, irregular forms. [Species treatment](https://efloras.org/florataxon.aspx?flora_id=2&taxon_id=210000896)

Use the description and linked illustration as a close-up checklist. The leaf arrangement should remain recognizable before we add painterly texture. In particular, a single whole-tree switch from “young needles” to “old scales” would be too restrictive for this target.

**Bring back:** a specimen-backed foliage sheet with scale, arrangement, and shoot attachment. **Limit:** a flora describes morphology and identification characters, not activation probabilities or growth rates. Its taxonomic treatment is also not a cultivar catalog. **Access and level:** free, short, technical botanical description; indexed text was available but direct loading failed.

### 6. Barbara Beikircher and Stefan Mayr — The Hydraulic Architecture of Juniperus communis: Shrubs and Trees Compared (2008)

**The most directly relevant juniper architecture study found in this pass.** The authors compare shrub and tree forms growing together. They describe different axis organizations and measure terminal versus lateral extension as well as hydraulic traits. The form measurements used three shrubs and three trees, so the reported ratios should not become universal defaults. [Full paper](https://onlinelibrary.wiley.com/doi/full/10.1111/j.1365-3040.2008.01860.x)

Read the growth-form methods, Table 1, and Figure 3 before the hydraulic equations. It demonstrates that “juniper” does not imply one branching hierarchy, even within a species. However, the comparison is not an experiment establishing why the two forms developed differently.

**Bring back:** a measurement protocol for axis hierarchy. **Limit:** this is J. communis at one Austrian site, not the scale-foliaged Chinese juniper we might select. **Access and level:** free full text; moderate botanical and physiological detail.

## The deeper shelf

These are targeted follow-ups, not prerequisites to beginning observation.

### Development and representations

**Przemyslaw Prusinkiewicz and Aristid Lindenmayer, The Algorithmic Beauty of Plants (1990).** Read chapters 1, 2, and 6 for L-systems, tree representations, and development through time. An L-system is a language for expressing rules; it need not mean a self-similar decorative fractal. I would use the book to understand implementation choices, while sourcing the rules themselves from botany and measurements. [Official free book](https://algorithmicbotany.org/papers/abop/abop.pdf). The publication date is 1990; the electronic edition is later. Mathematical but illustrated; full PDF available.

**Jean-François Barczi and colleagues, AmapSim (2008).** This simulator models virtual bud activity with stochastic processes and tracks a differentiation state called physiological age. Geometry is a separate part of the representation, and external functional processes can be connected. It is a useful example of extending across plant architectures without treating every branch as the same recursive object. [Abstract and full-text links](https://pubmed.ncbi.nlm.nih.gov/17766310/). Read for state transitions and model boundaries, not as a ready-made juniper library. Technical; abstract and indexed model sections consulted, direct PMC access intermittent.

**Frédéric Boudon and colleagues, L-Py (2012).** The paper presents Python-based L-systems and integration with multiscale tree graphs and PlantGL. This is a sensible learning environment for separating botanical experiments from our browser renderer. [Full paper](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2012.00076/full), [official documentation](https://lpy.readthedocs.io/en/latest/). I recommend a small standalone experiment before choosing it as a dependency. The existence of the framework does not supply a juniper model, and installation, licensing, and runtime suitability would need a separate evaluation. Full paper and documentation inspected; implementation-oriented.

**Adam Runions, Brendan Lane, and Przemyslaw Prusinkiewicz, Modeling Trees with a Space Colonization Algorithm (2007).** This short paper grows branching structures in relation to attraction points in space and gives intuitive shape controls. It is useful as a comparison baseline: how much plausible geometry can spatial competition alone provide? [Author-hosted PDF](https://algorithmicbotany.org/papers/colonization.egwnp2007.pdf). For our goal, I would not make a prescribed crown envelope the biological explanation of that crown. Read alongside the 2009 paper above. Freely readable; compact and practical.

### Actual measurements and evidence against our assumptions

**Edward F. Gilman and Michael E. Kane, Growth Dynamics following Planting of Cultivars of Juniperus chinensis (1991).** The study measures root and shoot development during three years after planting nursery stock into the landscape. Its changing root/shoot relationships argue against assuming a permanently fixed proportion between the visible crown and the root system. [University abstract](https://hos.ifas.ufl.edu/woody/abstracts/efg/EFG9102.shtm), [publisher record](https://doi.org/10.21273/JASHS.116.4.637). Treat names as those used in the historical study; confirm identification before transferring its observations. These are establishment observations, not bonsai-container parameters or detailed bud phenology. Indexed university abstract and publisher PDF excerpt consulted; direct full-text retrieval failed.

**Cynthia Webster and colleagues, Comparative Analysis of Differential Gene Expression Indicates Divergence in Ontogenetic Strategies of Leaves in Two Conifer Genera (2022).** Start with Figure 1 and the anatomical comparison. J. flaccida provides a concrete example of needlelike juvenile and compact scalelike adult foliage; the paper also compares a pine. [Full paper](https://onlinelibrary.wiley.com/doi/full/10.1002/ece3.8611). It helps us distinguish a developmental change in organ identity from a cosmetic leaf texture swap. It does not establish a stress-to-leaf-form rule for our cultivar. Free full text; the molecular analysis can wait.

**Risto Sievänen and colleagues, A Study of Crown Development Mechanisms Using a Shoot-based Tree Model and Segmented Terrestrial Laser Scanning Data (2018).** The authors compare alternative growth rules in LIGNUM against measured Scots-pine structures, assessing crown organization as well as whole-tree dimensions. Local crown density affected which formulations fit best. [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6110348/). This is the clearest example here of testing a mechanism against observations rather than selecting its prettiest output. Borrow the comparison strategy, not the fitted pine behavior. Free full text was available during this pass, with intermittent PMC access.

**Edwin R. Lawson, Eastern Redcedar, Silvics of North America (1990).** This Forest Service chapter describes J. virginiana across environments, including roots, competition, and variation in form. It is useful background for thinking beyond a studio-isolated tree. [Official chapter](https://research.fs.usda.gov/silvics/eastern-redcedar). Use it to generate environmental questions, not to transfer forest height-age tables to a potted Chinese juniper. Free and relatively accessible; full chapter consulted. Despite the common name, this is a Juniperus species.

### Branch regulation and curvature

**Michael G. Mason and colleagues, Sugar Demand, Not Auxin, Is the Initial Regulator of Apical Dominance (2014).** Experiments in pea examine the early release of lateral buds after removal of the shoot tip and implicate sugar availability. [Paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4000805/). The reason to read it is to resist treating “apical dominance” as one magic angle or a single settled hormonal rule. It is not evidence that the same timing or coefficients work in woody junipers. Open-access; indexed methods and conclusions consulted. Detailed physiology, optional for the first prototype.

**Renaud Bastien, Tomas Bohr, Bruno Moulia, and Stéphane Douady, Unifying Model of Shoot Gravitropism Reveals Proprioception as a Central Feature of Posture Control in Plants (2013).** Their experiments across 11 angiosperms support a model combining response to gravity with regulation of local curvature. [Abstract, figures, and full-text links](https://pubmed.ncbi.nlm.nih.gov/23236182/). This provides a useful research direction for growing-shoot orientation, rather than adding waves along an already complete branch. It does not validate a mature juniper wood-bending or wire-retention model. Open-access paper; abstract and figure descriptions consulted. Save the equations for the mechanics phase.

## What I would change about our modeling approach

### Give the object a history before asking for a style

The current [tree model](../../../src/components/bonsai/tree-model.ts) stores branch relationships, dimensions, optional paths, foliage profiles, and styling state. Its `grow` command increases age, radius, and existing foliage; it does not create new shoots. The [five studies](../../../src/components/bonsai/juniper-studies.ts) combine authored major forms with seeded detail. Those are useful rendering and editing prototypes, but their age values are labels rather than simulated histories.

My proposed next research prototype would retain the renderer and introduce a separate developmental state. A drawing would be a view of that state. It should be possible to inspect a branch and learn when it appeared, which growing point produced it, and which rule governed its latest extension.

```mermaid
flowchart LR
    A[Identified plant profile] --> D[Development step]
    B[Existing organs and history] --> D
    C[Season and local environment] --> D
    D --> E[New state and recorded events]
    E --> B
    E --> F[Geometry and foliage rendering]
    E --> G[Measurements for comparison]
```

This diagram is a proposed software boundary. It does not imply that a single “development step” explains every biological process.

### Start with explicit entities, not hundreds of controls

For the first experiment, I would distinguish the following information. The table is a proposed minimal schema, not a taxonomically complete plant ontology.

| Entity | Information to retain | Question it lets us ask |
| --- | --- | --- |
| Specimen | Taxon, cultivar if known, propagation origin, initial condition, profile version | What population is this intended to represent? |
| Growing point | Position, orientation, developmental state, active/dormant/dead status | What can produce growth next? |
| Shoot cohort | Birth interval, parent, node sequence, extension measurements | What was produced during this period? |
| Axis | Continuation relationships, lateral attachments, role or developmental category | Is this a continuing leader or a lateral system? |
| Woody segment | Dimensions, age, living status, geometry | What persists and thickens? |
| Foliage cohort | Supporting shoot, form, age, area estimate | Where is the photosynthetic surface? |
| Environment | Light estimate, temperature/season, water and root-space assumptions | Under what conditions did growth occur? |
| Event | Time, affected organs, action or transition, rule version | Why did the state change? |

An axis category should not be automatically identical to graph depth. Similarly, the age of a segment, the age of the specimen, and a developmental category should remain separate fields. This is my implementation interpretation of the architectural distinctions in the readings.

I would also keep physical dimensions separate from canvas coordinates. A scale leaf should not become a large needle because the tree is zoomed out. Rendering can replace detailed organs with simplified clusters at small sizes while retaining their association with actual shoots.

### Make randomness conditional and reproducible

I propose storing a seed and using variation inside named rules: extension within an observed range, activation among eligible growing points, and variation between individuals. The same initial state, environment history, profile version, and seed should reproduce the same result.

That would let us compare two hypotheses without accidentally changing the specimen at the same time. For example, if crown crowding reduces lateral activation in one version, we could hold everything else fixed and inspect where the histories diverge. We would still need measurements to decide whether that hypothesis describes our juniper.

I would reject a “naturalness” slider as the primary research control. It conceals several unrelated decisions. Research controls should have readable meanings and observable effects, even if the eventual garden interface offers much simpler interactions.

### Keep physiology approximate until evidence earns more complexity

The first simulator could use a deliberately coarse resource budget, an aggregated root compartment, and seasonal growth intervals. These are engineering choices to test, not established juniper constants. I would not simulate individual hormones or hydraulic conduits initially.

Each approximation should say what it cannot predict. An aggregated root model cannot establish how a root bends around a rock. A light-derived vigor score is not a measured photosynthesis rate. A seasonal increment cannot reproduce the within-day response to wiring. Naming those limits allows useful prototypes without confusing visual credibility with predictive validity.

A profile should record each parameter's source, units, applicable conditions, uncertainty, and whether it was measured, borrowed, or selected artistically. Unmeasured constants should remain visible in the workbench. This is how a species library could accumulate knowledge rather than accumulate unexplained presets.

### Treat bonsai formation as a subsequent experiment

I recommend first validating ordinary, untrained growth. Then run recorded pruning, restraint, and container changes against the same initial specimen. That would let us ask whether a plausible starting plant develops differently under a documented intervention history.

The existing bend control can remain useful for interaction design, but it should not be described as a mechanical simulation. A later research unit would need to distinguish immediate deformation, continued development under restraint, and the shape after restraint is removed. None of the juniper sources reviewed here provides a complete calibrated model for those stages.

Likewise, a cascade should initially be an outcome or a target for an intervention experiment, not a biological species setting. We can preserve artistic styling controls while keeping the scientific claim attached to the developmental model and its validation.

## A concrete observation and validation spike

### Establish the target population

Our reference photographs have not established species or cultivar; [the existing biography](juniper-biography.md) already records this. I recommend selecting a labeled, accessible nursery cultivar and retaining photographs of its label, whole habit, junctions, and foliage. The previous Chinese-juniper direction can be a candidate, but it should not silently become an identification.

Keep untrained nursery plants, wild specimens, and finished bonsai in separate reference groups with their provenance. All are useful, but an unknown maintenance history makes a finished bonsai weak evidence for untrained growth. Similarly, a single picturesque wild specimen should not define the typical form of a population.

For a manageable pilot, I would start with approximately 6–10 specimens of the same named cultivar, where access permits. That is a practical starting sample, not a statistically sufficient validation study. Multiple shoots from one plant are repeated observations of that individual, not independent specimens.

### Record repeated observations

Photograph each plant from fixed directions with a scale and consistent camera setup. Mark a small set of recognizable shoots in the records, avoiding physical treatment that alters their growth. Record conditions and any existing maintenance history. Repeat throughout an active growth period and across the seasonal transition if possible.

The first measurement sheet should include:

- New extension length and the interval in which it appeared.
- Terminal versus lateral extension on comparable axes.
- Number and location of visible new lateral shoots.
- Branch orientation, continuation, and approximate branching order.
- Foliage form and its distribution along identified shoots.
- Shading, crowding, and visible loss of foliage or shoots.

Some dormant growing points may not be visible externally. Record “not observed” separately from “absent”; otherwise we would fit a misleading activation rule. Do not infer the original connection between crossing branches from one photograph. Ambiguous topology needs another view or an uncertainty label.

### Compare models using the same observations

I recommend three baselines: our current authored/seeded generator, a simple developmental model with no environmental response, and a developmental model with local competition. Keep the observation set and rendering style constant. Compare a collection of generated specimens rather than one selected favorite.

Reserve whole individuals or later observation intervals for evaluation. Measure distributions of extension, lateral-shoot count, branching hierarchy, crown proportions, and foliage occupancy. Show the bare skeleton, foliage-only view, and rendered tree separately. An attractive surface should not hide a structural failure.

Use ablations to ask what each rule contributes: remove differential terminal growth, remove the local environment response, or disable shoot loss. If a mechanism adds complexity without improving held-out behavior, postpone it. Parameter sensitivity matters as well: a model that looks plausible only at one delicate setting will be difficult to extend.

A static photograph cannot uniquely establish a growth history. Different mechanisms may yield similar final crowns. Repeated observations and responses to known conditions are therefore central to the proposed validation, not optional decoration around a visual assessment.

### Define a useful first result

The first result should be a short developmental sequence of an ordinary juniper shoot system, accompanied by its measured comparisons and uncertain parameters. It need not resemble an exhibition bonsai. Success would mean that its topology, relative extensions, and foliage organization remain plausible over several steps without manually editing the crown into shape.

A reading-and-baseline sprint can start immediately; biological validation cannot be compressed into that sprint. Existing longitudinal data may help, but our own seasonal observations take real time. Keep “the software runs” and “the species behavior is supported” as separate milestones.

## What remains unresolved

This pass did not identify a validated, ready-to-use J. chinensis bonsai growth library. That is a bounded search result, not proof that none exists. The largest gap is a coherent dataset linking cultivar identity, growing-point behavior, shoot extension, foliage state, and maintenance history.

Specific unanswered questions for our selected cultivar include the timing of shoot initiation and extension, persistence of dormant growing points, branch-order differences, foliage transitions, and recovery after interventions. The sources above establish useful concepts and some related observations; they do not collectively provide those coefficients.

I recommend extending to a second species only after the first profile has a documented evaluation. Choose a contrasting architecture to test whether the abstractions hold. If extension requires rewriting the engine, our supposed generality was too narrow; if it requires only recoloring leaves, it was probably too shallow.

## Source and access notes

Links are placed beside the claims and reading recommendations they support. Research articles, author-hosted papers, botanical floras, university repositories, official documentation, and the Forest Service were prioritized. Secondary search results were used for discovery, not as botanical authority. Dates above are bibliographic publication years, not search-engine crawl dates.

Some primary sites returned access errors while their indexed text remained available. Those readings explicitly disclose the material consulted. “Open access” describes the publication's availability, not a guarantee that a particular automated request succeeded. No complete access, cultivar calibration, or software compatibility is implied where it was not verified.

Additional orientation: Louarn and Song's [2020 FSPM review](https://academic.oup.com/aob/article/126/4/501/5877839) is useful after the first six readings for understanding integration and generalization challenges. The proposed library design, pilot sample size, comparison protocol, and sequencing in this document are recommendations for our project, rather than results claimed by that review.

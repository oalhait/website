# Interaction and environmental principles

## Visitor contract

1. Scroll changes time.
2. A tap or click may reveal one nearby memory.
3. Ambient life never demands attention.
4. The visitor cannot harm, optimize, level, or complete the bonsai.
5. Every required idea remains available as a calm linear reading experience.

## Precedent lessons

### The Boat

[The Boat](https://www.sbs.com.au/theboat/) uses prose as the spine and reserves illustration, parallax, sound, and animation for narrative peaks. Its relevance is formal: layered 2D art can create depth while normal scrolling remains legible and reversible.

### Welcome to Pine Point

[Welcome to Pine Point](https://collection.nfb.ca/interactive/welcome_to_pine_point) treats photographs, text, interviews, sound, and video as a personal “liquid book.” Its channeled exploration suggests that tools, photographs, wire, pots, and notes should act as memory evidence rather than menu items.

### Snow Fall

[Snow Fall](https://www.nytimes.com/projects/2012/snow-fall/index.html) demonstrates that multimedia can form spatial pauses around prose while chapter navigation preserves orientation. The bonsai story should therefore remain a valid document beneath the visual stage.

### A Trail Tale

[A Trail Tale](https://www.atrailtale.com/) uses one persistent figure and landscape while weather and time change around it. The useful lesson is environmental continuity; the warning is that an atmospheric canvas still needs a separately composed mobile path.

### BLA BLA

[BLA BLA](https://collection.nfb.ca/interactive/bla_bla_en) uses small expressive responses rather than instrumental game actions. It also demonstrates the risk of specialized runtimes aging out.

### My Grandmother's Lingo

[My Grandmother's Lingo](https://www.sbs.com.au/mygrandmotherslingo/) repeats one interaction whose form embodies its subject. If the bonsai receives a signature interaction, one meaningful gesture repeated across chapters is stronger than a collection of novelty controls.

### Motto

[Motto](https://motto.io/) treats mobile as a separate capability path toward the same narrative result rather than a scaled desktop canvas.

## Ambient-life score

The environment should behave like a musical score with long rests.

### Always possible, rarely simultaneous

- Rain striking pond and eave
- One koi shadow crossing deep water
- Reeds bending under a single wind pass
- Small insects appearing after warmth
- Distant bird silhouettes
- A squirrel entering, foraging, and leaving
- Roof drip continuing after rain
- Sun patch moving slowly across the bench

### Motion budget

- At rest: zero to two noticeable events per minute.
- During prose: no secondary event should cross the reading area.
- At a chapter transition: one authored environmental change may occur.
- After interaction: the world should settle rather than reward the user with more activity.

## Weather grammar

This is the canonical weather vocabulary for the project. Weather is a finite authored family of complete states, not an effects control panel. A particular story structure may use a subset; it should not invent a competing list.

1. Dry workshop heat
2. First rain
3. Sustained rain
4. Storm pressure
5. Clearing mist
6. Wet sunlight
7. Evening blue
8. Moonlit stillness

Each state defines value range, edge softness, reflection behavior, foliage posture, animal presence, ambient sound, and prose contrast. Later real-world weather may select among authored states, but it should not procedurally repaint the story or override chapter meaning.

## Signature-interaction candidates

Only one should survive into an initial interactive build.

### Turn the pot

The visitor drags or taps to rotate the pot a small fixed amount. The unseen side reveals one memory or scar. It maps directly to the real practice of choosing a front.

### Clear the reflection

A short gesture quiets pond distortion and briefly reveals a memory image. It returns automatically to water.

### Follow the wire

The visitor traces one wire path and receives a sentence at the point where resistance was greatest. This risks feeling like a puzzle and requires excellent input design.

### Wipe the workshop window

A single gesture clears condensation to reveal the tree's earlier state. It is emotionally legible but less specific to bonsai practice.

**Turn the pot** currently best satisfies the specificity and accessibility criteria because the gesture is horticulturally real, visually bounded, and relevant at multiple life stages. It remains an unselected hypothesis until the visual thesis and story structure are settled.

## Explicit non-features

- No score, inventory, currency, achievement system, health meter, or unlock map.
- No daily streak or notification pressure.
- No pruning, feeding, watering, or wiring simulator in the story MVP.
- No free-roaming camera.
- No collectible wildlife.
- No live weather dependency.
- No interaction required to access prose.
- No sound before explicit opt-in.

The later personal Tamagotchi or desktop-background idea remains a separate product surface. It should not silently reshape the autobiographical landing page.

## Accessibility contract

- Honor [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) with an art-directed static or dissolve-based version, not a broken animation-disabled page.
- For nonessential motion that starts automatically, lasts longer than five seconds, and runs alongside other content, provide pause, stop, or hide controls as required by [WCAG Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html). This project should adopt the stricter rule of a persistent pause control for all continuing ambience.
- Preserve all content and function at narrow widths consistent with [WCAG Reflow](https://www.w3.org/WAI/WCAG21/Understanding/reflow.html).
- Keep prose and navigation in semantic DOM order.
- Provide keyboard-equivalent interaction and real buttons; do not rely on canvas hit regions alone.
- Keep sound off until enabled and caption or transcribe anything meaningful.
- Convert hover discovery to clearly marked taps on mobile.

## Mobile composition

Mobile is a separately composed portrait edition:

- Shallower sticky stage or chapter illustration rather than a squeezed panoramic garden.
- Same chronology, prose, juniper states, and essential memory triggers.
- Fewer simultaneous depth and weather layers.
- No hover-only discoveries.
- The tree may occupy more of the frame, but scale cues remain visible.

## Performance principles

- Begin with semantic HTML and responsive raster or SVG layers.
- Load the initial hero eagerly and later chapter assets progressively.
- Use compositor-safe transform and opacity for restrained layer motion.
- Do not introduce WebGL until a specific approved visual behavior cannot be produced through layered 2D.
- Make each chapter useful before its ambient layer loads.
- Preserve a static cover image for reduced data, print, sharing, and failure states.

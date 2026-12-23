# Architectural envelope and ride-through checks

## What was wrong

The apparent gaps were not just a backface-culling setting. The previous street kit omitted the foundation, and the roof, outer soffit and end gable were independently placed. A stepped eave could finish at a different elevation from its gable. On two especially tight inside-hairpin lots (866.69–879.94 and 880.025–889.94 m), offsetting the entire deep floor plan along the curved street could fold the back corners. Several specially dressed streets used a front wall and a separate pitched sheet rather than a complete building. The salmon arch had good front dressing but no enclosing townhouse. The five terminal houses, distant blocks and the Incarnazione bridgehouse also needed their own consistent envelope.

## Changes in this build

* Street house: triangulated opaque façade around real openings, four connected reveal faces and an opaque pane or door at the back. The side walls, back, buried foundation, both eaves, underside, gables, ridge and both roof slopes share their boundary coordinates. At sharp bends the in-street frontage remains unchanged; the far part of each plot extends in its midpoint direction.
* Hand-authored house: a closed solid follows the local façade, including a connected sloping roof, end returns and a recessed arch with an opaque door and fanlight. A retaining wall remains a low wall, not an invented house.
* The five blocks after the finish and the distant residential roofs use a single hipped construction mesh. Filtering degenerate triangle-in-quad faces prevents zero-area indices from reaching the draw call.
* The Incarnazione bridge's brick inner arch, exterior walls, roof, buried feet and U-shaped end returns are one solid. The tunnel deliberately remains a through passage.

## Measured evidence

The [mesh report](closed-buildings.json) covers 1,439 building envelopes and 108 retaining-wall solids. This includes six runout houses after the timing line and 1,146 distant houses. Each of the 1,547 meshes had one connected component, two oppositely directed incidences per welded edge, positive signed volume and Euler characteristic 2. Weld coordinates were measured from the actual float32 vertex positions at a tolerance of 0.01 mm. Independent rays verified:

* **9,282** odd-parity rays from inside the solids, six different directions each.
* **2,975** outside-to-recess rays reached their intended opaque window, door or fanlight first; maximum difference from the designed back plane was **0.057 mm**.
* **384** rider-height path segments across the whole tunnel and its two mouths remained free.

The complete route and distant-terrain float32 draw buffers contained **zero** collapsed/nonfinite triangles and zero non-unit referenced normals. The largest 40 m streamed chunk was 17,504 triangles in 19 material groups, below the unchanged 18,000-triangle budget. This measures triangle count, not physical-phone FPS.

The [separate clearance audit](architecture-audit.json) tested the 245 timed-course street houses against 40,574 qualifying route cross-sections across all fourteen sectors. The narrowest sampled street-house margin was 0.402 m at Incarnazione. [Surface and ramp measurements](surface-audit.json) and course/physics hashes remain tied to the previous handling.

The audit is about **opaque architectural envelopes**, not every decorative graphic. Leaves, decals, railings, painted details and other intentionally thin props are not treated as closed buildings. This is a check of the game's geometry, not a cadastral survey or a guarantee about the player's own GPU.

## Reproduce

From the repository root:

```sh
node tools/audit_solid_meshes.mjs docs/v4-qa/closed-buildings.json
node tools/audit_course_buildings.mjs docs/v4-qa/architecture-audit.json
node tools/audit-surfaces-v3.mjs docs/v4-qa/surface-audit.json
npm test
```

The regression suite uses negative controls too: deliberately removing glazing or reversing one face from an actual hairpin lot must fail the topology validator.

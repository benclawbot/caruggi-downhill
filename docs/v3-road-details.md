# Timber, tarmac and stone in V3

The dark Pratone bank and the pale temporary scaffold launches are no longer the same flat material. Each physical board follows the existing berm or launch profile. Shafts of weathered timber, a few newer ply replacements, staggered end joints, galvanized fixings and exposed bearer ends are visible without changing the landing or collision surface. Compare the exact game view on the [Pratone bank in V2](v3-qa/before/egl-0435.jpg) and [V3](v3-qa/after/egl-0435.jpg); the [V3 Costa road view](v3-qa/after/egl-1318.jpg) shows a local service cover, repaired asphalt and the gutter beside the curb rather than an identical pattern under every metre of street.

| Verified on the built course | Result |
| --- | --- |
| Course coverage | All 14 sectors; 1,145 boards, 18 separate deck runs across 13 race features, 286 m total. No modeled boards across any actual jump gap. |
| Clearance | Sampled interior vertices of boards, scuffs and hardware project at most 10.9 mm above the banked physics surface; it remains unchanged. Full visible facades, including projecting shutters, remain at least 0.402 m outside the rideable edge on the sampled cross-sections. |
| Chunk budget | Highest-detail 40 m street chunk: 17,072 triangles and 19 material groups, versus 15,872 triangles in V2. This counts the street chunk, not the whole frame, and is not a phone frame-rate measurement. |
| Ride regression | Exact same path, widths, slopes and collision code as V2. Default auto-pedal run: 2:42.84, peak 79.41 km/h, 10 checkpoints and 11 landings, no crashes or wall brushes. |

Edge brick and stone courses follow the exact mesh triangles, including individual treads. Embedded stone chips collect in pockets at the edge rather than roughening the central riding line. Cast drains, two-part service hatches and worn street markings appear only on selected stretches. The placements are authored for the game, not a surveyed inventory of Genoa street furniture.

[Machine-readable road report](v3-qa/surface-audit.json) · [Facade and chunk audit](v3-qa/architecture-audit.json)

Regenerate with `node tools/audit-surfaces-v3.mjs`, then `node tools/audit_course_buildings.mjs docs/v3-qa/architecture-audit.json`, then `npm test`. The V2 QA remains archived. These validate engine outputs, not a physical Android display or motion sensor.

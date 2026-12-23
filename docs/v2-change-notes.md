# V2: detail, natural bicycle handling and speed
User reported three problems in V1: the scene looked far from the footage, the bicycle moved unnaturally, and the speed sensation was weak. V2 is developed separately from the published V1; the corrected public V1.1 remains available until a V2 release is validated.

## Reference constraints
- The [2024 event organizer](https://www.redbull.com/int-en/events/red-bull-genova-cerro-abajo-2024) confirms the 2.2 km course and almost 280 m drop. The winning time was 2:42.505.
- [Tomáš Slavík's winning POV](https://www.youtube.com/watch?v=4Wuw_ezs7Z0) describes a 70 km/h top speed and 45 km/h average. [The City of Genoa's report](https://smart.comune.genova.it/node/41638) reports riders reaching up to 80 km/h. These are event/reference targets, not Juanfer Vélez-specific telemetry.
- [Vélez POV](https://youtu.be/iWWUSiERE2I) was independently compared at four actual published frames. Exact continuous camera matching has not yet been demonstrated. The course is authored; no measured 3D reconstruction should be claimed.

## Audio
Added independent broadband helmet pressure and speed-dependent high-frequency air turbulence, retaining tyre, suspension, surface, crash, and brake layers. No audio input or copied sound.
At 48 kHz, native audio output RMS under constant air exposure rose from .0438 at 25 km/h to .1389 at 60, .1842 at 80, and .1987 at 90. At 44.1/48/96 kHz all 18 speed scenarios had finite samples, controlled peaks and remained distinguishable; existing three-frequency stair, landing, stereo and mute tests still pass. This validates the signal, not physical Android playback.

## Performance and timing display
The settings disclose whether the browser uses the hardware renderer or the reduced-detail software fallback. On coarse-pointer devices Adaptive loads the compact texture profile: estimated 106.08 MiB decoded mipmapped texture memory versus 254.67 MiB at full quality, with 4.38 MiB versus 12.11 MiB material-map transfers. This is a texture-only estimate, not total device memory or a physical phone benchmark. High retains full textures and Light selects compact maps. Finish screens report measured average and peak speed, and V2 records are separate from V1 to avoid comparing times under different dynamics.


## Buildings, materials and route clearance
V2's ordinary street buildings now have holes in their outer wall for the windows and doors. There are real jambs, recessed glass, projecting sills, and hinged green timber shutters. Some shutters fold flat, some are partly closed, and 276 of them have separately projecting lower panels. Other details include entrance hardware and transoms, iron balconies, downpipes with elbows and stand-offs, varied roof lines and chimneys. Eighteen separately dressed street edges break up the repeating parcels. The Pratone garden is deliberately open, with its slatted launch, retaining balustrade and tree boughs rather than extra buildings. The near rubble, spalled plaster and crosswise brick/stone stair materials are bound to real course surfaces, not just included in an asset manifest.

The [geometry audit](v2-qa/architecture-audit.json) covers 245 street-facing buildings, 2,555 recessed window openings, 4,846 shutter leaves and 224 balconies. It intersects actual triangles with route cross-sections every half metre between 8 cm and 2.35 m above the road, including both ends and projecting corners. The minimum measured **facade** clearance *outside* the rideable edge is 0.402 m on the Incarnazione approach. This is a sampled game-world measurement, not a safety survey. Separate tests check the course, landmarks, riding envelope, deterministic controls and full-length runs. Use `node tools/audit_course_buildings.mjs docs/v2-qa/architecture-audit.json` after any course-geometry change, then `npm test`.

This is a reference-led reconstruction. Genoa's [municipal index](https://www.comune.genova.it/tutti-gli-argomenti/cartografia/scarica-i-livelli-della-carta-tecnica-comunale-di-genova-del-2018) lists the 2018 survey, but no municipal features or imagery were imported: re-use rights and building-to-course alignment were not verified. House layouts, dimensions, and individual details are authored, not a surveyed 1:1 digital twin.

## Kinematics and input
Independent actual runtime physics tests at 120 Hz: 162.84 s, peak 79.41 km/h (default assist); 163.13 s, peak 79.42 km/h (without assist), each with 11 landings, 10 checks and zero wall scrapes/crashes. The mobile-style 30 Hz steering and digital brake replay completed 166.89 s, peak 79.43 km/h, likewise with no wall contact. This is a deterministic simulation test, not human or real Android benchmarking.

A managed cloud browser in software fallback mode completed the actual final 51 m sector through countdown, acceleration, finish at 7.26 s and a displayed 36 km/h peak, then returned to the menu. Hardware-accelerated image quality needs separate native render verification; the software fallback is deliberately lower-resolution.

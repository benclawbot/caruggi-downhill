# V5 — World Tour
The original Genoa descent is retained. Three new, distinctly authored urban routes expand the time trial: Valparaíso (1,520 m, 216 m descent), Taxco (1,280 m, 181 m descent), and Lisbon (1,400 m, 122 m descent). Maps illustrate the **game** route rather than actual road navigation.

- [Genoa map and elevation](v5-qa/maps/genova-righi-zecca.svg)
- [Valparaíso map and elevation](v5-qa/maps/valparaiso.svg)
- [Taxco map and elevation](v5-qa/maps/taxco.svg)
- [Lisbon map and elevation](v5-qa/maps/lisbon.svg)

The expansion also adds physics-driven suspension and landing feedback; speed-dependent wind; animated spectators, flags and race marshals; local course-specific bests, a non-colliding ghost from a completed valid run and live split differences; and playable ride replays with external camera angles and jump highlights. The original recorded CC0 sound bank and V4 steering sensitivity / reset tilt remain.

## Evidence and verification

- [Four course materials, city references, route and geometry tests](v5-qa/courses.md)
- [Actual four-city riding screenshots](v5-qa/native/world-tour.jpg), [ghost and replay screenshots](v5-qa/native/ghost-replay.jpg), [final native screenshot receipt](v5-qa/native/release-captures.json)
- [Race-history and replay mechanics](v5-qa/ghost-replay.md)
- [Animated crowd meshes, flags and attribution](v5-qa/city/README.md)
- [Riding sensation and native recorded-bike sound](v5-qa/riding-sensation.md)
- [Handset-sized browser interactions](v5-qa/interaction-checks.json) and [final desktop/fullscreen regression](v5-qa/desktop-interaction-checks.json)

The capture and simulated input checks are reproducible on a development machine. They are not physical Android speaker, GPU, FPS or accelerometer tests.

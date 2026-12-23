# Riding model and audio verification

## What moves

This is a responsive, simplified MTB game model, not a validated rider or bicycle simulator. Positions are metres; all slopes, turn rates and wheel spacing come from the authored 2,200 m route.

- **Steering is not a rail.** The road merely defines a moving coordinate frame. The rider has a lateral position and an independent heading. Neutral handlebars maintain the current travel direction instead of forcing the bike around the next bend. Lean follows the requested lateral acceleration. Steering on the ground is limited jointly by speed, tyre grip, braking and banking.
- **Gravity and effort are separate.** Descents accelerate the rider, pedalling tails off at high cadence, while air drag and surface rolling resistance oppose travel. A held brake can stop the bike even on a grade. Asphalt, stone, cobbles, brick, wood and stairs have different grip, resistance and texture.
- **Ramps are geometry, not animation triggers.** When the convex road falls away from the bike's trajectory, the wheels lose contact. The bike continues ballistically under 9.81 m/s² gravity until it actually intersects the terrain again. Brake and steering inputs have no tyre authority in flight. Landing projects velocity onto the landing surface, compresses the suspension and triggers the thump. An optional, edge-triggered hop is separate from the natural takeoffs.
- **Small errors remain playable.** A glancing wall contact scrubs speed; a hard lateral impact briefly stops the race action and restores the rider at the last checkpoint. Steered lateral travel and wall events are real, not just camera roll. The race clock includes recovery time.
- **Consistent timing.** Physics advances in fixed 1/120 s steps with a capped accumulator. Rendering, camera comfort, audio parameter smoothing and the device refresh rate do not set gravity or steering rate.

## Sound

All bicycle and crowd audio is original and synthesized locally by Web Audio; no microphone, downloaded recordings, WebRTC or external player is used. The first permitted tap/key starts the audio context. Continuous, seamlessly looping noise drives wind and stone contact; speed-dependent harmonic layers produce freehub, chain, brake and tread texture. Short, envelope-shaped one-shots supply landings and scrapes. Alleys have short filtered reflections; the crowd changes with the actual course section. Audio parameters ramp instead of starting a sound at every stair.

## Reproducible checks

- `node tests/physics.mjs` runs 12 isolated scenarios plus the complete real course. The test rider anticipates corners and feeds only the same pedal/brake/steer inputs available to the player; its assist input defaults to zero. It does not edit the moving bike state, warp through checkpoints or disable collision.
- In the tested route revision the clean run took **2:41.05**, reached **65.4 km/h**, passed **all ten intermediate checkpoints**, completed **11 natural jumps**, and made **zero** wall contacts or crashes. The airborne intervals were **0.35–1.23 s**. Big Air had 1.23 s of flight and a maximum separation of 2.53 m from terrain. These are measurements in the game, not timing or telemetry from the real rider.
- `node tests/audio.mjs` runs optional **native offline** audio checks using Node ≥22 and `node-web-audio-api@2.3.0`. The app does not depend on that package. Install it in a test environment or point `AUDIO_QA_MODULE` at its `index.js`.
- The native stereo renders at **44.1, 48 and 96 kHz** had silent rest and mute, audible wind in the air, a distinct staircase texture compared with smooth road, distinct landing transients, and a maximum sample amplitude below **0.76** (full scale 1.0). This validates rendered signal, not the acoustic output, Bluetooth route, autoplay behavior or frame rate of a physical Android phone.

![Caruggi Downhill — Genova urban MTB time trial](docs/cover/caruggi-downhill-hero.jpg)

# Caruggi Downhill — V5 World Tour

**[Play in your browser](https://caruggi-downhill.benclawbot.chatgpt.site/)** · [Course map & references](docs/course-reference.md) · [Real engine captures](docs/qa/README.md) · [POV comparison: matched and missing](docs/reference-comparison.md)

A first-person, single-player mountain-bike time trial across four original urban courses inspired by Genoa, Valparaíso, Taxco and Lisbon. You steer the bike, scrub speed, choose a line and carry momentum off drops. It isn’t a video with a steering overlay.

The original Genoa course is **2,200 metres long** with **279 metres of descent**, 14 sectors, two banked sharkfins, a scaffold drop, a vaulted passage, ten intermediate timing checkpoints and a sprint into Zecca. Choose a city and ride the full route or practise an individual sector. Personal bests and ghost traces are saved locally per course.

## World Tour

| City | In-game distance | Vertical descent | Riding character | Map |
|---|---:|---:|---|---|
| Genoa, Italy | 2.20 km | 279 m | Narrow Ligurian alleys, steep stairs, scaffold drops | [Map + profile](docs/v5-qa/maps/genova-righi-zecca.svg) |
| Valparaíso, Chile | 1.52 km | 216 m | Colorful hillside lanes, long staircases, rooftops and port views | [Map + profile](docs/v5-qa/maps/valparaiso.svg) |
| Taxco, Mexico | 1.28 km | 181 m | White stucco, red-tile roofs, tight stone switchbacks | [Map + profile](docs/v5-qa/maps/taxco.svg) |
| Lisbon, Portugal | 1.40 km | 122 m | Azulejo façades, patterned pavement, tram plaza and river slopes | [Map + profile](docs/v5-qa/maps/lisbon.svg) |

The maps show the actual authored game coordinates, checkpoint sequence and elevation, not public-road navigation or surveyed race data. See [course sources and technical verification](docs/v5-qa/courses.md).

![Four course gameplay screenshots](docs/v5-qa/native/world-tour.jpg)

## Ghost racing and replay

Complete a valid run to save a course-specific personal-best trace. Subsequent runs show a non-colliding ghost and signed overall/sector differences. From pause, finish or Replay room, view the recorded ride from multiple external cameras or watch your best jumps at 35% speed. Earlier best times remain preserved; an older time without a trace does not generate a fictional opponent.

![Recorded ghost and cinematic replay](docs/v5-qa/native/ghost-replay.jpg)

## Ride

| Action | Touch | Keyboard | Standard gamepad |
|---|---|---|---|
| Steer | Tilt the phone | A, D or ←, → | Left stick or D-pad |
| Brake | Touch and hold anywhere except Jump | S or ↓ | Left trigger or B |
| Hop | Tap **Jump** | Space | A |
| Pause / resume | Hold **Jump** (1.3 s) / Continue | P or Escape | Start |
| Recover | Pause → Back to checkpoint | R | Select the option in the pause menu |

On a phone, tilt is the sole steering input. The **Steering sensitivity** slider (0–100%) controls steering response and is saved locally. In Ride settings on mobile, **Reset tilt** captures a new neutral position and preserves it for the next start/resume in the same screen orientation. The initial ride starts after motion permission and neutral-position calibration. The only in-ride button is Jump; tapping it jumps and holding it pauses. Touch and hold the rest of the ride screen to brake, including while a second finger taps Jump. No gyro data is stored or sent. On devices that deny or lack a motion sensor, the game clearly asks the player to enable it rather than silently replacing the requested controls. Pedalling is automatic; **brake before the tighter turns**. Light steering assistance is on by default and can be switched off. In flight the tyres lose steering and braking authority: set up the landing before the lip. Sound starts with a permitted user gesture; mute it in the menu or with M. The first ride requests fullscreen where the browser permits it; F also requests fullscreen. There are reduced-motion, graphics and touch-control settings. Complete runs and preferences are stored locally, without a sign-in or leaderboard.

## How close to the real ride?

V5 retains the established Genoa course, riding physics, closed building envelopes, brake hand movement, recorded bicycle sound, and mobile steering settings. The three new courses are original city-inspired interpretations, not official event tracks. The setting and landmark sequence follow the 2024 Genoa event and the [specific rider POV](https://youtu.be/iWWUSiERE2I). The starting terrace, red-brick *creuze* with stone nosings, garden bank, Cavallo hairpin, Costa road gap, Castelletto drop, Carbonara bank and final city sectors are identifiable. The geometry is authored for riding with touch, a keyboard or a pad. It is **not a surveyed reproduction, an official event product, or a frame-for-frame match**. The linked reference comparison distinguishes direct visual evidence from reconstruction. No reference-video pictures, logos, audio or footage ship in the game.

![San Simone from the actual 3D renderer](docs/qa/egl-0122.jpg)

## Run or host a copy

The playable build is the static `dist/` directory. All runtime code, images, fonts, recorded audio and audio synthesis are local. No API keys, build step or runtime CDN is required. Serve it over HTTP(S), not a `file:` URL:

```sh
npm start
# http://localhost:4173
```

The start script uses Python 3's standard static-file server. A static host can publish `dist` unchanged. For the best visual result use hardware-accelerated WebGL 2. Browsers without it use a lower-resolution software renderer of the same course and simulation, without the full physically based shading. Real handset performance varies.

## Implementation

- Fixed-step rider/bike dynamics: gravity, real aerodynamic drag, cadence-limited pedal torque, brake load transfer, independent front/rear suspension, lean, and stair-edge impacts. Three deterministic full-course runs (manual, assisted, and mobile-style input) all cleared 11 landings and 10 checkpoints with zero wall contacts. The assisted benchmark reached 79.4 km/h in 2:42.84. Details and event-speed caveats: [riding model](docs/ride-dynamics.md).
- Streamed 40 m chunks with reference-led authored elevations, tight hillside passages and asymmetric street buildings. 245 street parcels contain physical window recesses, individual angled shutters, brick and plaster relief, projecting cornices, balconies and drainpipes. The geometry is not cadastral or photogrammetric.
- Three.js WebGL 2: locally bundled color, normal and roughness maps, contact shading, directional shadows, filmic tone mapping, independent stabilized helmet camera and depth-aware speed motion cues. The lower-detail software fallback shares the same geometry and rider simulation.
- Web Audio wind, tyre, road, drivetrain, freehub, brake, crowd and impact layers, with a local CC0 field-recorded bike sound bank and procedural fallback. Brake levers and index fingers move with actual pressure. All 1,439 audited building envelopes and 108 retaining walls are closed. Speed-dependent helmet pressure and air turbulence communicate acceleration without fake engine sounds. The app never opens a microphone. V5 adds bounded stair/landing camera feedback and speed-dependent wind with reduced-motion support.
- Streaming animated street crews, flags, marshals and real street details along the four routes; [provenance and tests](docs/v5-qa/city/README.md).
- [Visual verification](docs/qa/README.md), [artwork provenance](docs/cover/README.md) and [course geometry](dist/course.mjs).

[V5 World Tour](docs/v5-change-notes.md) · [V4 improvements](docs/v4-change-notes.md) · [V3 controls and visual upgrades](docs/v3-change-notes.md) · [V2 speed benchmarks](docs/v2-change-notes.md)

## Verify

```sh
npm test
# Optional native stereo audio render test:
# Install node-web-audio-api@2.3.0 in a QA environment or set AUDIO_QA_MODULE.
node tests/audio.mjs
node tests/audio-speed.mjs
```

The test suite covers course geometry, surfaces, jump clearances, landmark geometry and materials, complete rider-input replay without assist, and scene buffers across all chunks. Native EGL captures run the production Three.js renderer and materials, not screenshots taken from the reference video. The managed browser was exercised with the actual software 3D renderer; neither a physical Android phone nor a physical gamepad was benchmarked.

## License & credits

Original code: [MIT](LICENSE). Third-party assets retain their own terms:

- [Field-recorded bicycle sound source credits](dist/assets/audio/CREDITS.md), CC0 1.0.

- [Poly Haven surface scan credits and local authored art](dist/assets/materials/CREDITS.txt), [original procedural tree art credits](dist/assets/plants/CREDITS.txt).
- [Genoa harbor photograph from Righi, by Al*from*Lig](dist/assets/materials/HARBOR-LICENSE.txt), adapted under CC BY-SA 4.0.
- [Three.js](dist/vendor/THREE-LICENSE.txt), MIT. [Barlow Condensed](dist/assets/fonts/Barlow-OFL.txt) and [DM Mono](dist/assets/fonts/DM-OFL.txt), SIL Open Font License.


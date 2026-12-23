# V2: riding dynamics, race pace and sound verification

The player rides an original **2.2 km** reconstruction of the 2024 Genoa urban downhill, not a photographed replay or a validated bicycle simulator. The speedometer reads the bike’s simulated velocity in m/s × 3.6. It does not receive a speed multiplier.

## Reference pace: what we know

- [Red Bull’s 2024 event record](https://www.redbull.com/int-en/events/red-bull-genova-cerro-abajo-2024) gives the approximate 2.2 km course and the winning **2:42.505**; in [the results](https://www.redbull.com/al-sq/events/red-bull-genova-cerro-abajo-2024/red-bull-cerro-abajo-genova-results), Juanfer Vélez, the rider in the user's reference film, finished in **2:42.982**. Dividing the *rounded* published distance by his time gives ~48.6 km/h, not a GPS trace or exact measured average.
- Winner Tomáš Slavík [described his own 2024 onboard run](https://www.youtube.com/watch?v=4Wuw_ezs7Z0) as peaking at **70 km/h** with a **45 km/h** average. The [City of Genoa’s post-race report](https://smart.comune.genova.it/node/41638) describes competitors reaching **up to 80 km/h** and a **279 m** net drop. These are different measurements. Neither establishes a peak for Vélez in the reference video.
- The game uses those bounds as a reasonableness check on *overall* pacing. Individual street gradients, obstacle stationing and speeds are authored. No matching athlete telemetry was available.

## Why the bike feels different

**Energy, not a raised cap.** Longitudinal acceleration combines the gravity component along the chosen line, slope-adjusted rolling resistance, finite rider power, braking, and quadratic air drag. The game assumes 89 kg bike+rider, air density 1.20 kg/m³, and a simplified effective drag area of 0.63 m² upright and 0.48 m² compact. Those are design parameters, not athlete measurements. The rider lowers their body on fast straights and opens it when turning or braking. Above the pedal-cadence range, only gravity can build additional speed. There is no 60 km/h cruise setting; a numerical bound far above ordinary observed course speeds only protects pathological inputs.

**Corner entry has weight.** The bike's roll uses a damped rotational response. At low speed the bars can steer directly; as speed rises, cornering progressively depends on the lean the bike has actually reached. Braking draws from the same tyre-force budget as turning. Wheel steer, bicycle lean, rider torso and head no longer share one transform. Optional steering assistance fades when the player makes a deliberate steering input. A glancing wall removes a velocity component and scrubs speed; a high lateral impact restores the previous checkpoint. The route never teleports the rider onto an ideal line.

**Two wheels, two impacts.** The 1.23 m wheelbase now has individual fork and rear shock displacement. Each axle detects the actual spatial tread edge under it, including at the first and last steps of a flight. The front wheel encounters a step first; the rear hits it one wheelbase later. The fork compresses and the rear unloads under braking. A separate, damped body response isolates head motion. Nothing hammers the camera when the bike is parked.

**Jumps.** A convex drop launches only when the ground falls away from the moving bike. In the air, the wheel forces vanish, the centre of mass follows gravity at 9.81 m/s², and gravity does *not* hinge the frame toward its velocity vector. Frame pitch carries through the lip, then the simplified rider gently prepares for the actual landing. Touchdown loads both shocks, briefly compresses the body and triggers the original thump; it is not a timed animation. The hop button is a separate edge-triggered player action.

## Measured full runs

These are deterministic game tests, **not** records from a person or proof of mobile frame rate. Input comes only through ordinary steer/brake/pedal; collisions and loss of control remain enabled. The automated rider looks ahead to brake for corners and tight clearances. There is no artificial target top speed on straight sections.

| Input to the game | Finish | Mean | Peak | Time above 70 km/h | Time below 30 km/h |
| --- | --- | --- | --- | --- | --- |
| Unassisted analogue, 120 Hz | 2:43.13 | 48.55 km/h | 79.42 km/h | 10.7 s | 10.9 s |
| Default light assist (0.54), auto-pedal, 120 Hz | 2:42.84 | 48.64 km/h | 79.41 km/h | 10.7 s | 10.9 s |
| Mobile-style at **30 Hz**, default assist, 24 steering increments/side, **press/release brake only** (minimum 0.11 s holds) | 2:46.89 | 47.46 km/h | 79.43 km/h | 9.9 s | 12.9 s |

All three cleared **ten intermediate checkpoints and eleven natural jumps without a single wall contact or crash**. The fastest measured section was ~350–354 m into the course, not a one-frame HUD spike. On the unassisted run, individual jumps lasted 0.33–1.27 s and maximum wheel-to-terrain separation was 0.10–2.81 m. V1's 65.4 km/h regression peak was affected by its test pilot seeking 18 m/s on straights; V2 changes the actual forces, the terrain and the QA rider, not just the test ceiling.

**Reproduce:** `node tests/physics.mjs` runs 19 component/handling checks and three end-to-end runs. Checks include physical coasting equilibrium at different grades, acceleration/braking, phase-separated frame/body/head lean, front/rear impact timing, brake dive, 30/60/144 Hz invariance, ballistic flight without air steering, decoupled frame pitch, recovery, finish and full-route contact checks. [Machine-readable outcomes](qa/ride-kinematics-v2.json). The independent `tests/ride-pilot.mjs` is also usable for recording real controlled gameplay.

## Motion interface for the renderer

Distances are in metres, speeds in m/s, angles in radians. `bikeRoll`, `bodyRoll`, `headRoll` are independently evolving right-positive angles; `steerAngle` is the front-steer angle, not a stick percentage. `bikePitch` and `bodyPitch` are nose-up-positive frame/torso attitude. `lateralAccel`, `longAccel`, `forkTravel`, `rearTravel`, `headHeave` and `stairStrike` carry measured forces, relative travel and contact response. `flowSpeed` is a lightly smoothed physical speed for optical/acoustic effects. The regular race HUD uses unsmoothed `speed`. Reduced motion should damp optional camera effects, not the dynamics or lap time.

## Sound

All rider/crowd audio is original and procedurally synthesized by Web Audio. No microphone, downloaded film audio or external player is used. The first permitted gesture starts the context. Speed, surface, wheel contact, braking, airflow, freewheel, tyre, chain and landing feed separately controlled layers.

`node tests/audio.mjs` runs optional native offline signal checks with Node ≥22 and `node-web-audio-api@2.3.0` in a separate QA environment. Rendered stereo at 44.1, 48 and 96 kHz has silent rest and mute, airborne wind, distinct stair/road output and a distinct landing transient, with V1/V2 shared audio graph peaks below 0.76 for the test sequence. This is a signal check, not physical Android speaker, Bluetooth, frame-rate or autoplay verification.

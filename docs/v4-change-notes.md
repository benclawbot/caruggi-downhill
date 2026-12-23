# V4 — audio, brake animation, reset tilt, building closure

## Manual reset tilt
In mobile Ride settings, hold the phone at the desired straight-ahead position and tap **Reset tilt**. The control reads fresh motion samples after a short settling interval, visibly reports CENTERED, and returns to settings. The next ride start or resume preserves that neutral through the countdown instead of silently recentering again. Screen rotation invalidates the old orientation and triggers a new calibration. Permission-denied and sensor-unavailable states retain the clear retry/back flow. No sensor data is sent or saved. Desktop keyboard and gamepad behavior stays unchanged.

The automated sensor test confirms the new neutral remains stable as the raw angle changes and invalidates on rotation. The browser fixture in the tests directory verifies the real menu and countdown behavior with synthetic sensor events, not a physical handset.

The managed Chrome interaction harness passed all 16 checks using the V4 controls: denied/granted permission, Jump-only interface, held brake, multitouch, cancellation, quick tap, long-hold pause, steering sensitivity slider presence and persistence, Reset tilt presence, fresh center capture, manual neutral carried through the countdown, resumed ride and back to menu. The full course synthetic 30 Hz phone-style input test also passed at 79.36 km/h with no wall contacts.

## Steering sensitivity
Ride settings now has a continuous 0–100% slider for steering response. The default 50% preserves V3 steering: on mobile full steer is reached at 23° from calibrated neutral; the range is 34° (gentle) to 12° (responsive). The existing dead zone and calibrated zero remain unchanged. Desktop controls retain full default strength and use a bounded gain at other settings. Slider changes update the shown percentage immediately and persist in local settings; old V3 presets migrate to matching slider positions.

## Brake animation and recorded audio
Brake pressure rotates the lever blades and moves the index fingers while palms and remaining fingers retain their grip. The local CC0 bicycle recording bank layers real tyre, rotor, freewheel and impact sounds with the physically driven simulation and a procedural fallback. See [audio notes](v4-qa/audio/README.md), [recording attribution](../dist/assets/audio/CREDITS.md) and [native brake-hand captures](v4-qa/README.md).

## Building repair
The 14-sector geometry audit verifies 1,439 sealed building envelopes and 108 retaining walls, including foundations, folded corners, roof ends and skyline buildings. Door/window recesses have physical backs and the vaulted passage stays rideable. Decorative leaves, glass panes and trim need not be closed volumes. See the [building closure audit](v4-qa/building-closure.md).

## Field-recorded MTB audio
The brake, scrub, rolling surface, wheel strikes and landing now use ten CC0 bicycle field recordings. [Hear the same six seconds synthesized, then sampled](v4-qa/audio/v4-synthetic-vs-recordings.mp3), or [check the recording authors and sources](../dist/assets/audio/CREDITS.md). The single local 591 KB bank loads after audio unlock and never delays riding. [How the different subsystems and fallbacks were verified](v4-qa/audio/README.md).

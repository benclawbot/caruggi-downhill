# What the bike sounds like

**[Hear the previous synthetic mix, then the field-recorded mix](v4-synthetic-vs-recordings.mp3)** · [Field-recorded game mix only](v4-bike-foley.mp3) · [Older V3 vs current V4](v3-v4-bike-foley-comparison.mp3)

The new recording starts at **7.07 seconds** in either comparison. You hear the same rider brake on the Nicolosio/Zecca stairs, then leave the ground and land at 756.7 m. Each half uses identical actual control and physics timestamps; constant gain matches the level to −19 LUFS per half. No reference-race audio, additional Foley, music or narration was pasted onto the demo. The decoded 48 kHz stereo synthetic-vs-recordings MP3 peaks at −5.86 dBTP. The previews are for the README only, not downloadable game dependencies.

## What is recorded

- Joseph Sardin recorded mountain-bike tyres **on the bicycle** on asphalt and gravel. We crossfade these recordings as the surface and normal load change. His separate rear-wheel recording adds a hub spinning under coast, and his hard bicycle braking take is mixed in under high pressure.
- A real close microphone on **stib’s disc rotor** provides the feathered scrape. KevinDuffy1234’s gravel braking recording supplies loaded tyre scrub. A stationary, held brake does not play a continuing skid. Touching the screen does not itself trigger a rotor loop: the authoritative wheel load, speed, slip and brake pressure do.
- ChemiCatz’s four physical wheel/drop recordings supply several separate front and rear attack timbres, full landings and a short metallic tail. Axle strikes follow the actual 120 Hz suspension/wheel-contact simulation and wheelbase. The rear is lower and the hard touchdown has more tail. These are recorded **bicycle impacts and hardware rattle**, not separately identified studio recordings of a chainstay or fork.
- The little lever actuation, fork-seal movement, launch/rebound, crowd and wind are original synthesis, as is the immediate fallback if the local sample bank is unavailable.

[Credits, sources and permitted reuse](../../../dist/assets/audio/CREDITS.md) · [Exact high-quality public download URLs, source SHA-256s, crop times, EQ and splice details](../../../dist/assets/audio/CREDITS.json). All ten original recordings are **CC0 1.0**. Freesound recordings are the openly licensed public player encodes, not the login-protected original masters. There is no account, purchase, third-party host or microphone dependency at runtime. The single locally served file is **591,260 bytes** containing 18 cues. A cold load never blocks the ride or the first audio gesture.

## Verification

[Native physical replay](physics-foley-results.json) · [Native same-origin loader/failure test](field-http-loader.json) · [Decoded audition levels and checksums](audition.json)

The native engine decoded the actual bundled PCM into Web Audio and rendered both the real stereo master and the individual source buses at **44.1, 48 and 96 kHz**. The production fixed-step route peaked at 79.42 km/h. Real front/rear arrivals in the stair sample differed by 42.63 ms. After wheel unload, tyre/rotor/grit/suspension drop away while wind remains; the 8.0 m/s landing had about 2.3× the impact RMS of the 1.68 m/s touchdown. Peak output stayed below 0.82 in these sampled episodes. Gravel vs asphalt was also tested in a labelled material-substitution fixture; this is not a claim that the Genoa race contains a fictional all-gravel stage. Separate fallback regressions cover speed up to 90 km/h, idle and mute.

With HTTP response held back, initial audio still started; once unblocked a single same-origin WAV was fetched/decoded. Repeating unlock/load did not duplicate sources. A forced 404 stayed audible using the procedural fallback. These are native digital tests, not an on-device Android or Bluetooth loudspeaker listening test. The A/B is supplied so the intended listener can judge the timbre.

    node --test tests/field-bank.test.mjs tests/foley-evidence.test.mjs
    node --experimental-vm-modules tests/field-load.mjs
    node tests/ride-foley.mjs
    node tests/audio.mjs
    node tests/audio-speed.mjs

Optional native QA needs node-web-audio-api@2.3.0 or its entry path in AUDIO_QA_MODULE; the game has no new runtime dependency. To reproduce the shipped previews, set AUDIO_V3_BASELINE to the original V3 audio.js, set AUDIO_WAV_DIR to a scratch directory, run tests/ride-foley.mjs --audition, then run python tests/make-foley-comparison.py with that directory. To reproduce the bank itself, see tools/build-v4-field-bank.py and the source manifest.

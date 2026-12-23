# Rider view checks

At station 122 m, the native GLES camera and the actual production software renderer were used to inspect the same rider pose. The updated cockpit is original geometry, not a frame from the source video.

![Matched rider-view comparison](comparison.jpg)

- [Original native render, 1200 × 675](before-native.jpg) · [revised native render](after-native.jpg) · [revised portrait native render, 430 × 860](portrait-after-native.jpg)
- [Original software frame](before-software.jpg) · [revised software frame](after-software.jpg) · [portrait](portrait-after-software.jpg) · [full left](left-lock-software.jpg) · [full right](right-lock-software.jpg)

Real geometric tyre lugs, sidewalls and crossed spokes, overlapping fork stanchions and lowers, a frame-connected headset and top tube, tapered bars, brake blades, bolts and asymmetric routed hoses remain in the scene. The rider has a sculpted wrist/hand, four progressively curved fingers, a separate non-symmetrical thumb, padded knuckles, a brake-reaching index, textile seams, blue cuff and two glove colorways. Cockpit surfaces now use the local albedo, normal and roughness bank. The software path preserves readable dark-rubber texture under its display-space lighting.

`node tests/cockpit-geometry.mjs` checks 105 steering, lean and suspension poses across seven aspect ratios. During the test the steerer/frame pivot remains aligned to numerical precision, no cockpit vertex comes closer than 0.118 m to the camera, and bodywork never enters the upper 66% of the viewport. At neutral, the highest cockpit pixels are at 73.6% of the 16:9 viewport and 81.6% of a 1:2 portrait viewport. Fifteen material batches contain the 27,290-triangle cockpit (previously 26 batches). These are geometry and draw counts, not a hardware frame-rate claim.

The optional local capture helper `node tests/cockpit-view.mjs after 122` uses the same authored world, camera, texture files, geometry and software rasterizer; `@napi-rs/canvas` is a QA dependency only. The native photos use the project's separate EGL rendering harness. The automated checks do not establish physical phone performance.

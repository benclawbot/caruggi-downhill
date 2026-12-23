# V2 visual and motion audit

[Six real gameplay views](gameplay-contact.jpg) · [Eight matched poses](v2-matched/egl-stats.json) · [Four side-by-side comparisons](matched-contact.jpg) · [Gallery and QA counts](../qa/README.md).

### On screen

- The launch, bank, salmon arch and drain appear in actual render output. Full and compact profiles use the same geometry.
- Louvered shutters, partly opened panels, curtain variations, recessed glass, lintels, sills, door returns and balcony rails are visible from riding height: [790 m](../qa/hero/egl-0790.jpg), [1,585 m](../qa/hero/egl-1585.jpg), [2,142 m](../qa/hero/egl-2142.jpg). The rose doorway has a [glazed fanlight](../qa/hero/egl-1194p5.jpg).
- The [approved V1.1](v1-matched/egl-stats.json) and V2 station cameras express lateral/forward offsets, eye height and camera yaw **relative to each version’s road**. Absolute XYZ would incorrectly put some V2 cameras above the roofs. Pitch, roll and FOV are identical. All eight stationary V2 poses are 1.51 m over their own road. Separately, the [moving captures](../qa/egl-stats.json) use actual simulation and helmet positions.
- The native portrait gallery at [25 m](../qa/portrait/egl-0025.jpg), [431 m](../qa/portrait/egl-0431.jpg), [1,194.5 m](../qa/portrait/egl-1194p5.jpg) and [1,222 m](../qa/portrait/egl-1222.jpg) uses compact maps. The software-only [bank](fallback/software-433.jpg) and [residential street](fallback/software-790.jpg) are lower fidelity; the [fallback report](fallback/report.json) records four real rendered poses.

### Moving evidence

[Preview manifest](preview.json): four cuts, 15.00 s, 360 native 960×540 frames at 24 fps, 48 kHz stereo. The pilot applies normal in-game inputs; the helmet camera and Web Audio graph consume the same time-indexed state. Speed labels report that telemetry. No reference footage, speed ramp, canned audio or interpolation. The film is delivered separately, not stored as hundreds of frames in this repository.

### Reproduction

See [native QA](../../tools/native-qa/README.md), [gameplay dynamics](../ride-dynamics.md), [reference comparison](../reference-comparison.md) and [asset credits](../../dist/assets/materials/CREDITS.txt). No physical Android/GPU frame-rate or sound certification.

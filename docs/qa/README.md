# What's actually on screen

These are **native captures of the playable game's real geometry, shaders, materials and first-person bike**, with the HUD hidden. No video frames, paintovers or promotional renders are substituted. `egl-stats.json` records the native-rendering checks; [reproduction instructions and limitations](../../tools/native-qa/README.md).

| Course station | What to look for |
|---|---|
| [28 m, Righi chute](egl-0028.jpg) | Grey/orange boundary, turn, parapet and square race net. |
| [122 m, early brick descent](egl-0122.jpg) | Transverse red brick, stone stair nosings, downhill rail and textured walls. |
| [424 m approach](egl-0424.jpg), [431 m bank](egl-0431.jpg), [438 m lip](egl-0438.jpg) | Three views of the bank, dark timber deck, pink garden balustrade and lower landing. |
| [986 m, lower brick lane](egl-0986.jpg) | Steps between a retaining wall and Ligurian shuttered houses. |
| [1,191 m arch](egl-1191.jpg) and [1,195 m moving](detail/egl-1195.jpg) | Pink arched frontage, red hazard pad, taped rail and official. |
| [1,220 m](detail/egl-1220.jpg) and [1,223 m gutter](detail/egl-1223.jpg) | On the real simulated ride: thin rail on pale plaster at left, right-side plywood against a rough stone wall. |
| [1,840 m, Carbonara bank](egl-1840.jpg) | Contrasting bank and landing inside the lower urban section. |
| [1,912 m, covered passage](egl-1912.jpg) | Dark walls, floor relief, roof and the bright exit. |
| [2,191 m, Zecca](egl-2191.jpg) | Finish gantry, crowd strip and open asphalt. |

Also captured from **moving simulated riders at 1920×1080**: [Carbonara bank, 1,845 m](hero/egl-1845.jpg) and [Villa square, 1,710 m](hero/egl-1710.jpg). [Portrait, 430×860](portrait/egl-0122.jpg). These are images of reconstructed streets, not measurements or photographs of the real streets.

**Fidelity checks.** Visual reviewers compared the production frames with the four publicly visible [stills of the named Insta360 POV](https://vivaraku.com/urban-downhill-pov/) and [course notes](../course-reference.md). Netting and parapet at the opening, brick orientation, masonry, handlebar cables, asymmetric glove colors, ramp/tunnel order, and the urban finish are recognizable. The real camera repeatedly looks more steeply into the immediate line. Distant buildings, repeated vegetation, spectator geometry, and the exact lower-street outlines are approximations. Texture scans and working physically based lighting do not make this a frame-identical or photographic city reconstruction.

The harbor background, when visible, includes an adapted crop of *Porto di Genova dal Righi* by Al*from*Lig, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [source, adaptation details and attribution](../../dist/assets/materials/HARBOR-LICENSE.txt). The CC BY-SA attribution and share-alike terms for that background remain in effect. Other component credits are in [the art list](../../dist/assets/materials/CREDITS.txt).

## V2 release evidence

The [six-frame game gallery](../v2-qa/gameplay-contact.jpg) includes the restored arched opening. [Residential façades](hero/egl-0790.jpg) and the [stepped lane](hero/egl-1585.jpg) show recessed panes, metalwork, louvered shutters and surface wear. The [V1.1/V2 comparison](../v2-qa/matched-contact.jpg) uses matched **local course cameras**: a station that moved downhill between versions is still viewed from the same 1.51 m eye height. [More evidence and limitations](../v2-qa/README.md).

| Final native suite | Views | Native draws | Compiled stages | Maps |
|---|---:|---:|---:|---|
| [Landscape](egl-stats.json) | 17 | 8,965 | 42 | full |
| [Portrait](portrait/egl-stats.json) | 8 | 3,586 | 42 | compact |
| [Full HD](hero/egl-stats.json) | 12 | 6,470 | 42 | full |
| [Detail](detail/egl-stats.json) | 4 | 2,234 | 40 | full |
| [Revision comparison](../v2-qa/v2-matched/egl-stats.json) | 8 | 2,244 | 42 | full |

All five suites loaded 76 real images, with no failed material URLs, GL errors or shader issues. Driver: native Mesa llvmpipe OpenGL ES 3.2; this exercises the **WebGL shader path**, not a hardware GPU benchmark. The [preview report](../v2-qa/preview.json) records the separate 15.00 s moving proof, original synchronized audio, source hashes and actual telemetry. [Reduced-detail Canvas2D frames](../v2-qa/fallback/report.json) exercise the separate fallback.

These are authored streets, not surveyed geometry or photogrammetry. The distant buildings and crowd figures repeat; gardens and hands remain stylized. No claim of a pixel match or physical-device frame rate.

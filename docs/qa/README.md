# What's actually on screen

These are **native captures of the playable game's real geometry, shaders, materials and first-person bike**, with the HUD hidden. No video frames, paintovers or promotional renders are substituted. `egl-stats.json` records the native-rendering checks; [reproduction instructions and limitations](../../tools/native-qa/README.md).

**Vegetation provenance.** All of the gameplay images in this gallery, the cockpit comparisons, the loading screen and the two release covers were freshly rendered from the corrected V1 build. Its trees are generated from independently seeded three-dimensional branches, twigs and foliage. No third-party preview image or traced silhouette is used. The [generator](../../tools/build_foliage.py) and [input-free provenance record](../../dist/assets/plants/ORIGINAL-CANOPY.json) accompany the game. A few enclosed or urban viewpoints yield identical image bytes because no canopy is visible.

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

Also captured from **moving simulated riders at 1920×1080**: [Pratone bank, 435 m](hero/egl-0435.jpg) and [Villa square, 1,710 m](hero/egl-1710.jpg). [Portrait, 430×860](portrait/egl-0122.jpg). These are images of reconstructed streets, not measurements or photographs of the real streets. Two supplementary full-HD captures (1,845 m and 1,912 m) were regenerated and retained locally, but are not included in this public source export. The [covered-passage view at 1,912 m](egl-1912.jpg) remains available.

**Fidelity checks.** Visual reviewers compared the production frames with the four publicly visible [stills of the named Insta360 POV](https://vivaraku.com/urban-downhill-pov/) and [course notes](../course-reference.md). Netting and parapet at the opening, brick orientation, masonry, handlebar cables, asymmetric glove colors, ramp/tunnel order, and the urban finish are recognizable. The real camera repeatedly looks more steeply into the immediate line. Distant buildings, repeated vegetation, spectator geometry, and the exact lower-street outlines are approximations. Texture scans and working physically based lighting do not make this a frame-identical or photographic city reconstruction.

The harbor background, when visible, includes an adapted crop of *Porto di Genova dal Righi* by Al*from*Lig, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); [source, adaptation details and attribution](../../dist/assets/materials/HARBOR-LICENSE.txt). The CC BY-SA attribution and share-alike terms for that background remain in effect. Other component credits are in [the art list](../../dist/assets/materials/CREDITS.txt).

## Acceptance notes

- The [12 landscape poses](egl-stats.json), [four portrait poses](portrait/egl-stats.json), [five moving full-HD poses](hero/egl-stats.json) and [three moving reference-detail poses](detail/egl-stats.json) were recaptured against the final production-source hashes. Each suite loaded the 62 game images and confirmed active reflection maps in both the world and bike scenes. Draw totals were 2,792, 745, 1,224, and 736 respectively. No native GL errors or shader compilation/link failures appeared.
- The [69-station moving survey](native-survey.json) covered all 14 course sectors, executing 16,137 native draws with 19 linked programs and 38 compiled shader stages, again with zero recorded errors. These numbers establish test coverage, not runtime speed. See [specific comparisons with the four source excerpts](../reference-comparison.md).
- Comparison with early captures caught a full 2×2 tree sheet displayed on each quad (hanging tree trunks), an unbound spectator atlas, a rectangular tunnel, a floating portrait viewmodel, and an almost white tire. New native frames confirm individual rooted canopy tiles, shaded spectators, an actual vaulted ceiling, dark patterned rubber, and visible front-frame continuity. At 430×860 the handlebar now crosses near the bottom of the image rather than its center.
- [Initial cockpit](cockpit/before-native.jpg) / [final cockpit](cockpit/after-native.jpg). World lighting and streetscape were improved in parallel; not an isolated material-exposure A/B.
- Residual visual limitations: distant housing has textured façades and roof variation but still has simple repetitive silhouettes, crowds repeat in a way a real spectator gallery does not, and gloves and bikes still look modeled. Judge these frames as a playable interpretation, not a literal reproduction of the footage.

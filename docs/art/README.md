# Caruggi Downhill | environment art

[Material study](material-contact-sheet.jpg) · [Race details](raceday-contact-sheet.jpg) · [Far façade](far-facade-study.jpg) · [Windows](window-contact-sheet.jpg) · [Door variants](door-contact-sheet.jpg) · [Spectators](spectator-contact-sheet.jpg) · [Surface sources](material-sources.json) · [Face source](spectator-sources.json) · [Asset checks](validation.json)

All assets load locally. The reference video informed staging, not textures. No video frames, sponsor logos or athlete likeness.

- 11 actual surface scans are from [Poly Haven (CC0)](https://polyhaven.com/license). Color, tangent directions, tile edges and map/detail resolution are prepared for the course.
- The original creuza material features thin transverse pink bricks, two broad gray stone courses, separate grout and relief. Vertical stone walls and horizontal flagstones use different scans. Steps use granite without its original square-tile grout; geometry creates their noses.
- Galvanized zinc spangle, rust, knurled grips, glove knit, enamel, road paint and groundcover are original. Neutral knits take per-instance colored dyes.
- Original off-white braided safety net: two cells per 13 cm; curved strands, knotted crossings and transparent air. The stepped guard uses birch veneer; the pale rose balustrade uses a separate rose-stone tile. A local metadata file lists the scales.
- The far-façade atlas arranges 30 individually dressed states across three neighboring wings, with colored shutters, wrought-iron balcony rails, curved rain cables and occasional flower boxes. It uses a single opaque texture.
- Four original shuttered windows include reflected glass, curtains, flaked wood, stone sills and a planter. Four original entrances have timber moldings, mail slots and hardware, brass bells, ornamental glazing or corrugated zinc. Four original wear masks cover spalling, drips, mineral salts and tyre scuffs.
- Eight original clothed racer-supporter poses are baked from 3-D to one 1024×512 sheet. Only the anatomical face topology comes from the [MakeHuman CC0 base](https://static.makehumancommunity.org/about/license.html); no actual spectator photographs. Body, clothing, hair treatment, accessories, poses, lights and cameras were made for this game.
- [Harbor photograph terms](../../dist/assets/materials/HARBOR-LICENSE.txt): real photograph by Al*from*Lig from Righi, cropped and lightly color matched under CC BY-SA 4.0. Not a 360° capture of the course; fade at edges of the south-facing view. Retain source and credits in derivatives.

## Runtime contract

The local assets/materials/manifest.json gives paths relative to itself. Albedo uses sRGB; normal (OpenGL +Y) and roughness are linear. Divide metre UVs by repeatMeters; road U across, V along. Repeat/mipmap surface tiles, 2–6× anisotropy as budget allows; use clamped UVs for the plate and inset each atlas cell. The nontransparent groundcover is not the tree cutout. Close surfaces use 1024/512/256 texture pixels; small materials use 512/256/128. Existing bundles run offline without building or third-party services.

## Reproduce

These release assets are already built. To rebuild: Python, NumPy, Pillow, SciPy; Blender 4.3 for the spectators; initial network access for credited CC0 scans, facial topology and the licensed harbor photograph. Subsequent builds use the source cache.

    python tools/build_materials.py
    python tools/build_architecture_art.py
    python tools/build_doors.py
    python tools/build_spectators.py
    python tools/build_course_details.py
    python tools/build_city_variation.py
    python tools/test_art_assets.py > docs/art/validation.json

The regression checks dimensions, encoded channels, repeat seams in both axes, tangent normal vector lengths, nonempty cell silhouettes, source count and panorama licensing. They do not establish device-specific FPS or a one-to-one reconstruction of the footage.

## Original vegetation

The four species in the [local atlas](../../dist/assets/plants/ligurian-canopy.webp) are made from individually seeded procedural trees and shrubs. The offline [generator](../../tools/build_foliage.py) uses only geometry, lighting and random seeds, with no external image or tracing. The [provenance and hash](../../dist/assets/plants/ORIGINAL-CANOPY.json) and [credits](../../dist/assets/plants/CREDITS.txt) accompany the artwork.

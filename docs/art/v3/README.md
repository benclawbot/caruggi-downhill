# Colori di strada: Caruggi V3

The repair is intentionally local, not a global saturation filter. Interleaved, district-specific limewash palettes give the street facets warmer yellow ochres, reds, rose, coral and terracotta, alongside cream, calm sage and occasional slate blue. Each pigment has three weathered shades. Sills, stone reveals and selected cornices remain lighter so the entire street does not look dipped in paint. The rose arch keeps its identifiable pink earth finish; skyline buildings use an independently softened color set.

V3 also removes the baked green dye from our existing original shutter albedo. The existing relief and roughness, modeled hinges, grain and chipped finish remain; vertex colors now provide bottle green, juniper, olive, sage, marine, oxblood, walnut and dove-gray paint. The same 75 shared textures are used, with zero new material slots or draw calls. Neighboring plaster receives slightly different grain scale and vertical phase without changing tile resolution, surface ownership or camera grading.

[Paired V2/V3 swatches from actual geometry](same-parcel-material-swatches.jpg) · [Parcel-by-parcel census](facade-color-audit.json) · [Diffuse color measurement and method](diffuse-chroma.json) · [Current texture budget](texture-budget.json) · [Decoded asset validation](validation.json)

**What was tested:** We took the tints actually emitted by the real building builder at the same 245 addresses in V2 and V3, then multiplied them by samples from the shipped scanned limewash. Distinct plaster tints go from 9 to 27. Median unlit CIELAB diffuse chroma rises from 22.25 to 33.97, without raising the saturation of roads, stone or sky. This diagnostic is not a headset, phone or image-quality score. The nine samples in the sheet are paired at identical parcel coordinates and use the identical plaster crop under neutral light; they are not gameplay screenshots. See the game's separate native A/B captures for the whole rendered frame.

Full and compact variants retain the same logical RGBA8 mip sizes as V2. Compact material-image downloads: 4,587,721 bytes; estimated material-only GPU allocation with all mip levels: 111,236,084 bytes. Actual hardware memory, app FPS and browser overhead are not measured by that calculation.

## Reproduce

    python tools/build_v3_pigments.py
    node tools/audit_v3_facade_color.mjs         # uses committed actual V2 measurements
    python tools/show_v3_pigments.py
    python tools/test_art_assets.py > docs/art/v3/validation.json
    node --test tests/facade-color-v3.test.mjs tests/material-bindings.test.mjs

To independently refresh the baseline fixture from an available V2 checkout, pass its directory to the audit tool. No gameplay/reference frames, stock color pictures or unlicensed assets are inputs. The V2 full PBR material licenses remain in the existing source lock and asset credits.

# V2 | surfaces at handlebar distance

These are game assets, not mock-ups or frames extracted from a video. See the route/renderer QA for actual in-game geometry and contact shadows.

- **Windows:** Four original, opaque recessed interiors with parted linen, partly lowered blinds, a sheer side curtain or an ochre drape. Soft reflections of opposite façades are an authored approximation, not real-time reflections. Each 512 px cell omits the outer shutters and central mullion: angled leaves and near casements are modeled. A separate roughness sheet controls glare. The inset starts with a dark drawn temporary texture, never a white pane.
- **Shutters:** Faded sage enamel, tiny localized scrapes, wood grain, a beveled blade profile, and separate normal and roughness maps. Ten blades per 59 cm vertically; the driver fits metre UVs to real hinge-side geometry rather than a complete flat window image.
- **Plaster and stone:** Original neutral and flaking limewash variants preserve per-building pigment, with pale crust, rain flow and granular islands. Retaining walls use a separately graded rubble and mortar relief. The close brick road, flat creuze, stair tread and stair nose use distinct maps.
- **Foliage:** Four original or seeded procedural canopies. [Provenance and output hash](../../../dist/assets/plants/ORIGINAL-CANOPY.json). No third-party website previews, footage or tree photos.

[Surface metadata](materials.json) · [Glass layout](window-insets.json) · [CC0 source data and locks](source-lock.json) · [Actual texture crops](joinery-and-stone.jpg) · [Validation](validation.json) · [Memory and transfer calculation](texture-budget.json)

## Device profiles

| Shared material maps | Full | Compact |
| --- | ---: | ---: |
| Download size of images | 12.11 MiB | 4.38 MiB |
| RGBA8 logical allocation, complete mip chains | 254.67 MiB | 106.08 MiB |
| Slots | 75 | 75 |

Budgets account for the exact files selected. They exclude framebuffer, temporary decodes, sky, environment lighting, shadows, geometry and driver overhead. Not a device-memory or FPS measurement. Adaptive on coarse-pointer devices and Light select compact; High uses full. Close lanes, worn limewash and the 4-cell window interior retain 1024 px albedo on compact. Other compact color sheets are at most 768 px; normal/roughness maps at most 384/256 px. Atlas cutouts retain transparency. CPU fallback never requests normal or roughness maps.

Material images load locally. Surface tiles use metric UVs and repeat; atlas cells clamp and inset. Albedo is sRGB; normals and roughness are linear. Repeating the same setting reuses the initial request; a profile change replaces only divergent files and disposes superseded textures. Missing optional textures retain the last valid preview/image where available, report URLs on the bank and warn in the console. Color arrives before auxiliary maps, with bounded concurrent decodes.

## Rebuild and validate

From the project root after the legacy art build:

    python tools/build_v2_surfaces.py
    python tools/build_v2_joinery.py
    python tools/build_v2_compact.py
    python tools/test_art_assets.py > docs/art/v2/validation.json
    node --test tests/material-bindings.test.mjs

Surface sources need their local cache or the credited full PBR downloads. Joinery is original and generated offline; compact files derive only from shipped textures. Python tests decode the full and compact assets, measure seam/normal quality, verify distinct glass cells, and recalculate the compact budget. JS tests exercise real route geometry and material bindings, dynamic profile changes and a missing image. These tests do not imply device-specific FPS or exact reconstruction of the filming locations.

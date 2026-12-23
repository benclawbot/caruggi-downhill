# World Tour: the courses you actually ride

All routes are game designs with independent three-dimensional centerlines, changing widths, grades, jumps, building layouts and physical surfaces. They are not GPS tracks, event reconstructions or unofficial copies of footage. The same bicycle, gravity and rider controls drive all four. Distance measures metres along the three-dimensional riding line. Speed and times below are fixed-step test rides, not travel predictions or hardware performance measurements.

| Route and original map | Distance and drop | What to look for and how it rides |
| --- | --- | --- |
| [Genoa · Righi–Zecca](maps/genova-righi-zecca.svg) | 2.20 km / 279 m | Original V4 course: brick *creuze*, timber stunts, steep stairs, a sheltered passage to the finish. Existing course/physics sources unchanged. |
| [Valparaíso · Escalera del Puerto](maps/valparaiso.svg) | 1.52 km / 216 m | Pick a line through painted stair streets and corrugated hillside homes. The stationary lift and cable alignment overlook the descent near 459 m; a mural and roof-deck transfer follow near 864 m. Harbor cranes meet the finish. Five jumps, 498 one-metre surface samples on stairs. |
| [Taxco · Callejón de Plata](maps/taxco.svg) | 1.28 km / 181 m | Brake into a pair of tight switchbacks, then leave the cobbles for a terrace lip. Whitewashed silver-workshop streets, iron balconies, terracotta roofs and a pink-stone double tower near 1,068 m. Four jumps; tighter maximum curvature than either other tour city. |
| [Lisbon · Alfama até ao Rio](maps/lisbon.svg) | 1.40 km / 122 m | A more flowing and less steep line. A modeled yellow tram stands on a physically separate siding near 406 m; tiled *miradouros* and blue-patterned façades open to a river-facing finish. Four jumps, with original dark-and-light *calçada* pebbles. |

### Reference, not replication

* Valparaíso: the [UNESCO World Heritage listing](https://whc.unesco.org/en/list/959/) describes the stepped natural amphitheatre, funiculars and inclined streets. [Chile Travel’s account of the real downhill event](https://chile.travel/en/blog/valparaiso-cerro-abajo-chiles-most-famous-urban-downhill/) and the [organizer's course preview](https://www.redbull.com/int-en/red-bull-valparaiso-cerro-abajo-preview) informed the rhythm of steps, narrow streets and launches.
* Taxco: [Mexico’s national heritage institute, INAH](https://www.inah.gob.mx/foto-del-dia/entre-plata-y-arquitectura-virreinal-el-esplendor-de-taxco) and [the tourism ministry](https://www.gob.mx/sectur/articulos/taxco-de-alarcon-guerrero?idiom=es) informed the white walls, balconies, silver district and pink quarry-stone church motif.
* Lisbon: the local tourism authority's descriptions of [Alfama](https://www.visitlisboa.com/en/places/alfama), [Santa Luzia's overlook](https://www.visitlisboa.com/pt-pt/locais/miradouro-de-santa-luzia) and [the tile trail](https://www.visitlisboa.com/en/lisbon-stories/18-azulejo-route/pois?page=1) informed the paving, tiled lookout and river-facing street composition.

The city-specific materials and artwork are authored locally, including corrugated sheet, empedrado, calçada, tiles and mural. No map imagery, municipal logo, photographer's picture or race footage goes into the terrain, maps or models. The harbor photograph on the original Genoa route is disabled on all three new cities, including the software fallback.

### Playability and construction evidence

* [Current tour geometry/ride report](tour-audit.json): 25,200 one-metre rider-clearance rays across both edges and the lane center (at 0.52 and 1.70 m); zero hits against the production static geometry. All three near/far building core sets are closed, consistently wound and of positive volume; zero non-finite or degenerate referenced triangles. Terrain vertices, including those beside water, agree across adjoining mesh cells. Gables, plinths, stepped lift bed and a denser second row ground the buildings on the hillsides.
* Six full deterministic steer/brake simulations: each stage at 120 Hz with proportional braking and at 30 Hz with on/off braking. All finish with no crashes or brushes; Valparaíso registers five landings, Taxco and Lisbon four each. Normalized 120 Hz times: 105.80 s, 100.34 s, 99.59 s. Tests also cast downward through the former holes at 449, 491, 1,224 and 772 m to prevent a visually open hillside returning.
* Maximum single streamed sector: 10,984 triangles (Valparaíso), 12,282 (Taxco), 12,698 (Lisbon). Heritages, planted sidewalks, buildings and course are collocated; unneeded segments release their geometry at runtime. These counts are **not a physical handset FPS benchmark**.
* Current Genoa control evidence: [architecture](genova-architecture.json), [closed buildings](genova-closed-buildings.json), [surface geometry](genova-surfaces.json). The older V4 captured output is preserved separately, not relabeled as V5.

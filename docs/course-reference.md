# Genoa: Righi to Zecca

This is an **original playable reconstruction**, not an official event product, exact GPX, licensed film replay, or turn-by-turn guide to riding the real city. The 2024 event can be identified confidently. No survey, measured obstacle plans, exact rider trajectory, or frame-by-frame camera solve was available. No photo, film frame, event-map artwork, sponsor logo, or audio from the reference is bundled.

![Original plan view and elevation profile of the playable course](course-profile.svg)

## What is grounded in the references

- **Location, camera and dimensions.** [Insta360's original Juanfer Vélez helmet-mounted POV](https://www.youtube.com/watch?v=iWWUSiERE2I) identifies the place, rider and stabilized perspective. The [organizer's 2024 event record](https://www.redbull.com/int-en/events/red-bull-genova-cerro-abajo-2024) and [City of Genoa's post-race account](https://smart.comune.genova.it/node/41638) establish a 2.2 km descent from Monte Peralto to Largo della Zecca; the City gives the more precise net drop of 279 m. These two dimensions are preserved in the playable centreline.
- **Route, not the tourist trail.** The [City's contemporaneous press release](https://smart.comune.genova.it/node/41617) and [2024 street-closure order, p. 1](https://www.genovasport2024.it/sites/genova2024/files/2024-10/Red%20Bull%20Cerro%20Abajo%20Genova%20-%20viabilit%C3%A0%20e%20AMT.pdf) establish the sequence from the Righi funicular terrace, along the Mura and San Simone, across Chiodo and Cavallo, down Gerolamo and Costa to Castelletto, Carbonara and the lower caruggi. The last streets include Raggio and Targa. The separately described **five-kilometre recreational cycling itinerary is not the race**.
- **Course map.** Reference-only views of the [organizer's 2024 spectator schematic](https://www.mtb-mag.com/wp-content/uploads/2024/10/4-5.jpg) and [street-plan overview](https://www.mtb-mag.com/wp-content/uploads/2024/10/Screenshot-2024-10-17-at-12.28.59.jpg), published together [here](https://www.mtb-mag.com/redbull-cerro-abajo-genova-il-percorso-e-la-diretta/), distinguish the long hillside traverse from the tightly folded lower streets. The original in-game map is derived from the actual **game geometry** rather than displaying these graphics.
- **Features and spatial rhythm.** [Course co-designer Diego Caverzasi's account](https://www.redbull.com/gb-en/red-bull-cerro-abajo-genova-italy-course) identifies successive start drops, a straight with a small obstacle, a first angled launch, a big air around 300 m later, a roughly half-turn corner, a wallride/S-bend, a crossing over a 10 m road, a scaffolded square jump, the second sharkfin, a covered passage, an enclosed courtyard and late stair landings. The organizer map names the eight landmarks in the table below. The City lists spectator areas by Chiodo, Costa, the Villa square and the finish; densities and individual spectator positions here are artistic.
- **What the POV actually looks like.** Four [still excerpts explicitly linked to the original film](https://vivaraku.com/urban-downhill-pov/) were visually inspected, not downloaded for redistribution. The opening chute has a grey wall with orange below and an ochre parapet supporting white square-mesh netting. A dark, slatted bank overlooks a lower landing beside pink stone balustrades and trees. Later lanes combine slim crosswise red brick courses with long grey stone nosings, pink stucco over grey plinths, rough masonry with metal handrails, and a plywood guard narrowing the gutter side. The cyclist's left glove reads pink-red and the right yellow against blue cuffs, with the front tyre and looping cables low in frame. These are visual references, not a claim to have watched every second or copied individual facades.

## Landmarks and authored stationing

All metre marks below are **game stations**, not surveyed coordinates or distances published for the individual obstacles.

| Game station | Landmark or change of character |
| ---: | --- |
| 0 m | Lanterna, at the Righi terrace. The first drops lead into a netted return. |
| 230 m | Small deck on the long San Simone creuza. |
| 438 m | Pratone bridge sharkfin: banking toward a landing below the gardens. |
| 738 m | Big Air with a View. Upper hilly road and opening city view. |
| 872 m | Cavallo hairpin. A small drop then leads into the brick lanes. |
| 1178–1256 m | Bank into a constricted S-bend with a shoulder drain guard. |
| 1361 m | Costa road gap; nominal crossing span 10 m. |
| 1711 m | Castelletto scaffold/drop in Piazza Goffredo Villa. |
| 1841 m | Carbonara sharkfin: banking between facades. |
| 1897–1928 m | Covered Incarnazione passage; exit opens into a courtyard. |
| 2013–2116 m | Short bank and San Nicolosio stair-drop sequence. |
| 2138 m | Lira gap. |
| 2200 m | Largo della Zecca finish. |

## Geometric choices for play

The route has 14 zones and 23 markers, including the start and finish, stair flights, a tunnel, two opposing sharkfins, a hairpin, banks and several ordinary drops. The **2,200 m measurement is true three-dimensional centreline length**, not flat map distance plus an arbitrary height scale. Authored broad turns and changing widths follow the structure of the spectator map; microcorner radii, azimuths, individual drops, buildings, exact surfaces and distance allocations are approximations. The tightest clear corridor is 2.18 m so a touch player can see and correct a line. The netted opening turns 82° over 21 m; 15–20 m alternatives caused a wall brush in the full regression descent. The largest game bend changes heading roughly 176°. Base terrain and temporary ramp inclines are distinguished: a temporary jump lip or rollback face can be much steeper than the typical street. Stairs use a smooth wheel-contact envelope with separate visual and tactile cues, not a per-tread camera teleport.

The terraced upper hillside has gardens, walls and brief downhill prospects; the lower caruggi use close building fronts, a low-lit vaulted section and crowd-filled recesses. There is **no sea/beach finish**. Building footprints, handrails, netting, and props must remain outside each station's declared clear width. Riders who do not clear a structure can keep playing over a continuous forgiving ground envelope. This is a gameplay choice, not physical guidance.

## Using the data

`dist/course.mjs` is an asset-free ES module. It exports `course`, `length`, `verticalDrop`, `sampleCourse`, `coursePoint`, `samples`, `features`, `zones`, `checkpoints` and `obstacles`. Both `course.sample(s)` and `sampleCourse(s)` use **s = metres travelled on the 3-D centreline**. Course right is positive lateral offset; the initial view faces world -Z; positive heading/curvature means turning right. `grade` is signed dy/ds (negative downhill). Positive bank lifts the outside, left edge on a right turn. The orientation basis is supplied for sampling meshes or cameras.

`sampleCourse(s).width` is rideable **full** width. `coursePoint(s,lateral,heightOffset)` places geometry on the banked road. The physical ground and ramps are encoded in `.y`; don't add ramp height a second time. `features[].lip` and `.gapTo` mark a deck's edge and the far edge of the nominal gap. `.from` and `.to` include the approach/settling ends. `surface` feeds audio/rolling response; `material` selects the transverse red-brick 'creuza' atlas for characteristic lanes and brick stair flights, and 'stair' for plain stone staircases. `checkpoints` exclude landings and sharp turns. Cosmetic protrusions must be outside the riding envelope unless given new explicit collision geometry.

**Run:** `node --test tests/course.test.mjs`. The tests verify the 3-D line length and net descent, geometry seams and basis vectors, absence of nonlocal road-strip intersections, edge orientation on banks, legitimate checkpoints, feature ordering, and ordinary ballistic separation/recontact at each authored lip. The projectile check validates the *shape*, not an actual-device playthrough or the accuracy of a rider's time.

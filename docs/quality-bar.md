# The quality bar

Decided by Alex on 2026-12-28, after seeing Nizami 50 (`src/nizami50.mjs`) in the game: everything goes in this direction, outside and inside, things, places and people. The aim is a street that convinces at eye level, in the spirit of Assassin's Creed's cities.

What follows is how to get there, learnt from that house. It is a working method: change it when something better is found.

## For everything

1. **Start from the real thing.** Look at photos of that very building, room, lamp or bench first. Note what is seen, what is guessed and the photo's year, in the file's header. Photos are reference: they stay out of the repo.
2. **Shape before paint.** What stands out or lies back by more than about 2 cm near the eye is geometry: frames, sills, mouldings, handles, folds. Not a line drawn on a flat wall.
3. **Light must touch it.** Shadows under ledges, darker hollows, reflections in glass. The city's sun shadows are about 1.8 m a pixel, so small things need their own: Nizami 50 finds them from a relief map of its front.
4. **Materials differ.** Stone, plaster, painted wood, iron, glass, cloth and skin each have their own grain, shine and wear. No bare flat colour near the eye.
5. **Signs of use.** Streaks under sills, dirt at the foot of walls, cables, AC units, plants, worn edges. Where they really are, not sprinkled evenly.
6. **Night too.** Everything is looked at by day, in low sun and at night.
7. **Judge beside the photo.** Same angle, eye height 1.7 m: photo, before, now. Say what still falls short.

## By kind

| What | The bar | Now |
|---|---|---|
| Fronts | Nizami 50 | It, the two arcade houses opposite, the five tall arches next to it (`src/tallArches.mjs`) and the 1890 house on the corner of Gogol Street (`src/cutCorner.mjs`). Every other ordinary house up to 48 m, and the houses counted on photos: relief fronts put together from the same kit when somebody comes within some 70 m (`src/streetFront.mjs`), with OSM's shops under their own names; what is not known of a house is drawn by lot. Soviet blocks have their own: panels and seams, stairwells with their doors and landing windows, blind ends; the satellite-derived houses (`gbaHouse` in `src/gbaCore.mjs`) are in too. Still painted: glass towers, houses with walls under 2.2 m, stepped towers, phones and light mode |
| Ground, kerbs, furniture | Setts, joints, wear; benches and lamps with real joints and castings | Scanned asphalt, slabs, earth and grass near by (`src/surfaceScan.mjs`). Within some 60 m of the eye pavements as they are built (`src/kerbsCore.mjs`, `src/kerbs.mjs`): kerbs of single granite stones, slabs or setts laid up to the walls, dropped at the zebras, earth or a grille round the trees, manholes, hatches and gullies. Guesses: which street has which paving, where the covers and gullies are. Yards, paths and stairs there too (`src/yardsCore.mjs`): lanes as one worn surface from wall to wall with gas pipes on posts, courts with concrete kerbs, earth and aprons, park paths of setts between edgings, real steps. Guesses: kerbs, pipes and weeds by lot. Every street lamp on a post at the kerb (`src/lampPostsCore.mjs`, `src/furniture.mjs`): cast columns in the centre, scrolled arms and tall poles on the avenues, wire poles with their wires in the lanes of low houses; benches, bins and lamps in the parks; hooded traffic lights. Guesses: which street has which lamp, where the wires go. Still plain: the Old City's stairs, road signs, bus stops, rubbish containers, phones and light mode (posts in a few faces, no wires) |
| Shop windows | Real goods and displays with depth, lit as shops are | Within 34 m real goods and dressed dummies behind the glass, by the kind of shop (`src/shopWindows.mjs`); the shelves on the rooms' walls, far windows, phones and light mode are still painted |
| Interiors | Skirting, door frames, fittings, lamps that light the room, things on the tables | The arcade's vaults (`src/arcadeInside.mjs`) are there; rooms are plain boxes |
| People | Natural proportions, faces, clothes with folds, varied age and build, natural walk and idling | Twelve people within 150 m, young and old, slim and heavy, a boy and a girl, some with bags or phones, walking, standing, talking, and in Nizami's walk-in shops and cafés sitting, eating, browsing, serving (`src/people.mjs`, `src/shopPeople.mjs`). Still to come: more faces, children in the shops; cartoon figures remain on phones and further off |
| Cars, buses, trains | Panel gaps, glass, wheels, lights, interiors seen through the windows | To be reviewed |
| Trees and plants | Bark, branches, leaves with light through them | Near by: scanned bark, branches, life-size leaves the sun shines through, on trees, palms and shrubs (`src/leafTrees.mjs`, `src/leafShapes.mjs`). Beyond 250 m, on phones and in light mode: rounded low-poly lumps |

## What it may cost

The game is a web page with about 200,000 buildings, so this cannot be everywhere at once.

- **By distance:** full detail near the eye, simpler further off, the present look far away.
- **As kits:** stone fronts are put together from `src/reliefKit.mjs` (laid out on the strip of `src/reliefKitCore.mjs`). A bracket, a window, a balcony or a coat is made once and used many times. Build the kit before the third copy. A new front goes through `front()` there and onto the list in `src/reliefWorker.mjs`: the page starts with it as seen from far off, and the full one is made in the background when somebody comes within 95 m and dropped beyond 140 m.
- **In order of what is seen:** the walkable centre first, then by share of the view (`scripts/list_buildings.mjs`).
- **Measured:** frame time and load time before and after each piece, several runs each. Switch the piece on and off many times in one page: separate runs vary by more than a house costs. Nizami 50 costs about 1.5 ms a frame close up at Retina size (within the noise), with 267,000 triangles near and 74,000 beyond about 60 m.
- **Phones and light mode** keep a lighter version, and are checked.

## Order of work (proposed)

1. Turn Nizami 50's parts into a kit and make it cheaper. *Done 2026-12-28.*
2. The arcade houses opposite, front and vaults. *Done 2026-12-28.* Then the two neighbours of Nizami 50: the five tall arches (LC Waikiki) *done 2026-12-29*, the house on Rəsul Rza next: *done 2026-12-29*, as the end of Nizami 50's wing, which it is. The Xaqani shopping centre next to it (ERNO, the shell porch, the ÇİNİCİ corner, the great entrance on Xaqani Street): *done 2026-12-29*. The house opposite at N. Rəfibəyli 24 (harpies under the corner balcony, the café behind open arches) and the domed press kiosk in the street: *done 2026-12-29*. Down the lane to Fountains Square the two houses beyond it, their terraces and the stairs to a shop below ground, *done 2026-12-29*. Across from it the four-storey house of scrolls, from the lane round its open corner and up Rəsul Rza to Nizami, with the passage through its corner: *done 2026-12-29*. Next to it down the lane the house over the covered passage, with Passage 145, the hotel stairs and the souvenir shop behind its arches: *done 2026-12-29* (its upper storeys are a guess from the houses on both sides). The last fronts to the square, from a public 360° photo of July 2021 and visitors' photos up to 2026: the four-storey house over the café Mado with its columned doorway and glass roof terrace, the narrow one beside it (a guess), the café on the corner; the covered passage now runs under them all, from Mado's tables to Rəsul Rza: *done 2026-12-29*. The corner house again, now with its front on Fountains Square and as it is in December 2026 (Popeyes, Khan, the Irish pub on its glazed roof): *done 2026-12-29*; its third and last bay on the square are guesses. Its front on Nizami, from two 360° photos of 2019 and one of December 2026 (Popeyes' door under the iron canopy, tables on both sides): *done 2026-12-29*; how far the tables reach is a guess. Next to it on Nizami the narrow house with its glazed bay over the café Özsüt (there since Casual Brasserie closed; seen in photos of June 2026), the four-storey Sapphire City Hotel, and its twin of seven axes over the restaurant Abrau-Durso, from 360° photos of 2018 and 2019 and guests' photos of 2023 and 2026: *done 2026-12-30*; guesses are the glass on the hotel's roof, where Özsüt's third arch is, what fills the twin's outer openings and how far its awnings reach. The 1890 corner house after the tall arches: *done 2026-12-29*.
3. People.
4. Shop windows (*done 2026-12-29*) and the rooms one can walk into.
5. Street furniture, paving, trees, vehicles.
6. The rest of the centre with the kit. *Ordinary houses, city-wide, in a first form 2027-01-01* (`src/streetFronts.mjs`; `?plainfronts` shows the page without them). *Soviet blocks and the satellite-derived houses done 2027-01-01.* *Kerbs and pavements in a first form 2027-01-01* (`?plainkerbs` shows the page without them). *Yards, footpaths and stairs in a first form 2027-01-01*, after 40 street photos (`src/yardsCore.mjs`; `?plainyards`). *Street furniture in a first form 2027-01-01*, after 48 more (`?plainfurniture`). Next: road signs, bus stops and rubbish containers, the plain trees by the kerbs.

`docs/realism-plan.md` says which building gets which style; this says how good each should look.

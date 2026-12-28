# MetaBaku

MetaBaku is a 3D model of Baku on the real clock and the real weather: sun, sky, rain, lit windows at night, the Flame Towers' LED show, and buses, metro and suburban trains moving on their real routes.

**Live demo:** https://metabaku.nomadic.al/

![The Seaside Boulevard, House of Government and Port Baku towers](docs/skyline.png)

## What's in it

- **City:** about 20,600 OSM buildings plus 184,100 low-rise ones from [GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas), roads, parks, the coastline and real terrain (SRTM). About 71,000 trees from the national greenery register, each at its registered position, shaped by species and sized by its measured height and trunk; click one for its inventory card. The woods the register skips (the western forests, the Botanical Garden, the bluff under Martyrs' Lane) have about 21,000 more, from a 1 m canopy height map and, where it predates the planting, a grid over the planted area.
- **Old City:** every roof inside the walls as the aerial imagery has it (642 of them, from OSM, satellite outlines and tracing), its lanes in setts, its mapped stairs, on a finer 5 m ground. Most heights are satellite estimates and the facades are generic; `scripts/old_city_houses.json` says where each outline and height comes from.
- **Palace of the Shirvanshahs:** its nine parts on OSM's outlines, shaped from photos, with the three courts at their own levels: go in by the lane gate on foot, down the steps to the tomb and the mosque, or up to the Divankhana's gallery (`src/shirvanshahsCore.mjs`; heights are read off photos, not surveyed). Near by, its four portals (the residence, the Divankhana, the tomb, the east gate) are each carved from one solid offline with [Manifold](https://github.com/elalish/manifold) (`scripts/build_carved_portals.mjs`; the scrollwork is a pattern, not a copy, and the inscriptions are left out); `?portal=plain` shows them without.
- **Monuments by the Maiden Tower:** the Bukhara and Multani caravanserais (walk in through the gates to the courts), the market square with its arcade and gravestones, the Haji Gayib bath-house and the footings of St Bartholomew's chapel, shaped from aerial imagery and photos on Wikimedia Commons (reference only). Only the Bukhara one stands on a mapped outline; the others' places are good to a metre or so and every height is an estimate (`src/oldMonumentsCore.mjs`, checked by `scripts/test_old_monuments.mjs`).
- **The Old City's other monuments:** the Khan caravanserai under its tent (walk in from the lane), Gasim bey's, the Palace of the Baku Khans with its gate tower, the Underground and Gasimbey baths, and the Beyler, Khidir, Chin, Ashur, Molla Ahmed and Mirza Ahmed mosques, on OSM's outlines (the last three on ones read off aerial imagery and photos) and shaped from the same sources. No heights are surveyed; of Gasim bey's only the front follows a photo, its other walls are a guess (`src/oldLandmarksCore.mjs`).
- **The Old City's houses:** 642 houses on their mapped outlines and heights, with windows and doors cut into the walls and a kit of iron balconies, şüşəbənd, steps, pipes and lamps, shaped from photos of listed houses there. Which house has which parts is drawn by lot (`src/oldHousesCore.mjs`, checked by `scripts/test_old_houses.mjs`), except on 25 houses, whose street fronts are copied bay by bay from Wikimedia Commons photos (`scripts/old_city_facades.json`; their heights are estimated from the storeys, carved ornament and crests are left out).
- **The Old City's street life:** shop, café and hotel signs over the doors nearest their OSM points (names in plain lettering, no logos), carpets hung out, copperware, café tables, parasols and electric carts, and wall and post lanterns that light the lanes at night. The street beside Gasim bey's is laid out from photos, the rest by rule and kept off the walkways (`src/oldLifeCore.mjs`, `scripts/old_city_life.json`, checked by `scripts/test_old_life.mjs`).
- **Landmarks:** Flame Towers, Heydar Aliyev Center, Crescent Hotel, Maiden Tower, the Old City wall (its surviving north and west runs) with the Double Gates, the funicular, stadiums, about 120 monuments and more, hand-modelled from photos and aerial imagery. The shapes are approximations.
- **Black City and the refinery:** about 350 oil tanks, the refinery's process units, columns and stack, and the larger sheds the building data lacks, traced on aerial imagery. Positions and sizes are approximate.
- **Transit:** about 210 bus routes, all metro lines and the Absheron suburban trains on OSM geometry (46 of the bus routes, which OSM lacks, on the Land Transport Agency's open data). The pavements by a metro station's doors are as busy as its turnstiles on that day of the week. Positions are simulated from timetables, not a live feed; the buses' timetables are estimates (each route's interval from its kind and carrier, first bus about 06:00, last between 21:30 and 00:30, fewer outside the rush hours), except the H1 airport express, which runs round the clock as published. Click a vehicle to follow it.
- **Bicycles:** the 57 km of bicycle lanes the Land Transport Agency lists, marked on the street and green where they cross one, and about 800 bicycle racks. The lanes lie where the agency drew them, by hand; a rack that its point puts on a carriageway stands on the pavement beside it.
- **Time and weather:** live, or a day in 60 seconds (`T`). Windows follow the hour: full in the evening, going out one by one towards midnight, few at three, offices dark after work. The moon is where it really is, in its real phase, and lights the city when it is up; the stars turn with the real sky (the brightest are real, the faint ones scattered). Weather from [Open-Meteo](https://open-meteo.com), refreshed every 15 minutes. Streets, squares and roofs get wet in rain, stay wet for a few hours after it, and go white in snow; `?weather=rain` (or `storm`, `wet`, `snow`, `clear`) shows that weather instead of the real one. At night the street and park lamps light the ground and the lower walls beside them.
- **Look:** plain daylight, or with `?look=90s` Baku as remembered from the 1990s: honey light, butter-coloured haze under a faded turquoise sky, amber windows, soft cartoon shading and brown ink lines round things, graded like an old colour print (`src/look.mjs`). The cars are Zhigulis, their estates and Nivas in the paints of the time, the taxis yellow, and washing hangs from the balconies. About 45,000 TV aerials stand on the flat roofs, turned to the TV Tower (not on phones); about a third of the buses are yellow Ikaruses; and some 300 kiosks by the bus stops are lit all night, some with Latin signs, some still Cyrillic (`src/antennas.mjs`, `src/busModel.mjs`, `src/kiosks.mjs`). Which roof, bus or stop has one is our guess; `scripts/build_kiosks.mjs` places the kiosks clear of houses, trees and pavements and `scripts/test_kiosks.mjs` checks them. The sun, weather and hour stay the real ones.
- **1898** (`Y`, or the slider at the bottom): a line across the screen, today on its left and Baku in 1898 on its right (`src/baku1898.mjs`; `?1898` opens there). Built plots, streets, gardens, the shore, the jetties and the horse tram's line are read off the city plan of 1898–1900 (`scripts/build_1898.py`), good to about 30 m. How a plot divides into houses, their storeys and fronts, and where the ships lie are our guess; the Old City is today's; the Alexander Nevsky cathedral (pulled down in 1936) is shaped from photographs, its height estimated. The sheds and walls in the yards are guessed too. On foot you meet the houses of 1898, not today's. "Step into a photo" stands you where a photographer stood and fades his picture into the model (`src/photo1898.mjs`; the spot is estimated). On that embankment phaetons, the horse tram and people go about, after the photograph and the plan's tram line; their number, make and ways are ours (`src/embankment1898.mjs`).
- **Film mode** (`6`, or the *film* button): a director cuts from shot to shot about the city: ahead of, beside and behind buses, a push in on a kiosk, the sun through the aerials, cranes and passes by the landmarks, between wide-screen bars (`src/director.mjs`). The lens adds the sun's glare and rays, streaks from the lamps and grain (`src/lens.mjs`); a round map turns with you (`src/radar.mjs`, `R` hides it, not on phones), and the name of a district or metro station comes up as you enter its part of the city (`src/areas.mjs`, `data/districts.json` from OpenStreetMap by `scripts/build_districts.mjs`). `scripts/test_film.mjs` checks the shots and the names.
- **Sound:** `M` or the ♪ button. Passing cars and buses, rain, wind, waves, gulls, fountains, footsteps and the metro from inside, all synthesized in the browser.
- **Notes:** `P` (or the ✎ button) pins a remark to a spot, with the view and a picture. They stay in your browser; copy them as text or download them with the pictures. A note's link (`#view=…`) reopens its view at its time of day.
- **Cameras:** free orbit (`1`), drone (`2`), ride the metro (`3`), walk (`4`, from the nearest street), fly (`5`; on a touch screen the left thumb moves, the right looks), and a sightseeing tour of 30 landmarks. `L` shows all controls.

## Run it

Static files, no build step:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

three.js, SunCalc and earcut load from CDNs.

Checks, no packages needed (Node 24+): `node scripts/scan_flicker.mjs` (opens the city in headless Chrome and lists places where two surfaces overlap and flicker, with links; `--at lat,lon --radius 300` for one area) `node scripts/test_flicker.mjs` (the scan's own rules) `node scripts/check_versions.mjs` (the `?v=` numbers on module imports; `--fix` corrects them) `node scripts/test_traffic.mjs` (drives the cars and fails if they overlap, snap round or jam) `node scripts/test_surface_weather.mjs` (how wet the ground is on made-up days) `node scripts/test_sound.mjs` (what is heard where) `node scripts/test_station_labels.mjs` (which metro names show) `node scripts/test_photo1898.mjs` (an old photo lies where it should) `node scripts/test_embankment1898.mjs` (nobody on the 1898 embankment drives into anything) `node scripts/test_trees.mjs` (trees registered at one point stand apart) `node scripts/test_city_walk.mjs` (people keep to the pavements, off the roads and out of the houses) `node scripts/test_crossings.mjs` (people cross at the zebras, cars stop for them, nobody is run over) `node scripts/test_bus_service.mjs` (when each route runs and how often) `node scripts/test_buses.mjs` (buses queue behind one another, without overlaps, jumps or red lights run) `node scripts/test_walk_start.mjs` (a walk starts on a street, not in a yard) `node scripts/test_notes.mjs` (the notes' links, text and .zip) and `node scripts/test_tower.mjs` (the Maiden Tower's stairs can be climbed and its door walked through).

## Rebuilding the data

`scripts/fetch_osm.sh` downloads the OSM extracts into `raw/` and rebuilds `data/`. Terrain, trees and GBA buildings have their own scripts in `scripts/`; the steps are at the top of each file. `node scripts/list_buildings.mjs` then lists every building with its name, address, height and how it is drawn so far, as CSV in `raw/building_list/`. Buses use `data/bus_routes.json` if present (not shipped), else `data/bus_routes_osm.json` built from OSM, with the routes OSM lacks added by `scripts/add_open_bus_routes.mjs`. `node scripts/mend_bus_routes.mjs <in.json> <out.json>` leads your own routes along the mapped streets where they cut across pavements and squares.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
- Bus routes missing from OSM: "Avtobusların hərəkət trayektoriyası", Azərbaycan Yerüstü Nəqliyyat Agentliyi, on the [Open Data Portal](https://opendata.az) (opendata.az), CC0. Their stops are the OSM stops along their way.
- Bicycle lanes and bicycle parking: "Velosiped zolaqlarının coğrafi koordinatları" and "Velosiped parkinq məntəqələrinin coğrafi koordinatları", Azərbaycan Yerüstü Nəqliyyat Agentliyi, on the [Open Data Portal](https://opendata.az), CC0. Built by `scripts/build_bike_lanes.mjs`.
- Metro ridership: "Metro stansiyaları üzrə gündəlik sərnişin gedişlərinin sayı", "Bakı Metropoliteni" QSC, on the [Open Data Portal](https://opendata.az), CC BY. Built by `scripts/build_metro_ridership.mjs`.
- Building heights and extra footprints: GlobalBuildingAtlas, Zhu et al. (2025), Earth System Science Data 17, 6647–6668, [doi:10.5194/essd-17-6647-2025](https://doi.org/10.5194/essd-17-6647-2025). Heights [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/); footprints from Microsoft Global ML Building Footprints and OSM, ODbL 1.0.
- Trees: [Greenery Inventory Portal](https://agac.az) (agac.az), Ministry of Ecology and Natural Resources of Azerbaijan and IDEA Public Union, non-commercial use. Built by `scripts/fetch_tree_inventory.mjs` and `scripts/build_tree_inventory.mjs`.
- Trees in those woods (`scripts/build_forest_trees.mjs`), and everywhere when `data/tree_inventory.json` is absent: Meta and World Resources Institute (2024), [High Resolution Canopy Height Maps](https://registry.opendata.aws/dataforgood-fb-forests/), CC BY 4.0; Tolan et al. (2024), [doi:10.1016/j.rse.2023.113888](https://doi.org/10.1016/j.rse.2023.113888).
- Baku in 1898: [plan of the city of Baku, 1898–1900](https://commons.wikimedia.org/wiki/File:Map_of_Baku_in_1898.jpg) by Col. von der Nonne, public domain. Photograph: [Alexandrovskaya embankment, 1898](https://commons.wikimedia.org/wiki/File:%D0%91%D0%B0%D0%BA%D1%83._%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F_%D0%BD%D0%B0%D0%B1%D0%B5%D1%80%D0%B5%D0%B6%D0%BD%D0%B0%D1%8F.%D0%A4%D0%BE%D1%82%D0%BE%D0%B3%D1%80%D0%B0%D1%84_%D0%90.%D0%9C%D0%B8%D1%88%D0%BE%D0%BD_1898.JPG) by A. Michon, public domain.
- Weather by [Open-Meteo.com](https://open-meteo.com), CC BY 4.0.
- Old City roofs neither OSM nor the satellite outlines have, and roof colours there: traced on Esri World Imagery (Esri, Vantor, Earthstar Geographics, and the GIS User Community).
- Terrain: SRTM (NASA / USGS, public domain) via [Terrain Tiles on AWS Open Data](https://registry.opendata.aws/terrain-tiles/).
- Maiden Tower geometry from Ramin Nəsrəddinzadə's [Maiden Tower simulator](https://github.com/nasraddinzade/maiden-tower-simulator): code Apache-2.0, data CC BY 4.0.
- Old railway station on 28 May square: ["Baku-Sabunchi-Surakhani Railway Station"](https://sketchfab.com/3d-models/baku-sabunchi-surakhani-railway-station-669ed1acd9554f07a4ceb5aa41c46523) by Karpulya, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); materials converted, compressed.
- Metro trains: ["81-717 numbered / 81-717 номерной"](https://sketchfab.com/3d-models/81-717-numbered-81-717-c89b6fd4794e4e319e40025b7e579928) by gildermanvladimir089, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); textures compressed, a middle car repeated for Baku's five-car trains.
- Karabakh Horses square: ["The Horse"](https://sketchfab.com/3d-models/the-horse-ecfe459c6baa4377b487f89c57569d5c) by aaadragon, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); three frames of its gallop posed as static bronze figures, textures removed.
- Metro car interior: ["Baku metro wagon blender cycles"](https://sketchfab.com/3d-models/baku-metro-wagon-blender-cycles-47f31fe192d74c9fa48dc8cc7cdb9d26) by ruzgvr96, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); simplified, compressed, window panes and outer box hidden.
- Eyyub Yaqubov walking the boulevard: ["Eyyub Yaqubov's head"](https://sketchfab.com/3d-models/eyyub-yaqubovs-head-0bcd15da9900446aa42b52e5712b4c8d) by Murad Nabiyev, Sketchfab Standard licence; simplified, glasses lenses removed, texture reduced, with a body grown from it (`scripts/build_eyyub.mjs`); the same head, cut at the neck, is on every walker near the camera (`scripts/build_crowd.mjs`) once the cheat code `eyyubyagubovich` is typed on the map (again to undo).
- Buildings from [SketchUp 3D Warehouse](https://3dwarehouse.sketchup.com/), used under its [General Model License](https://3dwarehouse.sketchup.com/tos), geolocated by their authors; ground plates (old Google Earth snapshots) removed, compressed by `scripts/import_warehouse.mjs`; their photo facades redrawn as flat colours of their own by `scripts/restyle_warehouse.mjs` (geometry unchanged):
  - Baku State Circus: [model](https://3dwarehouse.sketchup.com/model/61628569261d092e9c3aa586bd5727ed) by Optimus
  - Baku Business Centre: [model](https://3dwarehouse.sketchup.com/model/d79a1d0f7fad628c3b57208c4baa6192) by Tural C.
  - ISR Plaza: [model](https://3dwarehouse.sketchup.com/model/10be70c04927ec5f678d1c31d6fc8b20) by Tural C.
  - Kapital Bank: [model](https://3dwarehouse.sketchup.com/model/e5897266b193c0a7678d1c31d6fc8b20) by Tural C.
  - 28 May metro station: [model](https://3dwarehouse.sketchup.com/model/b345e901084a729d02961446ff0cd83) by Tural C.
  - Hajibeyov Baku Music Academy: [model](https://3dwarehouse.sketchup.com/model/6dee648e05bcb68d2a3a2d6c0c07d411) by Teymur H.
  - State Property Committee: [model](https://3dwarehouse.sketchup.com/model/3d257bb40f9c684c28d9312cf8e19ede) by Teymur H.
  - Turkish Martyrs' Mosque: [model](https://3dwarehouse.sketchup.com/model/b259de9846dc5af46f1a3a6335ac330b) by Alili Ramiz
  - Siniqqala Mosque (Muhammad Mosque): [model](https://3dwarehouse.sketchup.com/model/2195162d7dccb58a778dcb5523c590ef) by Murad A.
  - Supreme Court: [model](https://3dwarehouse.sketchup.com/model/6e99f3cadab3c3f82a3a2d6c0c07d411) by Teymur H.
  - State Russian Drama Theatre: [model](https://3dwarehouse.sketchup.com/model/2c2c8c33375a462c2a3a2d6c0c07d411) by Teymur H.
  - Central Bank of Azerbaijan: [model](https://3dwarehouse.sketchup.com/model/22c8812f37b5689354bb66a999543af2) by Alili Ramiz
  - Chirag Plaza: [model](https://3dwarehouse.sketchup.com/model/46e7dd92804c082a2a3a2d6c0c07d411) by Teymur H.
  - Baku City Police Department: [model](https://3dwarehouse.sketchup.com/model/b27e1a4df26a0b6728d9312cf8e19ede) by Teymur H.
  - Azerbaijan Railways headquarters: [model](https://3dwarehouse.sketchup.com/model/6d3bdec6085a02d72a3a2d6c0c07d411) by Teymur H.
  - Baku City Executive Power: [model](https://3dwarehouse.sketchup.com/model/2f17cf65347c740c2a3a2d6c0c07d411) by Teymur H.
  - Altes Plaza: [model](https://3dwarehouse.sketchup.com/model/90e58a8b45003f1dce9383f68b37e018) by Tural C.
  - Museum Center: [model](https://3dwarehouse.sketchup.com/model/419dc42cd9c2a1d128d9312cf8e19ede) by Teymur H.
  - RESPUBLIKA Hotel: [model](https://3dwarehouse.sketchup.com/model/44cb4fdc6ae41ef42a3a2d6c0c07d411) by Teymur H.
  - 225 school: [model](https://3dwarehouse.sketchup.com/model/f39c75c0a49eda76b5b21fc4e69ab2b4) by Huseyn
  - B.Nuriyev 16a: [model](https://3dwarehouse.sketchup.com/model/915278828ade16cc23df0e0c2781f4d6) by Nanit
  - Neftqaztikinti tresti: [model](https://3dwarehouse.sketchup.com/model/4494a651-434e-4635-a906-f597b93fc244) by Qorkhmaz Jav
  - School #6, Baku: [model](https://3dwarehouse.sketchup.com/model/6485e67ac39d87dff93fac323458d3d5) by Murad A.
  - House 2: [model](https://3dwarehouse.sketchup.com/model/a0d99ec9f63b0fdcf4f80fe701a4967c) by Alili Ramiz
  - DEDRX: [model](https://3dwarehouse.sketchup.com/model/accec840b35dd7e3c8bfb224ac35a952) by Rustam Kazim
  - Residential complex: [model](https://3dwarehouse.sketchup.com/model/17f17a81ccc532ee28d9312cf8e19ede) by Teymur H.
  - INFORMATION TECHNOLOGIES AND DATA MANAGE: [model](https://3dwarehouse.sketchup.com/model/86f7b80f-8c16-4fab-8854-d2c3a01c3618) by Teymur H.
  - Elmalr29: [model](https://3dwarehouse.sketchup.com/model/f05d383e53044c3a3356da06127cf844) by mlgroup.az
  - 267 Nömrəli orta məktəb: [model](https://3dwarehouse.sketchup.com/model/2b28282170672b30a4542e706891a889) by Sabuhi
  - 15 mərtəbə: [model](https://3dwarehouse.sketchup.com/model/ade58d9e4248767ef34ddbca80cde56b) by Optimus
  - AzeriQaz (SOCAR): [model](https://3dwarehouse.sketchup.com/model/1b8f6be1112241882a3a2d6c0c07d411) by Teymur H.
  - Central Election Commission: [model](https://3dwarehouse.sketchup.com/model/153fa54995c30be92a3a2d6c0c07d411) by Teymur H.
  - Residential block: [model](https://3dwarehouse.sketchup.com/model/c4847cd5f07cbe7728d9312cf8e19ede) by Teymur H.
  - Elmlar2: [model](https://3dwarehouse.sketchup.com/model/77a3a87d8da2f716306fccccdbefb2aa) by mlgroup.az
  - Nəsirəddin Tusi adına Klinika: [model](https://3dwarehouse.sketchup.com/model/348b72130b106dfb17161c5721dfa78f) by N.TUSI KLINI
  - H.Cavid pr.54: [model](https://3dwarehouse.sketchup.com/model/599b63cd86b2d9ac49f171d4bc6dd66) by mlgroup.az
  - Respublika Perinatal Mərkəzi: [model](https://3dwarehouse.sketchup.com/model/592b4f636c880fa428d9312cf8e19ede) by Teymur H.
  - Дом Гаджинского: [model](https://3dwarehouse.sketchup.com/model/9da1253366f5697928d9312cf8e19ede) by Teymur H.
  - Дом около гостиницы "Бакы": [model](https://3dwarehouse.sketchup.com/model/aea02f8a9c32800f2a3a2d6c0c07d411) by Teymur H.
  - Жилой комплекс Azinko Holdinq (дом1): [model](https://3dwarehouse.sketchup.com/model/b8001f987534482c2a3a2d6c0c07d411) by Teymur H.
  - Kindergarden at Yasamal: [model](https://3dwarehouse.sketchup.com/model/e6ac346e8d93abe642dbb1ff8e17ac2) by Huseyn
  - "Mirvari" kafesi ( кафе "Жемчужина"): [model](https://3dwarehouse.sketchup.com/model/5970b54bdc238b0228d9312cf8e19ede) by Teymur H.
  - House 3: [model](https://3dwarehouse.sketchup.com/model/cf1c6e78a7daaa744be97e2e28b1927d) by Alili Ramiz
  - Azerbaijan Republic State Migration Serv: [model](https://3dwarehouse.sketchup.com/model/a7bed5bc24a89b012a3a2d6c0c07d411) by Teymur H.
  - Жилой комплекс AZINKO: [model](https://3dwarehouse.sketchup.com/model/201d3b40a8fd237928d9312cf8e19ede) by Teymur H.
  - AZINKO: [model](https://3dwarehouse.sketchup.com/model/32f46273a19bd4f428d9312cf8e19ede) by Teymur H.
  - Дом возле Гагаринсокого моста: [model](https://3dwarehouse.sketchup.com/model/c894cb02c8f17ea62a3a2d6c0c07d411) by Teymur H.
  - ARAL GROUP  ,ESRA PLAZA,   BAKI  AZERBAY: [model](https://3dwarehouse.sketchup.com/model/aec702aeb0476f997ea30b45d1e6f8c4) by Tural C.
  - Lutheran Church of the Saviour: [model](https://3dwarehouse.sketchup.com/model/55fa18010af0e7092a3a2d6c0c07d411) by Teymur H.
  - Residential block: [model](https://3dwarehouse.sketchup.com/model/10ed808d6b2ebd962a3a2d6c0c07d411) by Teymur H.
  - Boulevard carousel: [model](https://3dwarehouse.sketchup.com/model/a24b5f02dfb59d092a3a2d6c0c07d411) by Teymur H.
  - Heydar Aliyev Center: [model](https://3dwarehouse.sketchup.com/model/09448072-d32f-4e94-8401-20454470de9c) by R'chitectural D'
  - Heydar Aliyev Palace: [model](https://3dwarehouse.sketchup.com/model/1bc968a34ab04ce28d9312cf8e19ede) by Teymur H.
  - Ministry of Labour and Social Protection: [model](https://3dwarehouse.sketchup.com/model/b4de3e41343f1c162a3a2d6c0c07d411) by Teymur H.
  - AZURE Yeni Həyat: [model](https://3dwarehouse.sketchup.com/model/89b1b5d0c346f36aafbf15b2d31b847d) by MikeIvy
  - School 247 on Həsən Seyidzadə street: [model](https://3dwarehouse.sketchup.com/model/10ecef5a22b9495df916c17a8d98e70f) by Shaig Agayev
  - Courtyard blocks on Hazi Aslanov: models [1](https://3dwarehouse.sketchup.com/model/42e8f113f45f791e709162b0ce6fb796), [2](https://3dwarehouse.sketchup.com/model/50aacb26539e10eb709162b0ce6fb796), [3](https://3dwarehouse.sketchup.com/model/60d2ce173a155c9c709162b0ce6fb796), [4](https://3dwarehouse.sketchup.com/model/9a6cbd3dabc55606709162b0ce6fb796) by sendercorp
  - University of Economics, second teaching building: [model](https://3dwarehouse.sketchup.com/model/394801d2e590bcb757743d8980cc36ed) by Tural C.
  - AFEN Plaza: [model](https://3dwarehouse.sketchup.com/model/11ef962d202dba0030929c39ef04fbc5) by SH M.
  - Crystal Plaza: [model](https://3dwarehouse.sketchup.com/model/d8d5584613efe65428d9312cf8e19ede) by Teymur H.
  - Azinko residential complex, tower 2: [model](https://3dwarehouse.sketchup.com/model/ef27eef7d01b1e612a3a2d6c0c07d411) by Teymur H.
  - School No. 141: [model](https://3dwarehouse.sketchup.com/model/f550d5122d1554c7e6098c2979f51258) by Optimus
  - Office building: [model](https://3dwarehouse.sketchup.com/model/ua1d8d1e7-dab1-46c1-8edf-bffe8d2b4f69) by Fuad K.
  - Baku International Bus Terminal: [model](https://3dwarehouse.sketchup.com/model/df81db47-c142-4e8b-a623-7346e83302e4) by Ismayil Z. (not geolocated by its author: placed on its OSM outline by best overlap, its forecourt and approach roads cut off)
  - Bibi-Heybat Mosque: [model](https://3dwarehouse.sketchup.com/model/35efd423bc02993628d9312cf8e19ede) by Teymur H. (in place of the one drawn from photos)
  - Murad Hotel: [model](https://3dwarehouse.sketchup.com/model/u3f41b8cd-1150-4ddd-a967-cc186c0a62e8) by Shaig Agayev
  - Copies of the two five-storey block models (House 2, House 3) also stand on 50 other blocks of the same outline (`scripts/reuse_blocks.mjs`)
- Built with [three.js](https://threejs.org), [SunCalc](https://github.com/mourner/suncalc) and [earcut](https://github.com/mapbox/earcut). Inspired by [Mini Tokyo 3D](https://github.com/nagix/mini-tokyo-3d).

Code: MIT. Data: ODbL; data derived from GlobalBuildingAtlas (building heights in `data/buildings.json`, all of `data/buildings_gba.json`) is also under CC BY-NC 4.0, so non-commercial use only.

---

Made by [Alex Zeynalov](https://nomadic.al/). More about this project: [nomadic.al/projects/metabaku](https://nomadic.al/projects/metabaku/).

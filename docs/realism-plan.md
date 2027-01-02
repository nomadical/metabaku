# Plan: a more realistic city

Written 2026-12-26 from the code and data on `main` (846eb6b). "Share of the view" is `scripts/list_buildings.mjs`'s measure: how much of what is seen from 1,359 viewpoints (the tour, the main streets) a building fills. It is rough, and good for putting things in order.

## Where the view goes today

| Drawn as | Share of the view |
|---|---|
| Plain, generic facade | 72.1% |
| Old City houses | 10.3% |
| Our own models | 7.2% |
| Fronts from photos | 5.8% (0.5% more in open branches) |
| Downloaded models and their copies | 4.0% |

So the generic facades come first: they are most of what anyone sees. Downloaded models matter for ownership and consistency more than for looks.

## 1. Generic facades, by real style

**What is wrong now**

- 580 buildings are drawn as blue glass towers only because they are 45 m or taller and the map does not say what they are. 63 have a name, and about half of those names are housing complexes (MTK, Residence, YK). The rule is in `palette.mjs` and `surfaceDetail.mjs`.
- "Mixed", the look of every untyped building, is the largest group: 32% of the view. Its colour is drawn by lot (limestone, ochre, peach, pale blue, mint, white), whatever the district.
- The map cannot settle it: of 20,616 buildings 9 have a start date, 12 a material and 6 a colour. 14,374 have storeys.

**Steps**

1. **Sample.** About 200 buildings, spread by district, height and footprint, weighted by share of the view. For each, from street panoramas: style, wall material, colour, balconies, ground floor, roof. Kept in `scripts/style_sample.json` with the source and date. Commons is enough for the centre only: it has 500+ geotagged photos round Nizami street, 5 in the 3rd microdistrict, none in Badamdar.
2. **Define the styles** from the sample, not beforehand. Expected: oil-boom stone, Stalin-era, khrushchevka, nine-storey panel, late-Soviet tower, 2000s-on stone-clad housing tower, glass office, private house, shed or works.
3. **Assign.** Rules on height, storeys, footprint, district and neighbours, fitted on 150 of the samples and tested on the other 50. A building seen in a photo keeps what was seen.
4. **Draw.** Replace the 45 m rule first; then the missing styles in the facade shader, colours by style and district.
5. **By hand for the top.** The first 200 of `ranked.csv` hold 20% of the view: fronts from photos, in batches of ten as now.

**Done when** the held-out 50 get the right style at least 80% of the time, and no housing in the sample is drawn as glass.

**So far (2026-12-27):** not reached for the two stone styles. Of 40 buildings their rules had picked, 18 could be seen in panoramas and 10 were right: 4 of 6 Stalin-era, 6 of 12 new stone (`scripts/style_check.json`). The map data does not tell the wrong ones apart, so the way on is looking at more buildings, the most visible first, not finer rules.

## 2. Downloaded models

At the start 77 from 3D Warehouse (19 MB), 50 copies of two of them, and the old railway station from Sketchfab; 29 are left (2026-12-30).

- **A. Drop to a generic or photo front:** plain housing, schools and offices that fill almost none of the view (House 2, House 3 and their copies, Hazi Aslanov 1-4, Azinko, the schools). Needs step 1's styles first, or they get worse.
- **B. Fronts from photos:** ordinary box-shaped buildings in view: City Executive Power, the Hajinski house, School 6, ISR Plaza, Central Bank, Museum Center, Kapital Bank, Railways headquarters, Supreme Court.
- **C. Own models:** shapes a front cannot carry, in order of view: Flame Towers, JW Marriott Absheron, Carpet Museum, İçərişəhər station, Mugham Center, Park Bulvar, Dalğa Plaza, Puppet Theatre, then the circus, the bus terminal, the mosques, the Lutheran church, the Heydar Aliyev Center's shell and the old station.
- **D. Own models, prominent buildings no list named (added 2026-12-28), before A:** Heydar Aliyev Palace, the Russian Drama Theatre, the Music Academy, 28 May metro station, the State Property Committee, Baku Business Centre, the Mirvari café and the carousel on the boulevard. Built with `src/buildKit.mjs`.

Done: the Flame Towers (2026-12-27, `src/flameShape.mjs`; glass, foot and podium redone 2026-12-28, `src/nightLayers.mjs`, `src/flamePodium.mjs`), the JW Marriott Absheron (2026-12-27, `src/marriott.mjs`), the Carpet Museum (2026-12-27, `src/carpetMuseum.mjs`), the İçərişəhər station (2026-12-27, `src/oldCityStation.mjs`), the Mugham Center (2026-12-27, `src/mughamCenter.mjs`), Park Bulvar (2026-12-27, `src/parkBulvar.mjs`), Dalğa Plaza (2026-12-27, `src/dalgaPlaza.mjs`), the Puppet Theatre (2026-12-28, `src/puppetTheatre.mjs`), the circus (2026-12-28, `src/circus.mjs`), the bus terminal (2026-12-28, `src/busTerminal.mjs`), the Martyrs', Sınıqqala and Bibiheybət mosques (2026-12-28, `src/cityMosques.mjs`), the Lutheran church (2026-12-28, `src/lutheranChurch.mjs`), the Heydar Aliyev Center (2026-12-28, `src/heydarAliyevCenter.mjs`), the old station (2026-12-28, `src/oldStation.mjs`). That ends list C. From list B, drawn whole because a front alone could not carry its tower: the City Executive Power (2026-12-28, `src/cityExecutive.mjs`), the Hajinski house with the house joined to it (2026-12-28, `src/hajinskiHouse.mjs`), School 6 (2026-12-28, `src/school6.mjs`), ISR Plaza (2026-12-28, `src/isrPlaza.mjs`), the former Central Bank (2026-12-28, `src/centralBank.mjs`), the Supreme Court (2026-12-28, `src/supremeCourt.mjs`, the first built with `src/buildKit.mjs`: a full version for near by with its own fine shadows), the Museum Center (2026-12-28, `src/museumCenter.mjs`), Kapital Bank (2026-12-28, `src/kapitalBank.mjs`), and the Railways headquarters (2026-12-28, `src/railwaysHq.mjs`). From list D: Heydar Aliyev Palace (2026-12-28, `src/aliyevPalace.mjs`), the Russian Drama Theatre (2026-12-28, `src/russianDrama.mjs`), the Music Academy with its Opera Studio and the Hajibeyov monument (2026-12-29, `src/musicAcademy.mjs`, `scripts/build_hajibeyov.mjs`), the 28 May metro station's entrance hall with the beds before it (2026-12-29, `src/metro28May.mjs`), the State Property Committee's tower (2026-12-29, `src/stateProperty.mjs`), Baku Business Centre (2026-12-29, `src/businessCentre.mjs`), the Mirvari café (2026-12-29, `src/mirvari.mjs`), the castle carousel on the boulevard, turning (2026-12-29, `src/carousel.mjs`). From list A, compared pair by pair with the city's own fronts (2026-12-30), 16 gone with all 50 copies, as they were blank, blotchy, a blurred photo or no better than the front in their place: House 2 and 3, Hazi Aslanov 1-4, schools 225, 267 and 141, the Yasamal kindergarten, the Neftqaztikinti trust, B. Nuriyev 16a, DEDRX, an office building, one residential block and the University of Economics' second building. Azəriqaz followed as an own model with the stone house beside it (2026-12-31, `src/azeriqaz.mjs`), then the State Migration Service (2026-12-31, `src/migrationService.mjs`) and the house with the round loggias under the Old City (2026-12-31, `src/loggiaHouse.mjs`), then the tall house with the two dark oriels by the "Bakı" hotel (2027-01-01, `src/orielTower.mjs`), then Baku Palace with the Museum of Modern Art by the Gagarin bridge (2027-01-01, `src/bakuPalace.mjs`), then the Central Election Commission (2027-01-01, `src/electionCommission.mjs`), then the Baku City Main Police Department (2027-01-01, `src/policeHeadquarters.mjs`), then the Ministry of Labour and Social Protection (2027-01-02, `src/labourMinistry.mjs`). The other 21 stay until they have an own model or a photo front: towers whose height and outline the front loses (Azinko, Elmlar, Azure, Altes Plaza and others), and offices, ministries, hotels, a school and a clinic the front would turn into flats.

Each replacement is compared with photos and the old model from the same view before the old file and its credit go. Shapes are made from photos and the map's outline, not traced from the downloaded model.

## 3. Monuments

131 stand; 65 have a specification from sources, 66 are guessed from a type and a name. All figures are low-poly mannequins.

1. Research the 66: form, height, pedestal, facing. Some may be plaques or gone.
2. Better figures for all: a smoother body, real drapery, faces with features, bronze that is worn on the edges. Near the camera only, today's figures beyond.
3. The best known by hand: Nizami, Natavan, Sabir, Nasimi, Fuzuli, Vurghun, Narimanov, Jabbarly. Pedestals and reliefs can be carved with Manifold, like the palace's portals.

Limit: a likeness of a face is not promised from photos alone.

## 4. Trees

71,102 registered trees of 181 species are drawn in seven shapes made of faceted lumps. Position, species and mostly height are real already (62,634 heights), so only the look has to change.

1. About ten species models. By genus the largest are pine with Eldar pine (17,100), cypress (16,500), olive (4,700), plane (4,600), ailanthus (2,300), mulberry (2,000).
2. Made offline with [EZ-Tree](https://github.com/dgreenheck/ez-tree) (MIT; branches, leaf cards, several levels of detail), tuned to photos of Baku's trees, baked to files. Nothing new to run on the page. *Since 2027-01-02 with [TreeGen Studio](https://github.com/SamG-Coder/ProcThreeTree) (MIT) in its place: each species' own branches, twigs and leaves.*
3. Leaf-card trees near by, a simpler level to about 250 m, today's lumps in matching colours beyond.
4. Trial first: Eldar pine and plane on one stretch of the boulevard, with `?trees=plain` to compare.

**Risk:** leaf cards are costly to draw. The trial is measured on a desktop and a phone, and stops there if it is too slow.

## Order

1. The 45 m glass rule, with the 200-building sample.
2. The tree trial (independent of the rest).
3. Styles assigned and drawn; ranked batches go on alongside.
4. Downloaded models: B and C by share of the view, A once the styles are in.
5. Monuments: research, figures, then the eight by hand.

Each step is its own branch and pull request.

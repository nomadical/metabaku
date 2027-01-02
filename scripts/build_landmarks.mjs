// build_landmarks.mjs — the few OSM objects that get hand-made models -> data/landmarks.json
//
//   osmium getid -r raw/baku.osm.pbf w249204041 w1375055417 r19380164 n2632141262 n3745028382 w901738189 w299418016 w357399633 w152193991 w997697649 w153131528 r2864616 w674677959 w687226634 w687226633 \
//     w178464252 w178464250 w1124802925 w178464251 w1124802926 w1124802924 w732972138 w152301644 w399442046 w387570161 w387570160 w1312434909 w1312434907 \
//     w152192792 w152192493 w1376705837 w356483868 w174900792 w299418024 w337131956 \
//     -o raw/landmarks.osm.pbf --overwrite
//   osmium export raw/landmarks.osm.pbf -f geojson -a type,id -o raw/landmarks.geojson --overwrite
//   node scripts/build_landmarks.mjs raw/landmarks.geojson data/landmarks.json
//
// Positions and footprints are OSM (ODbL). Heights not in OSM come from published figures.

import fs from 'node:fs'
import { coastRuns } from './coast.mjs'

const [inPath, outPath] = process.argv.slice(2)
const fc = JSON.parse(fs.readFileSync(inPath, 'utf8'))
const r6 = v => +v.toFixed(6)
const pick = (type, id, geom) => fc.features.find(f => f.properties['@type'] === type && f.properties['@id'] === id && (!geom || f.geometry.type === geom))
const outer = f => f.geometry.coordinates[0][0].map(([x, y]) => [r6(x), r6(y)])
const centroid = ring => {
	const n = ring.length - 1
	return ring.slice(0, n).reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]).map(r6)
}
// least-squares circle through the outline's vertices near radius R (algebraic Kasa fit, two passes)
function fitDrum(ring, R) {
	const kx = Math.cos(40.37 * Math.PI / 180) * 111320, ky = 110540
	let [cx, cy] = centroid(ring)
	for (let pass = 0; pass < 3; pass++) {
		const pts = ring.slice(0, -1).map(([lon, lat]) => [(lon - cx) * kx, (lat - cy) * ky]).filter(([x, y]) => Math.abs(Math.hypot(x, y) - R) < (pass ? 1.5 : 4))
		if (pts.length < 4) break
		// solve x^2+y^2 + D x + E y + F = 0
		let Sxx = 0, Sxy = 0, Syy = 0, Sx = 0, Sy = 0, Sz = 0, Sxz = 0, Syz = 0, n = pts.length
		for (const [x, y] of pts) { const z = x * x + y * y; Sxx += x * x; Sxy += x * y; Syy += y * y; Sx += x; Sy += y; Sz += z; Sxz += x * z; Syz += y * z }
		const A = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], B = [-Sxz, -Syz, -Sz]
		const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
		const d0 = det(A), col = (i) => A.map((row, r) => row.map((v, c) => c === i ? B[r] : v))
		const D = det(col(0)) / d0, E = det(col(1)) / d0
		cx += -D / 2 / kx; cy += -E / 2 / ky
		console.log('maiden drum fit pass', pass, 'points', n, 'radius', Math.sqrt(D * D / 4 + E * E / 4 - det(col(2)) / d0).toFixed(2))
	}
	return [r6(cx), r6(cy)]
}
const point = f => f.geometry.coordinates.map(r6)

const flag = pick('node', 2632141262)
const tv = pick('way', 1375055417, 'MultiPolygon')
// the boulevard's sea wall: the coastline the city draws (data/water.json, OSM) from just north of Deniz Mall
// to the Port Baku marina and along White City Boulevard, moved 0.8 m inland (away from the sea polygon)
function boulevardRail() {
	const sea = JSON.parse(fs.readFileSync('data/water.json', 'utf8')).sea
	const inSea = ([x, y]) => { let c = false; for (let i = 0, j = sea.length - 1; i < sea.length; j = i++) { const [xi, yi] = sea[i], [xj, yj] = sea[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c } return c }
	const KX = Math.cos(40.37 * Math.PI / 180) * 111320, KY = 110540
	const line = (x0, x1, y0, y1) => { const run = sea.filter(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1)
	return run.map((p, i) => {
		const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)]
		const dx = (b[0] - a[0]) * KX, dy = (b[1] - a[1]) * KY, l = Math.hypot(dx, dy) || 1
		let n = [-dy / l, dx / l]
		if (inSea([p[0] + n[0] * 3 / KX, p[1] + n[1] * 3 / KY])) n = [-n[0], -n[1]]
		return [r6(p[0] + n[0] * 0.8 / KX), r6(p[1] + n[1] * 0.8 / KY)]
	}) }
	// and White City Boulevard's quay, from the Port Baku marina east to the end of the park (w355301699)
	// and the Bayil seafront: the bay from Dəniz Mall south to the Flag Square marina (coast.mjs splits the
	// run where the shore leaves the box, so it does not cut across the headland)
	return { lines: [line(49.8255, 49.8562, 40.359, 40.374), line(49.8636, 49.8879, 40.369, 40.3762), ...coastRuns(49.836, 49.8425, 40.3445, 40.3592, 0.8, 2)] }
}
const out = {
	source: 'OpenStreetMap contributors (ODbL); heights not in OSM from published figures',
	// National Flag Square: OSM gives flag 80 x 40 m; the pole is 162 m tall
	flagpole: { at: point(flag), h: 162, flagW: +flag.properties['flag:width'] || 70, flagH: +flag.properties['flag:height'] || 35 },
	// Baku TV Tower: 310 m to the antenna tip, restaurant pod at ~175 m
	tvTower: { at: centroid(outer(tv)), h: +tv.properties.height || 310 },
	// the Parachute Tower on the boulevard (1936): OSM node 4720927490, 75 m
	parachuteTower: { at: [49.8440045, 40.3685653], h: 75 },
	// Baku Eye: 60 m wheel on the Boulevard
	bakuEye: { at: point(pick('node', 3745028382)), d: 60 },
	// Crystal Hall: faceted LED facade, ~25 m
	crystalHall: { ring: outer(pick('way', 249204041, 'MultiPolygon')), h: 25 },
	// Heydar Aliyev Center: one flowing shell, 74 m at its highest. OSM's outline; the sheet's edge and heights, in metres from
	// the north corner along the north-west side and across, from published elevations and photos (src/heydarAliyevCenter.mjs)
	heydarAliyevCenter: { ring: outer(pick('relation', 19380164)), h: 74, at: [49.867642, 40.396951], turn: 221.8, hand: -1, well: [118, 37, 12, 4.5], doors: [[100, 80, 10], [176, 57, 10]], edge: [[0, 0, 40, 0, 0, 72], [1, 0, 72, 0, 7], [8, 0, 73, 0, 7], [17, 0, 70, 0, 7], [25, 0, 63, 0, 7], [35, 0, 51, 0, 7], [45, 0, 41, 0, 7], [60, 0, 30, 0, 7], [70, 0, 25, 0, 7], [78, 0, 22, 3, 7], [98, 0, 16, 5, 6], [120, 0, 16.5, 6, 6], [136, 0, 18, 5.5, 6], [156, 0, 19, 3, 6], [168, 0, 18.5, 0.5, 5], [175, 1, 16, 1, 3], [176, 6, 17, 14.6, 0], [175.5, 15, 15, 12.6, 0], [174.5, 26, 7, 4.6, 0], [173.5, 36, 1.5, 0, 0], [173, 41, 1.2, 0, 0], [174.5, 50, 11, 8, 0], [176.5, 57, 29, 26, 0], [177.5, 63, 39.5, 36.5, 0], [177, 67, 41, 37.5, 0, 41], [175.5, 71, 38.5, 34, 0, 41], [173, 74.5, 31, 24, 0, 40], [170, 76.5, 22, 5, 0, 40], [166, 77.5, 39.5, 5, 8], [150, 77, 39, 5, 8], [138, 76, 34, 5, 8], [125, 73, 27, 5, 8], [112, 67, 20, 6, 7], [103, 62, 16, 9, 3], [101, 68, 15, 12.6, 0], [100, 80, 15, 12.6, 0], [101, 91, 15, 12.6, 0], [104, 98, 14, 8, 3], [115, 99.5, 12, 2, 6], [128, 99, 8, 0, 6], [140, 99, 4, 0, 4], [147, 101, 0.8, 0, 0], [135, 107, 1.2, 0, 0], [122, 113, 2, 0, 0], [112, 118, 5, 3.2, 0], [106, 121, 2, 0, 0], [98, 125, 3, 0, 0], [88, 130, 8, 6, 0], [82, 132.5, 3, 0, 0], [74, 137, 4, 0, 0], [62, 143, 11, 8.8, 0], [55, 146, 5, 0, 2], [46, 150, 9, 0, 4], [36, 152, 16, 3, 6], [26, 153, 19, 1.5, 8], [20, 149, 20, 2.5, 8], [12, 138, 19, 5, 7], [5, 122, 18, 9, 5], [0, 106, 17, 14.6, 0], [0, 92, 18, 15.6, 0], [0, 78, 20, 17.6, 0], [0, 60, 24, 21.6, 0], [0, 46, 29, 26.6, 0], [0, 36, 35, 32.6, 0], [0, 28, 42, 39.6, 0], [0, 22, 50, 47.6, 0], [0, 17, 61, 58.6, 0], [0, 12, 69, 66.6, 0], [0, 8, 73.5, 70.8, 0, 74], [0, 5, 72, 69, 0, 74], [0, 2.5, 66, 61, 0, 74], [0, 0.9, 56, 46, 0, 73]], points: [[10, 20, 56], [10, 45, 31], [25, 10, 61], [25, 30, 43], [25, 60, 30], [30, 90, 29], [30, 120, 27], [28, 140, 22], [50, 30, 34], [50, 60, 30], [55, 90, 29], [60, 120, 22], [60, 135, 13], [80, 20, 20], [80, 50, 23], [80, 80, 25], [85, 105, 19], [85, 120, 9], [100, 15, 15], [100, 40, 17], [110, 108, 13], [125, 108, 7], [120, 20, 14], [120, 50, 21], [120, 66, 27], [140, 20, 13], [140, 45, 19], [140, 66, 37], [152, 67, 41], [166, 66, 41], [155, 40, 11], [165, 20, 12], [150, 20, 12]]},
	// Crescent Hotel (Crescent Development): OSM has only a square outline; the tower is an upright
	// crescent facing the bay. OSM height 166 m.
	// Maiden Tower: the drum centre fitted to the OSM outline (the buttress vertices are left out),
	// for the model built from nasraddinzade/maiden-tower-simulator. Drum radius 8.25 m.
	maidenTower: (() => { const f = pick('way', 299418016, 'MultiPolygon'); const ring = outer(f); return { ring, at: fitDrum(ring, 8.25) } })(),
	// SOCAR Tower: OSM has a square outline tagged 209 m; the model twists and tapers it (photo)
	socarTower: (() => { const f = pick('way', 357399633, 'MultiPolygon'); return { ring: outer(f), h: +f.properties.height || 209 } })(),
	// Port Baku Towers (Chapman Taylor): OSM maps both wedges ('Port Baku Towers 1' / '2') with storey
	// counts far too low; heights are Wikipedia's roof heights, South 120 m, North 167 m
	portBaku: [[152193991, 120], [997697649, 167]].map(([id, h]) => ({ ring: outer(pick('way', id, 'MultiPolygon')), h })),
	// Port Baku Residences (Broadway Malyan, 2013): OSM's 'Port Baku Towers' apartments outline (15 levels)
	// is the comb of three residential slabs whose prongs run south between the mall's. The slabs rise
	// from the mall podium in terraces towards the back, all to the same height: the developer (PASHA
	// Construction) describes 3 retail floors and 3 towers stepping up to 32 floors, ru.wikipedia gives
	// 32 + 3 floors and a 130 m roof. Skyscraper Center's 135 m for Block A counts the podium floors; its
	// 110 m for B and C is only an estimate from 32 floors.
	// prongs: [south corner a, south corner b, a vertex further up a's side, same for b]; back: the rear edge
	portBakuResidence: (() => {
		const ring = outer(pick('way', 153131528, 'MultiPolygon'))
		return { ring, podium: 16, prongs: [[1, 2, 0, 3], [5, 6, 4, 7], [9, 10, 8, 11]], back: [11, 0], heights: [130, 130, 130] }
	})(),
	// Tofiq Bahramov Republican Stadium: OSM's building multipolygon gives the roof's outer edge and the
	// stands' front (inner ring). The main stand's separate roof (corners: inner west, inner east, outer
	// east, outer west), the clock tower and the north entrance block are traced from Esri aerial imagery.
	bahramovStadium: (() => {
		const f = pick('relation', 2864616)
		const r = ring => ring.map(([x, y]) => [r6(x), r6(y)])
		return {
			ring: r(f.geometry.coordinates[0][0]), inner: r(f.geometry.coordinates[0][1]),
			stand: [[49.851996, 40.396733], [49.85306, 40.396968], [49.853162, 40.396757], [49.8521, 40.396533]],
			tower: [49.85192, 40.396686],
			north: [[49.851679, 40.398436], [49.852242, 40.398494], [49.852283, 40.398253], [49.851719, 40.398191]],
		}
	})(),
	// Ganjlik Mall (Chapman Taylor, 2017): OSM outline, 6 levels; the body is ~22 m (shadow in imagery),
	// the canopy over the top-floor terrace ~31 m. front: the outline's vertices at the ends of the
	// Fatali Khan Khoyski Avenue side
	ganjlikMall: { ring: outer(pick('way', 674677959, 'MultiPolygon')), h: 22, front: [9, 0] },
	// Flame Towers podium (HOK, 2012): OSM's two podium outlines (3 levels and the north wing). The plaza
	// pools, the glass skylight and the atrium roof between the towers are traced from Esri aerial imagery.
	flamePodium: {
		ring: outer(pick('way', 687226634, 'MultiPolygon')), north: outer(pick('way', 687226633, 'MultiPolygon')),
		pools: [
			[[49.826588, 40.360143], [49.826682, 40.360092], [49.826763, 40.35999], [49.826816, 40.359928], [49.826789, 40.359898], [49.826709, 40.359918], [49.826642, 40.35999], [49.826588, 40.360072]],
			[[49.82636, 40.359438], [49.826427, 40.359407], [49.826427, 40.359346], [49.826387, 40.359295], [49.826334, 40.359264], [49.826285, 40.359274], [49.826334, 40.359336], [49.826334, 40.359387]],
		],
		glass: [
			[[49.826159, 40.359601], [49.826307, 40.359612], [49.826334, 40.359509], [49.826266, 40.359438], [49.826146, 40.359448]],
			[[49.826575, 40.359771], [49.826771, 40.359608], [49.826583, 40.359554]],
		],
	},
	// Baku Funicular: top station (Martyrs' Lane) to bottom (Bahram Gur), through the short tunnel under
	// the hill, the two cars passing on the loop halfway. a / b: each car's track, top to bottom; tunnel: its
	// span along them (m from the top). Timings (simulated): Wikipedia's 4 min trip and 10 min headway,
	// hours from funicular.az.
	funicular: (() => {
		const line = id => pick('way', id, 'LineString').geometry.coordinates.map(([x, y]) => [r6(x), r6(y)])
		const join = (...ls) => ls.reduce((a, l) => a.concat(a.length && a.at(-1)[0] === l[0][0] && a.at(-1)[1] === l[0][1] ? l.slice(1) : l), [])
		const head = join(line(178464252), line(178464250), line(1124802925)), tail = line(1124802924)
		const a = join(head, line(178464251), tail), b = join(head, line(1124802926).reverse(), tail)
		const kx = Math.cos(40.36 * Math.PI / 180) * 111320, ky = 110540, len = P => P.slice(1).reduce((s, p, i) => s + Math.hypot((p[0] - P[i][0]) * kx, (p[1] - P[i][1]) * ky), 0)
		const t0 = len(line(178464252)), t1 = t0 + len(line(178464250))
		return { a, b, tunnel: [+t0.toFixed(1), +t1.toFixed(1)] }
	})(),
	// Martyrs' Lane: the main walkway (axis traced from Esri imagery, ends at the Eternal Flame), lined by
	// the graves
	martyrsLane: { walk: [[49.827468, 40.357942], [49.829475, 40.356143]], width: 7 },
	// National Flag Square: OSM's outline of the raised platform (w152301644) is its outer terrace. Traced from
	// Esri aerial imagery (reference only), heights from the shadows (the pole's gives a 31 deg sun): terrace
	// ~4.5 m, upper plaza ~10 m (over the flag museum), its corners traced; the pole's octagonal base ~48 m across;
	// glass pavilions on the east terrace; the ramp from the north-west road up to the plaza
	flagSquare: {
		ring: outer(pick('way', 152301644, 'MultiPolygon')), terrace: 4.5, plaza: 10, corner: 22, octagon: 24,
		plazaRing: [[49.843881, 40.345148], [49.845597, 40.345489], [49.846256, 40.343605], [49.844846, 40.343214]],
		pavilions: [[49.845785, 40.34521], [49.846374, 40.344222], [49.845516, 40.343358]],
		ramp: [[49.843559, 40.345118], [49.844369, 40.344839]], rampW: 10,
	},
	// Deniz Mall (Chapman Taylor, 2020): OSM's outline is the eight-point star of the shell roofs. Heights
	// measured from the architect's front-on photo against the outline's span: podium ~14 m, shell valleys
	// ~30 m, wing tips ~48 m, the central 'flame' ~70 m (published: up to 70 m)
	denizMall: { ring: outer(pick('way', 732972138, 'MultiPolygon')), podium: 14, valley: 30, tip: 48, h: 70 },
	// Baku Convention Center: roof edge and crown from photos (it stands about level with the 7th floor of
	// the blocks behind it, the crown a few metres higher)
	// Heydar Mosque: minarets 95 m (Wikipedia); hall ~14 m, a short drum and a near-hemispherical dome, scaled
	// to the minarets on the photo (Wikipedia's 55 and 35 m dome heights must count the podium below the
	// square: on the photo the main dome's top is well under half the minarets'); the portal faces the
	// square, between the two fountains
	heydarMosque: { ring: outer(pick('way', 387570161, 'MultiPolygon')), dome: outer(pick('way', 387570160, 'MultiPolygon')),
		dome2: outer(pick('way', 1312434909, 'MultiPolygon')), dome3: outer(pick('way', 1312434907, 'MultiPolygon')),
		hallH: 14, drum: 24, h: 42, drum2: 18, h2: 29, minaret: 95, minaretOffset: 17.5, portal: 24, front: [49.8245, 40.42888] },
	conventionCenter: { ring: outer(pick('way', 399442046, 'MultiPolygon')), edge: 19, h: 26 },
	// Hilton Baku: 25 floors (press releases); podium, slab and crown band from the photos against the floor
	// count; the drum's radius from the aerial imagery
	hilton: { ring: outer(pick('way', 152192792, 'MultiPolygon')), podium: 12, h: 84, crown: 90, drum: 92, drumR: 10 },
	// JW Marriott Absheron: podium outline, 84 m and 20 floors from OSM; the shops, hall, canopy and block before the
	// tower measured from two Street View panoramas (reference only), good to a couple of metres (src/marriott.mjs)
	marriott: { ring: outer(pick('way', 153128834, 'MultiPolygon')), podium: 18, plinth: 8, hall: 20.5, floors: 18, h: 84, tip: 41,
		shops: [[49.85635, 40.373978], [49.855894, 40.374104], [49.855769, 40.374328], [49.855722, 40.374545], [49.85591, 40.374599], [49.856193, 40.374545], [49.856335, 40.374255]],
		glass: [[49.856217, 40.374083], [49.856123, 40.374083], [49.855993, 40.374255], [49.855899, 40.374418], [49.855851, 40.374527], [49.85617, 40.37449], [49.8563, 40.374255]],
		canopy: [[49.856252, 40.374054], [49.856099, 40.374038], [49.855981, 40.374183], [49.855881, 40.374364], [49.855803, 40.374528], [49.85617, 40.3745], [49.856311, 40.374246]],
		block: [[49.85635, 40.373978], [49.856217, 40.374015], [49.856297, 40.374101], [49.856335, 40.374183], [49.856429, 40.374129]] },
	// Carpet Museum: OSM's outline is a U, the roll along its longest side; its four inner corners are left out, so
	// that the building's middle lies inside. Its loose ends' width, reach (from the south side) and edge height, the gallery
	// and the terrace [along from the east end] from aerial imagery and photos (reference only; src/carpetMuseum.mjs)
	carpetMuseum: { ring: outer(pick('way', 253082269, 'MultiPolygon')).filter((_, i) => i < 2 || i > 5), east: { w: 19, n: 49, y: 3.4 }, west: { w: 37, n: 40, y: 8.2 },
		gallery: { s: [8, 43], n: [22, 31] }, terrace: { s: [50, 78], n: [22, 36] } },
	// İçərişəhər metro's glass entrance: the three corners of OSM's outline (north, south, by the walls); the point's height
	// from two Street View panoramas, the way in (metres along the low side and in from it) from aerial imagery, its
	// height by eye (reference only; src/oldCityStation.mjs)
	oldCityStation: { ring: [[49.831379, 40.366168], [49.83172, 40.365651], [49.831857, 40.366061], [49.831379, 40.366168]], h: 14, plinth: 0.9, door: { u: [28, 36.5], n: [-5.4, 6], y: [4.2, 6.6] } },
	// Mugham Center: OSM's outline; the drums, roofs and columns in metres east and north of at, placed from aerial imagery,
	// heights measured from street panoramas (reference only; src/mughamCenter.mjs)
	mughamCenter: { ring: outer(pick('way', 152191003, 'MultiPolygon')), at: [49.83488, 40.36087], drums: [{foot: [[-19.5, -21.6], [-17.8, -26.9], [-13.1, -33.5], [-5.8, -38], [0.5, -39.8], [5.2, -40.5], [9, -39.1], [13.8, -35.2], [17, -30.7], [20.4, -23.3], [22.6, -16.1], [23.6, -5.9], [23.2, 6.5], [20.5, 10.5], [17, 11], [8, 7.8], [-1, 4], [-10, -0.8], [-16.5, -7.5], [-19.3, -14.5]], roof: [[17.8, 1.9], [18.9, -7.1], [18.6, -16.0], [16.0, -24.8], [12.1, -31.0], [6.8, -35.3], [2.8, -35.9], [-4.6, -33.2], [-9.9, -27.9], [-13.4, -21.7], [-13.8, -17.7], [-9.9, -12.9], [-2.0, -6.2], [6.8, -0.9], [14.7, 1.6]], h: 11.5, top: 13.6, glass: [10, 150]}, {foot: [[9.5, 29.5], [6.8, 34.4], [-0.4, 38.1], [-5, 38.2], [-8.7, 35.5], [-10.9, 30.1], [-11.9, 23.9], [-11.6, 17.6], [-9, 14.6], [-5.5, 13.7], [3.9, 18.3], [8.6, 23.8]], roof: [[-5.8, 17.8], [-7.1, 24.2], [-5.8, 30.4], [-1.8, 35.7], [1.7, 35.9], [6.1, 33.1], [8.4, 28.2], [7.3, 24.7], [3.5, 20.5], [-1.8, 18.0]], h: 7.5, top: 9.4, band: 1.9}], hall: {plan: [[-22.6, -5.2], [18, 12.9], [20.5, 8], [26.5, 4.8], [29.1, 27.1], [-4.3, 11.1], [-15.1, 20.2], [-17, 4.2], [-22.1, 2.3]], h: 7.3, door: {line: [[-22.6, -5.2], [-22.1, 2.3]], w: 3.6, h: 4.2}}, columns: {h: 14, at: [[-30.7, -11.2], [-31.8, -7.9], [-31.5, -4.1], [-29.6, 0.5], [-27.2, 3.6], [-23.4, 5.1], [-19.7, 6.4]]} },
	// Park Bulvar: OSM's outline; the parts in metres along and across the building, placed from aerial imagery and photos,
	// heights from street panoramas (reference only; src/parkBulvar.mjs)
	parkBulvar: { ring: outer(pick('way', 152192493, 'MultiPolygon')), at: [49.84987, 40.37083], turn: 23.1, blocks: [{plan: [[30, 26.5], [66, 26.5], [74, 20], [72, 8], [60, 3], [30, 3]], h: 13, lean: 2}, {plan: [[-31, 25], [-70, 25], [-77, 20], [-75, 8], [-58, 3], [-31, 3]], h: 16.5, lean: -3}, {plan: [[23, -28.5], [76, -28.5], [81, -24], [79, -16], [60, -14], [23, -14]], h: 16.5, lean: -3}, {plan: [[-21, -28.5], [-66, -28.5], [-70, -24], [-68, -17], [-58, -14], [-21, -14]], h: 13, lean: 2}], upper: [{plan: [[-68, 18], [66, 18], [60, 3], [-58, 3]], y: [13, 20.4]}, {plan: [[-58, 3], [60, 3], [60, -15], [-58, -15]], y: [0, 20.4]}, {plan: [[-60, -15], [70, -15], [70, -24.5], [-60, -24.5]], y: [13, 20.4]}], beams: [[34, 56, -15, 2, 21], [-54, -34, -15, 2, 21]], slab: [[-22, 10], [19, 9], [28, -18], [-31, -17]], slabH: 24.3, sky: [[-15, 3.5], [8, 3.5], [10, -3], [7, -12], [-15, -12], [-17, -2]], shells: [{vi: 0, vo: 30, h: 23.5, pylon: 25, end: 80, foot: 56, edge: 17}, {vi: 0, vo: 30, h: 23.5, pylon: -27, end: -83, foot: -59, edge: 17}, {vi: -13, vo: -33.5, h: 23, pylon: 23, end: 84, foot: 59, edge: 17}, {vi: -13, vo: -32.5, h: 23, pylon: -20, end: -75, foot: -51, edge: 17}], pylons: [{plan: [[29, 22], [29, 31], [24, 33], [20, 29], [21, 22]], tops: [29, 31, 27, 25.5, 25]}, {plan: [[-31, 22], [-31, 31], [-26, 33], [-22, 29], [-23, 22]], tops: [29, 31, 27, 25.5, 25]}, {plan: [[25, -24], [25, -33], [20, -32], [19, -24]], tops: [25, 30, 25, 23]}, {plan: [[-23, -24], [-23, -33], [-18, -32], [-17, -24]], tops: [25, 30, 25, 23]}], front: {u: [-23, 21], wall: 27, canopy: 10, top: [10, 24]}, sea: {u: [-18, 20], wall: -27, edge: -30, bow: 3, floors: [9.8, 14.4], eave: 19}, eggs: [{at: [70, -5.5], r: 9, h: 27.5}, {at: [-68, -6], r: 8, h: 27}] },
	// Dalğa Plaza: OSM's outline from the avenue front's north end; heights and column spacing measured from street
	// panoramas (reference only; src/dalgaPlaza.mjs)
	dalgaPlaza: { ring: outer(pick('way', 152181029, 'MultiPolygon')), base: 5, cornice: 25.3, shoulder: 26.8, tier: 33.8, roof: 41.5, crown: 44, shaft: 45.5, pitch: 6.2, shaftAt: [4.8, 10.8], clear: [[49.834402, 40.358041], [49.83437, 40.357903], [49.83448, 40.357888], [49.834512, 40.358026]] },
	// Puppet Theatre: OSM's outline (way 152184311) from the front's west corner, with the front bay and the cut corners
	// towards the sea added from street panoramas; domes: metres along the front from its north corner (reference only;
	// src/puppetTheatre.mjs)
	puppetTheatre: {ring: [[49.838906, 40.367049], [49.8390737, 40.3668719], [49.8391004, 40.3668868], [49.8391642, 40.3668194], [49.8392037, 40.3668146], [49.8392199, 40.3668237], [49.8392372, 40.3668054], [49.8393384, 40.3668617], [49.8393093, 40.3668924], [49.8393322, 40.3669052], [49.8393379, 40.366933], [49.8392707, 40.367004], [49.8393308, 40.3670375], [49.839177, 40.3672], [49.8390682, 40.3671394], [49.839053, 40.3671432], [49.8389519, 40.3670869], [49.8389519, 40.3670745], [49.838906, 40.367049]], domes: [8.9, 25.6]},
	// Baku State Circus: OSM's outline (way 95198493); front: the bearing its porch faces, from a street panorama; heights
	// from photos (reference only; src/circus.mjs)
	circus: {ring: [[49.839346, 40.383287], [49.839454, 40.383329], [49.839574, 40.383341], [49.839695, 40.383321], [49.839793, 40.383276], [49.839867, 40.38321], [49.839878, 40.383196], [49.839912, 40.383124], [49.83992, 40.383061], [49.839898, 40.38297], [49.839837, 40.382891], [49.839745, 40.38283], [49.839632, 40.382797], [49.83951, 40.382794], [49.839395, 40.382822], [49.839298, 40.382878], [49.839231, 40.382955], [49.839201, 40.383044], [49.839212, 40.383136], [49.839262, 40.38322], [49.839346, 40.383287]], front: 247, rim: 15.5, top: 25},
	// Baku International Bus Terminal: OSM's deck (way 1514065916), drums, hall and stair houses, in metres along the deck and
	// across it from its north corner; the podium's edges from aerial imagery, heights from street panoramas (reference
	// only; src/busTerminal.mjs)
	busTerminal: {ring: [[49.797678, 40.418298], [49.798222, 40.418487], [49.798691, 40.417695], [49.798972, 40.417793], [49.799208, 40.417394], [49.798927, 40.417296], [49.799416, 40.416469], [49.798367, 40.416104], [49.797251, 40.41799], [49.797756, 40.418166], [49.797678, 40.418298]], at: [49.797678, 40.418298], turn: 155.59, length: 236.4, width: 50.6, deck: 10, terrace: 7, front: 16, end: 245, side: 47, middle: 24.5, drums: [21.2, 56.6, 92.3, 155.4, 189.4, 224.4], drum: [18.2, 6.6, 12.5], mast: 17, gallery: 8.5, chimney: 21, hall: [100.5, 144.3, 1.9, 49.4], bridge: [96.2, 144.6, 76.9], houses: [33.7, 70.0, 100.6, 129.8, 166.0, 201.4]},
	// Three mosques (src/cityMosques.mjs), each with its own plan in metres from `at` along the bearing `turn`; shapes and
	// heights from photos and aerial imagery (reference only).
	// Martyrs': OSM's outline (way 155581524). Siniqqala: only a point in OSM (node 5004580825), stood in the gap between
	// the mapped houses. Bibi-Heybat: OSM's hall, domes, minarets and terrace (ways 291299391-291299404)
	martyrsMosque: {ring: [[49.827841, 40.358728], [49.82779, 40.358651], [49.827782, 40.35862], [49.8278, 40.358557], [49.827884, 40.358526], [49.827913, 40.358553], [49.827945, 40.358544], [49.827975, 40.358577], [49.828004, 40.358571], [49.828047, 40.358632], [49.828012, 40.358649], [49.828026, 40.358673], [49.827841, 40.358728]], at: [49.8278803, 40.3585924], turn: 31, level: [4.5, 0], clear: [[49.827888, 40.358726], [49.827974, 40.358834], [49.828115, 40.358769], [49.82803, 40.358661]]},
	siniqqala: {ring: [[49.8345865, 40.3653236], [49.8346228, 40.3653139], [49.8347675, 40.3653863], [49.8347409, 40.3654658], [49.8346059, 40.3654139], [49.8345865, 40.3653236]], at: [49.8346098, 40.3653209], turn: 61.6, hand: -1, level: [5.3, -1.5], walls: [[1.6, 0], [15.2, 0], [17.4, 8.8], [4.6, 9.2]], wall: 9.5, buttress: [8.5, 1.35], door: 5.4, minaret: [0.9, 1.2], top: 16},
	bibiHeybat: {ring: [[49.820106, 40.308496], [49.82023, 40.308924], [49.820352, 40.308904], [49.82043, 40.309154], [49.820668, 40.309129], [49.820562, 40.308771], [49.820844, 40.308423], [49.820732, 40.308024], [49.820207, 40.308152], [49.820274, 40.308377], [49.820201, 40.308388], [49.820226, 40.308475], [49.820106, 40.308496]], at: [49.820106, 40.308496], turn: 12.5, level: [16, -1], length: 48.5, depth: 17.0, hall: 12.8, bay: [9.5, 25], portal: 24.8, domes: [[6.1, 7.8, 4.6, 0], [16.7, 5.1, 4.6, 0.8], [30.7, 8.6, 4.6, 0]], minarets: [[-2.4, 15.1], [52.1, 15.5]], minaret: 32, terrace: [[-9.9, 10.4], [-9.8, 16.8], [-35.3, 16.6], [-39.5, 63.1], [5.7, 62.9], [38.0, 31.2], [78.6, 31.4], [77.0, 11.1], [48.5, 10.6], [48.5, 17.0], [-0.1, 17.0], [-0.1, 10.4]], open: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]]},
	// The Lutheran Church of the Saviour: OSM's outline (way 285609946); its plan in metres from the middle of the street end,
	// along `turn`; shapes and heights from photos, panoramas and aerial imagery (reference only; src/lutheranChurch.mjs)
	lutheranChurch: {ring: [[49.847473, 40.377244], [49.847679, 40.377312], [49.847822, 40.37706], [49.847616, 40.376993], [49.847473, 40.377244]], at: [49.847719, 40.3770265], turn: 336.4, level: [-6, 0], half: 8.2, length: 30.3, gable: 3.6, wing: 0.4, bays: 6, eave: 11.2, ridge: 17, tower: [-0.9, 3], storey: 20, belfry: 28.8, spire: 39.5, clear: [[49.847753, 40.3769], [49.847705, 40.376982], [49.84777, 40.377004], [49.847818, 40.376921]]},
	// the Heydar Aliyev Palace: OSM's outline; at: the middle of the roof's front edge, 8 m out from the outline's. Its measures: src/aliyevPalaceCore.mjs
	aliyevPalace: {ring: [[49.841025, 40.377825], [49.841824, 40.378108], [49.841922, 40.377884], [49.842037, 40.377621], [49.841172, 40.377499], [49.841099, 40.377661], [49.841025, 40.377825]], at: [49.842031, 40.377861], turn: 341.4, hand: -1, level: [12, -3]},
	// the Russian Drama Theatre: OSM's outline; at: the middle of the front on Xaqani street. Its measures: src/russianDramaCore.mjs
	russianDrama: {ring: [[49.840605, 40.372562], [49.840749, 40.372227], [49.841207, 40.372341], [49.841149, 40.372475], [49.841071, 40.372658], [49.840948, 40.372627], [49.841033, 40.37243], [49.840955, 40.372411], [49.840863, 40.372627], [49.840783, 40.372607], [49.840605, 40.372562]], at: [49.840978, 40.372284], turn: 72.0, hand: -1, level: [0, -3]},
	// the Ministry of Labour and Social Protection: OSM's outlines of the tower and of what stands behind it; at: the middle of its front; level: the street before it; clear: its terrace and lawn, kept free of trees. Its measures: src/labourMinistryCore.mjs
	labourMinistry: {ring: [[49.830815, 40.379211], [49.830958, 40.379244], [49.831098, 40.379276], [49.831322, 40.379328], [49.831378, 40.379187], [49.83087, 40.379071], [49.830815, 40.379211]], wing: [[49.830815, 40.379211], [49.830756, 40.379371], [49.830935, 40.37941], [49.831264, 40.379481], [49.831322, 40.379328], [49.831098, 40.379276], [49.831064, 40.379368], [49.830923, 40.379338], [49.830958, 40.379244], [49.830815, 40.379211]], at: [49.8311239, 40.379129], turn: 73.46, hand: -1, level: [0, -8], clear: [[49.830841, 40.379065], [49.831407, 40.379193], [49.831438, 40.379111], [49.830873, 40.378982], [49.830841, 40.379065]]},
	// the Free Woman monument before it: ring: its paving; at: the middle of the round steps; level: the ground the paving is laid at; clear: kept free of trees. Its measures: src/freeWomanCore.mjs, the bronze: data/monuments.json
	freeWoman: {ring: [[49.8310654, 40.3788939], [49.8311225, 40.3788163], [49.8311436, 40.3787857], [49.8311783, 40.3787636], [49.8312213, 40.3787534], [49.8312662, 40.3787566], [49.8313061, 40.3787727], [49.8313349, 40.3787993], [49.8313483, 40.3788324], [49.8313441, 40.3788668], [49.8313368, 40.3789557], [49.8310654, 40.3788939]], at: [49.8312333, 40.3788416], turn: 73.46, hand: -1, level: [0, 9], clear: [[49.8310358, 40.3788909], [49.8310999, 40.3788112], [49.8311252, 40.3787743], [49.831167, 40.3787477], [49.8312189, 40.3787354], [49.8312729, 40.3787392], [49.831321, 40.3787587], [49.8313557, 40.3787907], [49.8313717, 40.3788305], [49.8313667, 40.378872], [49.8313637, 40.3789656], [49.8310358, 40.3788909]]},
	// the Baku City Main Police Department: OSM's outline; at: the middle of its street front; level: the yard. Its measures: src/policeHeadquartersCore.mjs
	policeHeadquarters: {ring: [[49.862204, 40.387183], [49.862236, 40.387037], [49.862408, 40.387059], [49.862463, 40.386809], [49.862284, 40.386786], [49.862317, 40.386637], [49.862692, 40.386685], [49.862571, 40.38723], [49.862204, 40.387183]], at: [49.8626263, 40.3869568], turn: 350.33, hand: -1, level: [22, 0]},
	// the Central Election Commission: OSM's outline; at: the middle of its street front; level: on the terrace. Its measures: src/electionCommissionCore.mjs
	electionCommission: {ring: [[49.840257, 40.427082], [49.840247, 40.426847], [49.840491, 40.426841], [49.840755, 40.426835], [49.840765, 40.427079], [49.840611, 40.427083], [49.840608, 40.427021], [49.840414, 40.427025], [49.840416, 40.427078], [49.840257, 40.427082]], at: [49.840501, 40.426841], turn: 91.76, hand: -1, level: [-12, -4]},
	// Baku Palace with the Museum of Modern Art, by the Gagarin bridge: OSM's outline; at: where its two street fronts would meet; level: before the museum's door. Its measures: src/bakuPalaceCore.mjs
	bakuPalace: {ring: [[49.864082, 40.377877], [49.864696, 40.377974], [49.864736, 40.37802], [49.864606, 40.378499], [49.864426, 40.378467], [49.86453, 40.378093], [49.86404, 40.378014], [49.864082, 40.377877]], at: [49.8647463, 40.377982], turn: 78.3, hand: -1, level: [1, 29]},
	// the tall house with the two dark oriels on 28 May street: OSM's outline; at: the middle of its front. Its measures: src/orielTowerCore.mjs
	orielTower: {ring: [[49.849161, 40.377482], [49.849663, 40.377631], [49.849755, 40.377454], [49.849252, 40.377304], [49.84918, 40.377445], [49.849161, 40.377482]], at: [49.8495035, 40.377379], turn: 68.8, hand: -1, level: [-10, -1]},
	// the house with the round loggias on Neftçilər avenue: OSM's outline; at: where its front bends. Its measures: src/loggiaHouseCore.mjs
	loggiaHouse: {ring: [[49.837736, 40.367115], [49.837935, 40.367162], [49.838065, 40.366856], [49.838048, 40.366732], [49.837817, 40.366757], [49.837825, 40.366867], [49.8379, 40.366872], [49.83783, 40.367052], [49.837766, 40.367039], [49.837736, 40.367115]], at: [49.8380656, 40.3668558], turn: 341.9, hand: -1, level: [2, 3]},
	// the State Migration Service: OSM's outline; at: the middle of the front wall; level: the ground its floor is set by. Its measures: src/migrationServiceCore.mjs
	migrationService: {ring: [[49.840044, 40.428331], [49.839673, 40.427926], [49.839856, 40.427829], [49.840227, 40.428234], [49.840044, 40.428331]], at: [49.839863, 40.4281261], turn: 215.1, hand: -1, level: [14, -2]},
	// Azəriqaz and the stone house beside it: OSM's outlines; at: the middle of the front; level: the pavement before the steps; clear: its garden and paving, kept free of trees. Its measures: src/azeriqazCore.mjs
	azeriqaz: {ring: [[49.862845, 40.385026], [49.862977, 40.384478], [49.863223, 40.384512], [49.863202, 40.384603], [49.86312, 40.384943], [49.863091, 40.385061], [49.862845, 40.385026]], house: [[49.86254, 40.385164], [49.86258, 40.384991], [49.862845, 40.385026], [49.863091, 40.385061], [49.863162, 40.38507], [49.863097, 40.385352], [49.862889, 40.385324], [49.862915, 40.385214], [49.86254, 40.385164]], at: [49.8631435, 40.3847848], turn: 349.55, hand: -1, level: [21, -6], clear: [[49.8631832, 40.3845696], [49.8630656, 40.3850589], [49.8631769, 40.3850747], [49.8632946, 40.3845854], [49.8631832, 40.3845696]]},
	// the State Property Committee: OSM's outline of its tower; at: under the middle of the tower's front; level: the foot of its steps. Its measures: src/statePropertyCore.mjs
	stateProperty: {ring: [[49.864341, 40.383515], [49.864392, 40.383313], [49.864658, 40.383351], [49.864607, 40.383554], [49.864341, 40.383515]], at: [49.8644005, 40.3834043], turn: 169.2, hand: -1, level: [0, -13]},
	// Baku Business Centre: OSM's outline; at: under the gateway's front, on the axis; level: the paving before it. Its measures: src/businessCentreCore.mjs
	businessCentre: {ring: [[49.844524, 40.369187], [49.844516, 40.369125], [49.844524, 40.369045], [49.844545, 40.368967], [49.844596, 40.368829], [49.844685, 40.368705], [49.844789, 40.368582], [49.844921, 40.368451], [49.845188, 40.368539], [49.845152, 40.368719], [49.845098, 40.368865], [49.845028, 40.368995], [49.844949, 40.369116], [49.844851, 40.369205], [49.844768, 40.369254], [49.844706, 40.369279], [49.844648, 40.36928], [49.844587, 40.369263], [49.844538, 40.369223], [49.844524, 40.369187]], at: [49.8446182, 40.3692648], turn: 246.5, hand: -1, level: [0, 1]},
	// the castle carousel on the boulevard: the ring is its terrace, clear the paving round it. Its measures: src/carouselCore.mjs; the plaza: build_carousel_ground.mjs
	carousel: {ring: [[49.8407249, 40.3676554], [49.8407718, 40.3676158], [49.8408348, 40.367593], [49.8409044, 40.3675905], [49.84097, 40.3676085], [49.8410216, 40.3676445], [49.8410513, 40.3676928], [49.8410547, 40.3677463], [49.8410311, 40.3677966], [49.8409842, 40.3678362], [49.8409212, 40.367859], [49.8408516, 40.3678615], [49.840786, 40.3678435], [49.8407344, 40.3678075], [49.8407047, 40.3677592], [49.8407013, 40.3677057], [49.8407249, 40.3676554]], at: [49.840878, 40.367726], turn: 149, hand: -1, level: [0, 0], clear: [[49.8406809, 40.3676351], [49.8407412, 40.3675842], [49.8408224, 40.3675548], [49.840912, 40.3675515], [49.8409964, 40.3675748], [49.8410628, 40.3676211], [49.8411011, 40.3676833], [49.8411054, 40.3677521], [49.8410751, 40.3678169], [49.8410148, 40.3678678], [49.8409336, 40.3678972], [49.840844, 40.3679005], [49.8407596, 40.3678772], [49.8406932, 40.3678309], [49.8406549, 40.3677687], [49.8406506, 40.3676999], [49.8406809, 40.3676351]]},
	// the Mirvari café: not in OSM's buildings, so the ring is our own terrace, set by aerial imagery between OSM's paths and lawns. Its measures: src/mirvariCore.mjs
	mirvari: {ring: [[49.8421892, 40.367691], [49.8423026, 40.367562], [49.8424708, 40.367649], [49.8423574, 40.367778], [49.8421892, 40.367691]], at: [49.84233, 40.36767], turn: 56, hand: -1, level: [0, -7]},
	// the 28 May metro station's entrance hall: OSM's outline; at: under the prow's tip; level: its foot. Its measures: src/metro28MayCore.mjs
	metro28May: {ring: [[49.848402, 40.379992], [49.848558, 40.379683], [49.848879, 40.379753], [49.849217, 40.379871], [49.849064, 40.380216], [49.848402, 40.379992]], at: [49.8484386, 40.3795483], turn: 63.1, hand: -1, level: [9.6, 7.3]},
	// the Music Academy and its Opera Studio: OSM's outlines; at: the middle of the portico's front. Its measures: src/musicAcademyCore.mjs
	musicAcademy: {ring: [[49.844097, 40.377395], [49.844332, 40.377441], [49.844318, 40.377484], [49.844626, 40.377544], [49.844637, 40.37751], [49.844879, 40.377557], [49.845019, 40.377168], [49.844899, 40.377143], [49.844844, 40.377306], [49.844708, 40.377279], [49.844763, 40.377115], [49.844228, 40.377004], [49.844097, 40.377395]], opera: [[49.844228, 40.377004], [49.844316, 40.376756], [49.845107, 40.376921], [49.845019, 40.377168], [49.844899, 40.377143], [49.844763, 40.377115], [49.844228, 40.377004]], at: [49.844472, 40.377514], turn: 255.6, hand: -1, level: [0, -25]},
	// the Supreme Court: OSM's outline; at: the middle of the front wall's foot. Its measures in metres: src/supremeCourtCore.mjs
	supremeCourt: {ring: [[49.864917, 40.381479], [49.865216, 40.381516], [49.865211, 40.381538], [49.865465, 40.381571], [49.865469, 40.381551], [49.865739, 40.381585], [49.865772, 40.381434], [49.865813, 40.381439], [49.865892, 40.381077], [49.865839, 40.381071], [49.86586, 40.380972], [49.865594, 40.380938], [49.865603, 40.380898], [49.865359, 40.380868], [49.86535, 40.380907], [49.865054, 40.38087], [49.865012, 40.381064], [49.864961, 40.381057], [49.864912, 40.381283], [49.864958, 40.381289], [49.864917, 40.381479]], at: [49.864986, 40.381175], turn: 170.2, hand: -1, level: [0, -9]},
	// Azerbaijan Railways' headquarters: OSM's outline; the plan in metres is its, but for the back wall (aerial imagery), heights
	// from a photo square to the front (src/railwaysHq.mjs)
	railwaysHq: {ring: [[49.854874, 40.379735], [49.854949, 40.37957], [49.855006, 40.379585], [49.855114, 40.379351], [49.855236, 40.379085], [49.855184, 40.379071], [49.855195, 40.379048], [49.855253, 40.378934], [49.856146, 40.379137], [49.855939, 40.379584], [49.855762, 40.379972], [49.854874, 40.379735]], at: [49.855121, 40.379335], turn: 160.6, hand: -1, level: [0, -9], floor: 1.7, ends: [-48.7, 45.7], fore: -4.8, back: 70.5, main: [34, 23], recess: 29.3, arches: [11.8, 7.9, 15, 19.1], loggia: 4, gallery: 25.5, yard: [-33, 33.5, 53.5, 57], mid: [-22.5, 23.6, 3.2], wing: 19, top: 25.1, rows: [1.9, 5.6, 9, 12.4], crest: [[7.3, 1.3], [6.1, 2], [4.9, 2.6], [3.6, 3.1], [2.3, 3.7], [1.2, 4.2]], steps: 16.6, hall: [-10, 8.5, 12.5], clear: [[49.854858, 40.379744], [49.854972, 40.379496], [49.854939, 40.379487], [49.855103, 40.379129], [49.855137, 40.379138], [49.855238, 40.378916], [49.856106, 40.37915], [49.855726, 40.379978]]},
	// Kapital Bank's former head office: OSM's outline; the plan in metres is the roof's from aerial imagery moved back to the
	// walls' foot, heights from a photo of the front (src/kapitalBank.mjs)
	kapitalBank: {ring: [[49.84493, 40.37925], [49.844541, 40.379152], [49.844473, 40.379307], [49.844863, 40.379405], [49.84493, 40.37925]], at: [49.844507, 40.379165], turn: 71.3, hand: -1, level: [18, -4], size: [39.5, 20.6], top: 44.5, inset: 1.8, glass: [6.6, 2.4, 39.6], west: [3.1, 8, 4.6], east: 2.9, drum: [30.3, 4.7, 4.2, 47], storey: 3.45, bands: {"upper": [34.9, 31.45, 28, 24.55], "from": 10.2, "lower": [21.1, 17.65, 14.2], "to": 11.7}, band: 1.75, lintel: [4.2, 6.6], clear: [[49.844512, 40.379119], [49.844984, 40.379241], [49.844882, 40.379472], [49.84441, 40.37935]]},
	// The Museum Center: OSM's outline (some 5 m too long); the plan in bays from aerial imagery and a photo square to the front,
	// heights from that photo (src/museumCenter.mjs)
	museumCenter: {ring: [[49.842132, 40.369773], [49.842411, 40.369437], [49.842993, 40.369717], [49.842714, 40.370053], [49.842132, 40.369773]], at: [49.842694, 40.369583], turn: 58, hand: -1, level: [0, -7], bays: [11, 9, 4.47], r: 0.74, floor: 1.65, order: [15, 17.5, 19.6, 20.4], steps: 17, court: [10, 17.4, 14.6, 31], dome: [22.5, 8.6, 21.4, 26.5], clear: [[49.842463, 40.369397], [49.843013, 40.369661], [49.842694, 40.370052], [49.842144, 40.369789]]},
	// The former Central Bank: OSM's outline, which follows the leaning roof and takes in the yard; the plan in metres is the
	// roof's from aerial imagery moved back to the walls' foot, heights from a photo square to the front (src/centralBank.mjs)
	centralBank: {ring: [[49.845123, 40.378763], [49.845058, 40.378672], [49.845087, 40.378663], [49.845081, 40.378628], [49.845146, 40.378591], [49.845178, 40.378509], [49.845142, 40.37846], [49.845206, 40.378432], [49.845184, 40.378402], [49.845278, 40.378363], [49.845316, 40.378373], [49.845453, 40.378409], [49.845488, 40.378329], [49.845813, 40.378413], [49.84556, 40.378987], [49.845242, 40.37891], [49.845123, 40.378763]], at: [49.845309, 40.378637], turn: 160, hand: -1, level: [0, -9], half: [4.7, 9.95, 13.2], front: [5.1, 1.9], apex: 24.3, side: [12.2, 12.1], tower: [15.7, 0.6, 8.3], glass: 45.5, top: 51, canopy: [9.4, 10.2, 6.3, 8.4], shed: [21.8, 30, 6, 26], yard: [-28, 36.5, 31.8], clear: [[49.845285, 40.378847], [49.845191, 40.3787], [49.845092, 40.378644], [49.845149, 40.378525], [49.845272, 40.37853], [49.845466, 40.378464], [49.845529, 40.378544], [49.845592, 40.378716], [49.8454, 40.378816]]},
	// ISR Plaza: OSM's outline; the tower's own width within it from aerial imagery, heights from a photo square to the front
	// (src/isrPlaza.mjs)
	isrPlaza: {ring: [[49.837018, 40.372517], [49.837096, 40.372294], [49.837572, 40.37239], [49.837494, 40.372613], [49.837018, 40.372517]], at: [49.837096, 40.372294], turn: 75.3, hand: -1, level: [20.9, -3], tower: [3.9, 37.9, 0, 25.5], sheets: [6, 39.6], top: 51, sheet: [8.7, 8.6], side: 13.5, wing: 3.6, canopy: [9.6, 8, 5], clear: [[49.837097, 40.372257], [49.837268, 40.372291], [49.837295, 40.372212], [49.837454, 40.372245], [49.837427, 40.372323], [49.837598, 40.372358], [49.837585, 40.372397], [49.837083, 40.372296]]},
	// School 6: OSM's outline, squared up in metres west along the park front and in from it (walls); heights scaled from a photo
	// nearly square to that front (src/school6.mjs)
	school6: {ring: [[49.831614, 40.362221], [49.831689, 40.36233], [49.831867, 40.362259], [49.831974, 40.362415], [49.831671, 40.362536], [49.831754, 40.362657], [49.832065, 40.362533], [49.832085, 40.362563], [49.832221, 40.362509], [49.832196, 40.362473], [49.832516, 40.362346], [49.832428, 40.362216], [49.83214, 40.362331], [49.832004, 40.362132], [49.831916, 40.3621], [49.831614, 40.362221]], at: [49.832516, 40.362346], turn: -62, hand: -1, level: [40, -5], walls: [[0, 0], [30.5, 0], [30.5, -4.1], [43.6, -4.1], [43.6, 0], [73.3, 0], [73.3, 15], [44.1, 15], [44.1, 34.4], [61.1, 34.4], [61.1, 48], [32.2, 48], [27.3, 41.3], [27.3, 16.3], [0, 16.3]], storeys: [2.5, 8, 12.3, 16.6, 20.5], top: 23.6, roofs: [[0, 73.3, 0, 15], [27.3, 44.1, 13, 41.3], [32.2, 61.1, 34.4, 48]], pavilion: {from: 30.5, to: 43.6, out: -4.1, back: -1.5, h: 23.4, dome: 29}, clear: [[49.832597, 40.362405], [49.831775, 40.362741], [49.831728, 40.362673], [49.832524, 40.362348], [49.832427, 40.362208], [49.832146, 40.362323], [49.832074, 40.362219], [49.832381, 40.362094]]},
	// the Hajinski house and the house joined to it: OSM's two outlines, squared up in metres west along the south front and north
	// along the avenue; heights scaled from photos (src/hajinskiHouse.mjs). The ring takes 3 m of the court, so that the middle
	// of the neighbour's corners lies in it and the page leaves both plain buildings out
	hajinskiHouse: {ring: [[49.837975, 40.366216], [49.837624, 40.366254], [49.837639, 40.36634], [49.837755, 40.366327], [49.83777, 40.366413], [49.83786, 40.366403], [49.837895, 40.366594], [49.837756, 40.366609], [49.837772, 40.366691], [49.838056, 40.36666], [49.837975, 40.366216]], at: [49.837975, 40.366216], turn: -82.0, level: [-2, 9.7], house: [[0, 0], [30.1, 0], [30.1, 9.6], [20.2, 9.6], [20.2, 19.1], [0, 19.1]], annex: [[0, 19.1], [9.3, 19.1], [9.3, 40.4], [24.4, 40.4], [24.4, 49.6], [0, 49.6]], roofs: [[[0, 30.1, 0, 9.6], [0, 20.2, 0, 19.1]], [[0, 9.3, 19.1, 49.6], [0, 24.4, 40.4, 49.6]]], storeys: [5.4, 9.6, 13.7, 17.8, 21.6], next: [4.6, 8.5, 12.4, 15.7], porch: 1.8, tower: {at: [0.3, 0.3], r: 2.8, loggia: 22.6, eave: 26.6, dome: 29.8}, clear: [[49.837602, 40.366192], [49.838045, 40.366144], [49.838081, 40.366342], [49.837988, 40.366352], [49.837965, 40.366226], [49.837615, 40.366264]]},
	// the Baku City Executive Power: OSM's outline, squared up in metres along the street and in from it (walls); storeys and tower
	// scaled from a photo taken square to the front (src/cityExecutive.mjs)
	cityExecutive: { ring: [[49.832005, 40.366432], [49.831393, 40.36656], [49.831476, 40.366792], [49.831429, 40.366802], [49.831502, 40.367003], [49.83155, 40.366993], [49.83164, 40.367241], [49.832316, 40.367099], [49.832254, 40.366928], [49.832006, 40.36698], [49.83203, 40.367046], [49.831812, 40.367092], [49.831752, 40.366924], [49.831803, 40.366913], [49.831784, 40.366861], [49.83183, 40.366851], [49.831781, 40.366717], [49.831711, 40.366731], [49.831696, 40.366689], [49.831734, 40.366681], [49.831717, 40.366635], [49.831785, 40.366621], [49.831804, 40.366675], [49.832072, 40.366619], [49.832005, 40.366432]],
		at: [49.831393, 40.36656], turn: 15.5, level: [38, -3], length: 78.2, walls: [[0, 53.8], [0, 0], [26.6, 0], [26.6, -4.2], [49.6, -4.2], [49.6, 0], [78.2, 0], [78.2, 59.5], [58.7, 59.5], [58.7, 37.7], [66.2, 37.7], [66.2, 18.5], [46.9, 18.5], [46.9, 23.1], [40.9, 23.1], [40.9, 27.1], [25.5, 27.1], [25.5, 20.9], [20.6, 20.9], [20.6, 24.3], [15.4, 24.3], [15.4, 30.2], [21.6, 30.2], [21.6, 53.8]], storeys: [9.6, 10.6, 15.6, 21.5], middle: [26.6, 49.6], front: -4.2, roof: 27.2, tower: [33.5, 42.7, -10.9], roofs: [[0, 78.2, 0, 18.5], [0, 15.4, 0, 53.8], [66.2, 78.2, 0, 59.5], [0, 21.6, 30.2, 53.8], [58.7, 78.2, 37.7, 59.5]], clear: [[49.831314, 40.366849], [49.831371, 40.367006], [49.83149, 40.366981], [49.831433, 40.366824]] },
	// Little Venice: OSM's water outline; the planted islands [lon, lat, width, length] (along the canals) and
	// the two footbridges traced on Esri aerial imagery (reference only)
	littleVenice: { ring: outer(pick('way', 356483868, 'MultiPolygon')),
		beds: [[49.836134, 40.361691, 6.8, 17.1], [49.836086, 40.361454, 5.7, 8], [49.836051, 40.361238, 8, 18.2], [49.836013, 40.361053, 6.8, 10.2],
			[49.835978, 40.360898, 6.8, 12.5], [49.835938, 40.360713, 8, 15.9], [49.835898, 40.360549, 6.8, 13.7], [49.835643, 40.36061, 17.1, 23.9]],
		bridges: [[[49.835951, 40.361541], [49.83626, 40.361541]], [[49.835764, 40.360812], [49.836112, 40.360804]]] },
	boulevardRail: boulevardRail(),
	// the old railway station (the Tiflis building, 1880s) on 28 May square: the row of five OSM outlines it stands on; along the
	// front and back from it in metres, heights scaled from a photo taken square to the front (src/oldStation.mjs)
	oldStation: { ring: [[49.849939, 40.379985], [49.8506, 40.380634], [49.850902, 40.380452], [49.850241, 40.379804], [49.849939, 40.379985]],
		at: [49.850169, 40.379862], turn: 43, hand: -1, level: [43.7, -3], length: 86.9, deep: 22.7, wing: {h: 10.1}, end: {wide: 14.9, h: 12.9, top: 14.6, tower: 6.4}, middle: {at: [32.8, 54.6], h: 13.3, turret: 15.4, dome: 19, gate: 5.5}, clear: [[49.850488, 40.380005], [49.850705, 40.380184], [49.850627, 40.380239], [49.85041, 40.38006]] },
	// National Gymnastics Arena: OSM's outline; wall and dome heights from the Commons photos (5 levels in OSM)
	gymnasticsArena: { ring: outer(pick('way', 337131956, 'MultiPolygon')), h: 22, rise: 7 },
	// Juma Mosque (Old City): OSM's hall; its portal stands in the courtyard wall in front, the 15th-century
	// minaret (about 22 m) off the hall's north-east corner (photos; placed on the aerial imagery)
	jumaMosque: { ring: outer(pick('way', 299418024, 'MultiPolygon')), hallH: 9, domeR: 3.3, portal: 8, front: [49.835517, 40.365187],
		minaretAt: [49.835817, 40.365496], minaret: 22 },
	// (Bibi-Heybat Mosque: Teymur H.'s 3D Warehouse model now, since drawn: src/cityMosques.mjs)
	crescent: (() => { const f = pick('way', 901738189, 'MultiPolygon'); return { ring: outer(f), at: centroid(outer(f)), h: +f.properties.height || 166 } })(),
}
fs.writeFileSync(outPath, JSON.stringify(out))
console.log('landmarks ->', outPath, fs.statSync(outPath).size, 'bytes')

// The Palace of the Shirvanshahs (15th century): its layout, shared by the model (shirvanshahs.mjs), walk mode
// (cityDetail.mjs) and the ground (scripts/build_old_city_terrain.mjs). No three.js here.
// Outlines are OSM's (ways named below), as scene metres [x east, z south] from 49.85 E, 40.375 N; what each part looks
// like, and heights, are read off Wikimedia Commons photos (reference only) against those outlines and doors, so
// they are good to about half a metre. The minaret's 22 m is the published figure.
// No survey of the courts' levels was at hand: the photos put the lower court about 4 m under the upper one.
export const UPPER = 36, LOWER = 32, BATH = 30.8 // the courts, on the scene's ground
const S = { upper: [-1395, 995], lower: [-1455, 985], bath: [-1475, 980] } // a spot on each, to ask the ground its height
export const levels = ground => ({ upper: ground(...S.upper), lower: ground(...S.lower), bath: ground(...S.bath) })

// ground levelled for each court
export const COURTS = [
	{ y: UPPER, P: [[-1435, 932], [-1405, 932], [-1387, 956], [-1367, 981], [-1367, 1001], [-1392, 1014], [-1416, 1018], [-1425, 993], [-1430, 981], [-1435, 978]] },
	{ y: LOWER, P: [[-1467, 964], [-1440, 959.5], [-1440, 979], [-1434, 980], [-1434, 995], [-1461, 995], [-1465, 988]] },
	{ y: BATH, P: [[-1470, 963], [-1489, 965], [-1482, 989], [-1477, 996], [-1467, 990]] },
]

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
const ngon = (x, z, r, n, a0 = Math.PI / n) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 2 * Math.PI; return [x + Math.cos(a) * r, z + Math.sin(a) * r] })

// the residence (w1311487140): its stepped south and east sides, the prow at the south end; the low annexe west of it
export const HOUSE = { h: 9.4, P: [[-1411.8, 955.8], [-1387.9, 956], [-1388, 968.4], [-1385.6, 968.4], [-1384.7, 969.6], [-1384.7, 975.5], [-1385.6, 976.7], [-1389.1, 976.6], [-1389.1, 983.1], [-1394.3, 983.1], [-1394.4, 988.7], [-1399.6, 988.6], [-1399.7, 991.6], [-1404.9, 991.6], [-1404.9, 992.4], [-1406.7, 994.2], [-1410.1, 994.2], [-1411.9, 992.4],
	[-1411.8, 973.8], [-1409.1, 973.8], [-1409.1, 967.4], [-1411.8, 967.4]] } // the last four: room for the portal
export const ANNEXE = { h: 5.4, P: [[-1424.3, 977.4], [-1411.9, 977.4], [-1411.9, 985.4], [-1417.4, 990.4], [-1424.4, 985.2]] }
export const HOUSE_DOME = { at: [-1398.6, 961.6], r: 4.5 }, VESTIBULE = { at: [-1406, 971], r: 1.7 }
export const HOUSE_PORTAL = { at: [-1412.6, 970.6], n: [-1, 0], W: 6.6, D: 3.6, H: 11.8, aw: 3, ah: 9.1, deep: 1.9, steps: { n: 5, rise: 0.34, run: 0.27 } } // at: the middle of its face
// the Divankhana (w1311487144) in its arcaded court (w1311487151)
export const HALL = { at: [-1417, 947], out: 6.35, in: 3.75, floor: 1.6, col: 4.55, top: 6.7, hallTop: 7.5, r: 3.2 }
export const HALL_PORTAL = { at: [-1424, 951.6], n: [-1, 0], W: 4.4, D: 5.3, deep: 1.9, H: 10.2, aw: 2.4, ah: 8, sill: 1.6 }
export const ARCADE = { out: rect(-1430.9, 933.3, -1405.9, 955.8), x0: -1427.9, x1: -1408.9, z0: 936.4, z1: 955.1, h: 4.4, floor: 0.4 }
// the family tomb (w299450764)
export const TOMB = { h: 6.4, P: [[-1463.2, 969.1], [-1461.1, 979.1], [-1447.8, 976.4], [-1448.3, 973.91], [-1449.41, 974.13], [-1450.28, 969.82], [-1449.17, 969.6], [-1449.8, 966.5]], dome: [-1456.2, 972.9], r: 2.9 } // the four before the last: room for the portal
export const TOMB_PORTAL = { at: [-1447, 971.4], n: [0.98, -0.198], W: 4.6, D: 3, deep: 1.7, H: 8.6, aw: 2.3, ah: 6.6, benches: { hw: 0.82, y: 1.1, z: 0.62 } } // benches: either side of the way in, from hw out, y deep, z high
// the mosque (w299450765): the tall north part, the lower prayer hall, the minaret on the north-east corner
export const MOSQUE = { P: rect(-1446.3, 980.4, -1435.4, 987.4), h: 9.4, P2: rect(-1446.3, 987.4, -1435.4, 994.1), h2: 6.8, small: [-1441.6, 984, 2.5], big: [-1440.7, 990.6, 3.2], minaret: [-1437.2, 982.2], H: 22, r: 1.55 }
// Seyid Yahya Bakuvi's tomb (w1311487146) and what is left of the Key Gubad mosque against it (w1311487147)
export const BAKUVI = { at: [-1396.65, 1008.7], r: 2.45, h: 4.9, top: 8.8 }
export const KEYGUBAD = [[-1402, 1002.4], [-1391.4, 998], [-1389.2, 1003.3], [-1399.7, 1007.7]]
export const EAST_PORTAL = { at: [-1368.6, 989.4], n: [1, 0], W: 4.4, D: 2.4, H: 7.6, aw: 2.3, ah: 6, door: true } // 1585
export const LANE_GATE = { at: [-1432.8, 957.9], n: [0, -1], W: 4.2, D: 1.6, H: 5.6, aw: 2.2, ah: 3.8, through: true }
export const POOLS = [{ at: [-1420, 966], r: 2.3, on: 'upper' }, { at: [-1453.4, 985], r: 2, on: 'lower' }]

// free-standing walls: from a to b, on a court, tops and feet over it; doors [distance along, width, height]
export const WALLS = [
	{ on: 'upper', p: [[-1405.9, 933.3], [-1387.9, 956]], y1: 3.6, y0: -2 },
	{ on: 'upper', p: [[-1387.9, 956], [-1369.2, 981.4], [-1369.7, 987.3]], y1: 3.8, y0: -3 },
	{ on: 'upper', p: [[-1369.7, 991.5], [-1370, 1000.1], [-1392.5, 1012.3], [-1415.5, 1016.7], [-1423.2, 993.2]], y1: 3.2, y0: -4 },
	{ on: 'upper', p: [[-1423.2, 993.2], [-1435.4, 992.8]], y1: 2.2, y0: -5 },
	{ on: 'upper', p: [[-1434.4, 933], [-1434.6, 957.9]], y1: 0.9, y0: -5, T: 0.6 }, // holds the court up over the lane
	{ on: 'upper', p: [[-1439, 959.8], [-1439, 980.4]], y1: 2.8, y0: -4.2, T: 0.8, teeth: true, doors: [[8.7, 2.2, 2.5]] },
	{ on: 'lower', p: [[-1434.9, 958.8], [-1439, 959.5], [-1467.3, 964.4], [-1469.9, 963.6]], y1: 5, y0: -2, slits: true },
	{ on: 'lower', p: [[-1446.3, 994], [-1459.8, 994], [-1463.4, 987.8], [-1465.3, 988.9]], y1: 3.4, y0: -2, slits: true },
	{ on: 'lower', p: [[-1469.9, 963.6], [-1465.3, 988.9]], y1: 1.6, y0: -2.5, doors: [[19, 1.6, 1.6]] },
	{ on: 'bath', p: [[-1469.9, 963.6], [-1488.5, 965.6], [-1482, 988.8], [-1477.1, 995.5], [-1465.3, 988.9]], y1: 2.6, y0: -2 },
	// the bath-house's rooms, dug out to about shoulder height
	...[[[-1476, 966], [-1476, 982]], [[-1470.6, 968], [-1476, 968]], [[-1476, 973], [-1469.6, 973]], [[-1476, 978], [-1468.8, 978]], [[-1476, 982], [-1468.2, 982]], [[-1482, 969], [-1482, 978], [-1476, 978]], [[-1472.6, 973], [-1472.6, 982]]].map(p => ({ on: 'bath', p, y1: 1.5, y0: -0.5, T: 0.7, ruin: true })),
	// the Key Gubad mosque's footings
	{ on: 'upper', p: [KEYGUBAD[3], KEYGUBAD[0], KEYGUBAD[1], KEYGUBAD[2]], y1: 0.8, y0: -0.5, T: 0.7, ruin: true },
]
const T0 = 1
export const thick = w => w.T || T0

// columns of the court's arcade: west, north and east sides, and its corners
export function arcadeLines() {
	const { x0, x1, z0, z1 } = ARCADE
	return [[[x0, z1], [x0, z0], 7], [[x0, z0], [x1, z0], 7], [[x1, z0], [x1, z1], 7]] // from, to, arches
}
// the rotunda's open sides: two arches a side on five of the eight, the hall's back and portal closing the south
export function hallSides() {
	const V = ngon(...HALL.at, HALL.out, 8), H = ngon(...HALL.at, HALL.in, 8)
	return { V, H, open: [3, 4, 5, 6, 7], all: V.map((a, i) => [a, V[(i + 1) % 8]]) }
}
export const ROTUNDA_STEPS = [-1418.2, 952.6]
// the flight from the gate passage down into the lower court: treads [x0, x1, top under the upper court]
export const FLIGHT = { z0: 967, z1: 970, x: -1438.7, run: 0.3, n: 22 }
// the passage behind the lane gate is level with the upper court, held by the toothed wall
export const PASSAGE = rect(-1438.7, 959.6, -1434.4, 980.2)

// what a walker bumps into or steps on: prisms with heights over the court they stand on (on: a spot of it)
export function palaceSolids() {
	const out = [], add = (on, P, bottom, top) => top > bottom && out.push({ P, holes: [], bottom, top, on: S[on] })
	const seg = (a, b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * t / 2, nz = (b[0] - a[0]) / L * t / 2; return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]] }
	const wall = (on, a, b, t, y0, y1, doors = []) => {
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = s => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]
		let s = 0
		for (const [m, w, h] of doors) { add(on, seg(at(s), at(m - w / 2), t), y0, y1); add(on, seg(at(m - w / 2), at(m + w / 2), t), h, y1); s = m + w / 2 }
		add(on, seg(at(s), b, t), y0, y1)
	}
	for (const w of WALLS) w.p.slice(1).forEach((b, i) => wall(w.on, w.p[i], b, thick(w), w.y0, w.y1, i ? [] : w.doors))
	const portal = (on, { at, n, W, D, H, aw, ah, through, steps, benches, deep = through ? D : D * 0.5 }) => { // its two jambs, the head over the niche, the back
		const u = [-n[1], n[0]], q = (a, d) => [at[0] + u[0] * a - n[0] * d, at[1] + u[1] * a - n[1] * d], box = (a0, a1, d0, d1) => [q(a0, d0), q(a1, d0), q(a1, d1), q(a0, d1)]
		add(on, box(-W / 2, -aw / 2, 0, D), -1, H); add(on, box(aw / 2, W / 2, 0, D), -1, H); add(on, box(-aw / 2, aw / 2, 0, D), ah - 0.4, H)
		if (!through) add(on, box(-aw / 2, aw / 2, deep, D), -1, H)
		if (steps) for (let i = 0; i < steps.n; i++) add(on, box(-aw / 2, aw / 2, i * steps.run, deep), -1, (i + 1) * steps.rise)
		if (benches) for (const s of [-1, 1]) add(on, box(Math.min(s * benches.hw, s * aw / 2), Math.max(s * benches.hw, s * aw / 2), 0, benches.y), -1, benches.z)
	}
	add('upper', HOUSE.P, -1, HOUSE.h); add('upper', ANNEXE.P, -1, ANNEXE.h)
	portal('upper', HOUSE_PORTAL); portal('upper', HALL_PORTAL); portal('upper', EAST_PORTAL); portal('upper', LANE_GATE); portal('lower', TOMB_PORTAL)
	// the court of the Divankhana: outer walls, the door in the south one, arcade floor, columns, roof
	const [a, b, c, d] = ARCADE.out
	wall('upper', a, b, 0.8, -1, ARCADE.h); wall('upper', b, c, 0.8, -1, ARCADE.h); wall('upper', d, a, 0.8, -1, ARCADE.h, [[19.5, 1.6, 2.6]]); wall('upper', d, c, 0.8, -1, ARCADE.h, [[12, 1.8, 2.8]])
	for (const P of [rect(a[0], a[1], ARCADE.x0 + 0.4, d[1]), rect(ARCADE.x0, a[1], ARCADE.x1, ARCADE.z0 + 0.4), rect(ARCADE.x1 - 0.4, b[1], b[0], c[1])]) { add('upper', P, -1, ARCADE.floor); add('upper', P, ARCADE.h - 0.5, ARCADE.h) }
	for (const [p, q, n] of arcadeLines()) for (let i = 0; i <= n; i++) add('upper', ngon(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, 0.25, 6), 0, 3)
	const { V, H } = hallSides()
	add('upper', V, -1, HALL.floor); add('upper', H, HALL.floor, HALL.hallTop); add('upper', V, HALL.top - 1.4, HALL.top)
	V.forEach((v, i) => { const w = V[(i + 1) % 8]; add('upper', ngon(v[0], v[1], 0.32, 6), HALL.floor, 5); if (hallSides().open.includes(i)) add('upper', ngon((v[0] + w[0]) / 2, (v[1] + w[1]) / 2, 0.28, 6), HALL.floor, 5) })
	// the steps up to the rotunda, at the court's door
	for (let i = 0; i < 4; i++) add('upper', rect(...ROTUNDA_STEPS, -1413.4 + i * 0.35, 954.6), -1, HALL.floor - i * 0.4)
	add('lower', TOMB.P, -1, TOMB.h); add('lower', MOSQUE.P, -1, MOSQUE.h); add('lower', MOSQUE.P2, -1, MOSQUE.h2)
	add('lower', ngon(MOSQUE.minaret[0], MOSQUE.minaret[1], MOSQUE.r, 12), 0, MOSQUE.H)
	add('upper', ngon(...BAKUVI.at, BAKUVI.r, 8), -1, BAKUVI.h)
	add('upper', PASSAGE, -5, 0.2)
	for (const t of flightTreads()) add('upper', t.P, -5, t.y)
	for (const p of POOLS) add(p.on, ngon(...p.at, p.r, 8), -0.5, 0.5)
	return out
}
export function flightTreads(drop = UPPER - LOWER) {
	const { z0, z1, x, run, n } = FLIGHT
	return Array.from({ length: n }, (_, i) => ({ P: rect(x - run * (i + 1), z0, x - run * i, z1), y: 0.2 - drop * (i + 1) / (n + 1) }))
}
export { ngon, rect }

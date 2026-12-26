// The Old City's monuments by the Maiden Tower: the Bukhara and Multani caravanserais (15th century), the market
// square's arcade and the Haji Gayib bath-house (15th century). Their layout, shared by the model (oldMonuments.mjs),
// walk mode (cityDetail.mjs) and the ground (scripts/build_old_city_terrain.mjs). No three.js here.
// Scene metres [x east, z south] from 49.85 E, 40.375 N; heights over the ground at each one's `on`.
// The Bukhara caravanserai stands on OSM's outline. The others are not mapped, or not as they are: they are read off
// Esri World Imagery and Wikimedia Commons photos (reference only), good to about a metre; no heights are surveyed.
import { jumaSolids } from './jumaMosqueCore.mjs?v=1'
import { teaSolids } from './teaGardenCore.mjs?v=1'
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const along = (a, b, s) => { const l = dist(a, b) || 1; return [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l] }
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
// each side of a ring moved out by d
export function grow(P, d) {
	const s = Math.sign(area(P)), N = P.map((p, i) => { const q = P[(i + 1) % P.length], l = dist(p, q); return [(q[1] - p[1]) / l * s, -(q[0] - p[0]) / l * s] })
	return P.map((p, i) => { const a = N[(i + P.length - 1) % P.length], b = N[i], k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k] })
}
// a four-sided court with its corners cut off, c metres along each side
const cut = (R, c) => R.flatMap((p, i) => [along(p, R[(i + 3) % 4], c), along(p, R[(i + 1) % 4], c)])

// ---------- the caravanserais: one storey round a court of eight sides, a deep pointed niche to a room, one gate ----------
// P: outline; court: its four corners; arches: niches on a long side; gate: side of P it is on, metres along it,
// how far it stands out; its passage comes out at the middle niche of the court side facing it.
// pool: x, z, radius; tree: x, z, height
export const INNS = [
	{ name: 'bukhara', on: [-1088.8, 902.8], floor: 0.3, h: 4.5, cut: 2.6, arches: 3,
		P: [[-1119.4, 910.1], [-1097, 895], [-1083.6, 914.7], [-1106, 929.8]], court: [[-1109.4, 910.5], [-1099.4, 903.9], [-1092.5, 914.3], [-1102.6, 920.9]],
		gate: { side: 1, out: 1.6, W: 5.6, H: 5.3 }, pool: [-1101, 912.4, 1.3], tree: [-1104.2, 914.6, 4.6] },
	{ name: 'multani', on: [-1084.4, 902.8], floor: 0.3, h: 4.3, cut: 2, arches: 3,
		P: [[-1081.9, 915], [-1081.4, 889.2], [-1050.2, 889.6], [-1049.9, 915.2]], court: [[-1073, 910.4], [-1072.8, 895.6], [-1063.4, 895.8], [-1063.6, 910.6]],
		gate: { side: 0, out: 1.6, W: 5.6, H: 5.1 }, tree: [-1067.2, 904.6, 5.4] },
	// the Khan caravanserai (the small one): its lane front is a wall of arches with the door in the middle, the slope falls
	// away behind it (oldLandmarksCore.mjs has its other front and the tent over the court)
	{ name: 'khan', on: [-1211.8, 1088.4], floor: 0.2, h: 4.2, cut: 2.4, arches: 5, low: 4.5, plain: true,
		P: [[-1199.4, 1079.2], [-1223.5, 1098.8], [-1207.2, 1114.7], [-1183.4, 1098.5]], court: grow([[-1199.4, 1079.2], [-1223.5, 1098.8], [-1207.2, 1114.7], [-1183.4, 1098.5]], -4.6),
		gate: { side: 0, out: 0.3, W: 4.9, H: 4.6, w: 2.6, ah: 3.3 }, tree: [-1207.8, 1100.2, 4.2] },
]
const DEEP = 1.9, T = 0.5, OUT = 0.6 // niche depth, court wall, outer wall
export function inn(I) {
	const O = cut(I.court, I.cut), back = grow(O, DEEP), F = I.floor, top = I.h, walls = [], blocks = [], doors = [], g = I.gate
	const sides = O.map((a, i) => ({ a, b: O[(i + 1) % 8], long: i % 2 === 1 })) // a long side after each cut corner
	const [ga, gb] = [I.P[g.side], I.P[(g.side + 1) % 4]], u = along([0, 0], [gb[0] - ga[0], gb[1] - ga[1]], 1), s = Math.sign(area(I.P)), n = [u[1] * s, -u[0] * s]
	// the gate faces the court side nearest to it, at that side's middle niche
	const L = sides.filter(e => e.long), mid = e => along(e.a, e.b, dist(e.a, e.b) / 2), way = e => (mid(e)[0] - ga[0]) * n[0] + (mid(e)[1] - ga[1]) * n[1]
	const face = L.reduce((p, q) => (way(q) > way(p) ? q : p)), m = mid(face), at = (m[0] - ga[0]) * u[0] + (m[1] - ga[1]) * u[1], foot = along(ga, gb, at)
	const q = (a, d) => [foot[0] + u[0] * a + n[0] * d, foot[1] + u[1] * a + n[1] * d]
	const court = [], niche = []
	for (const e of sides) {
		const l = dist(e.a, e.b), k = e.long ? I.arches : 1, w = l / k, i = sides.indexOf(e), A = back[i], B = back[(i + 1) % 8], bl = dist(A, B)
		const holes = Array.from({ length: k }, (_, j) => [(j + 0.5) * w, Math.min(w - 0.5, 2.6), F + 3.05, F - 0.03])
		walls.push({ a: e.a, b: e.b, t: T, y0: -0.6, y1: top - 0.42, holes }); court.push(holes)
		const gated = e === face, off = (bl - l) / 2
		walls.push({ a: A, b: B, t: 0.4, y0: -0.6, y1: top - 0.42, holes: gated ? [[bl / 2, 2.3, F + 2.7, F - 0.03]] : [] })
		for (let j = 0; j <= k; j++) if (j && j < k) walls.push({ a: along(e.a, e.b, j * w), b: along(A, B, off + j * w), t: 0.45, y0: -0.6, y1: top - 0.42, holes: [] })
		walls.push({ a: e.a, b: A, t: 0.4, y0: -0.6, y1: top - 0.42, holes: [] })
		holes.forEach(([c], j) => { if (!(gated && j === (k - 1) / 2)) doors.push({ a: A, b: B, s: off + c, w: 0.95, y0: F, y1: F + 1.95, in: 0.24 }) })
	}
	// outer walls, the gate block standing out from its side with a deep arch and a lower one behind it
	const R = grow(I.P, -OUT / 2)
	R.forEach((a, i) => { const b = R[(i + 1) % 4]; walls.push({ a, b, t: OUT, y0: -(I.low || 1.6), y1: top, outer: true, holes: i === g.side ? [[(foot[0] - a[0]) * u[0] + (foot[1] - a[1]) * u[1], 2.5, F + 2.9, F - 0.3]] : [] }) })
	const half = g.W / 2
	walls.push({ a: q(-half, g.out - 0.4), b: q(half, g.out - 0.4), t: 0.8, y0: -1.6, y1: g.H, gate: true, holes: [[half, g.w || 3.3, F + (g.ah || 4), F - 0.3]] })
	for (const k of [-1, 1]) walls.push({ a: q(k * (half - 0.55), g.out - 0.8), b: q(k * (half - 0.55), -0.1), t: 1.1, y0: -1.6, y1: g.H, holes: [] })
	// the passage's sides, from the outer wall to the back of the niches
	const reach = -(way(face)) - DEEP
	for (const k of [-1, 1]) walls.push({ a: q(k * 1.45, -OUT), b: q(k * 1.45, -reach), t: 0.4, y0: -0.6, y1: top - 0.42, holes: [] })
	const gateRoof = [q(-half, g.out), q(half, g.out), q(half, -0.6), q(-half, -0.6)]
	return { O, back, walls, blocks, doors, F, top, gateRoof, gateH: g.H, n, u, foot,
		floors: [grow(O, DEEP - 0.1), [q(-1.4, g.out - 0.05), q(1.4, g.out - 0.05), q(1.4, -reach - 0.3), q(-1.4, -reach - 0.3)]] }
}

// ---------- the market square: a court below the lane, an arcade round three sides of it ----------
export const SQUARE = { on: [-1116, 946], y: 10, near: 10, h: 3.7, depth: 2.4, sill: 0.55, floor: 0.2, // gravel, over the setts and the mapped path
	// the arcade's front, column by column between these corners; arches on each stretch
	line: [[-1113.6, 960.6], [-1124.5, 942.8], [-1113.4, 935.6], [-1109, 943.6]], arches: [12, 8, 5],
	wall: [[-1107.2, 944.4], [-1109.4, 951.6]], // plain, on from the arcade's east end
	// carved gravestones in a row along the west wing, standing stones
	graves: [[-1118.9, 945.4], [-1118, 946.9], [-1117.1, 948.4], [-1116.2, 949.9], [-1115.3, 951.4], [-1114.4, 952.9], [-1113.5, 954.4]],
	// two rounds of paving in the gravel, on one the standing stones, on the other the stone rams and the horse
	rounds: [{ at: [-1115.4, 941.4], r: 1.25, R: 2 }, { at: [-1112.2, 946.9], r: 1.25, R: 2 }],
	stones: [[-1115.9, 940.9, 0.42, 1.9], [-1114.9, 941.1, 0.34, 1.5], [-1115.3, 942.1, 0.3, 1.2]],
	beasts: [[-1112.8, 946.5, 0.4, 1], [-1111.7, 946.4, 2.3, 0.9], [-1112, 947.7, 1.2, 1.1]] } // x, z, which way it looks, size
export const LEVELS = [{ y: SQUARE.y, near: SQUARE.near, P: [[-1112.4, 961.2], [-1127.4, 943.6], [-1113, 933], [-1107.4, 943.6], [-1109.6, 952]] },
	{ y: 10, near: 8, P: [[-1080, 913], [-1080, 892], [-1058, 892], [-1058, 913]] }] // under the Multani caravanserai
// the arcade's front and back lines (its back away from the court)
export function arcade() {
	const L = SQUARE.line, c = [-1116.5, 947.5], n = L.slice(1).map((b, i) => { const a = L[i], l = dist(a, b), v = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], s = (c[0] - a[0]) * v[0] + (c[1] - a[1]) * v[1] > 0 ? -1 : 1; return [v[0] * s, v[1] * s] })
	const at = (p, a, b) => { const k = SQUARE.depth / (b ? 1 + a[0] * b[0] + a[1] * b[1] : 1), v = b ? [a[0] + b[0], a[1] + b[1]] : a; return [p[0] + v[0] * k, p[1] + v[1] * k] }
	return { front: L, back: L.map((p, i) => (i === 0 ? at(p, n[0]) : i === L.length - 1 ? at(p, n[i - 1]) : at(p, n[i - 1], n[i]))) }
}

// ---------- the Haji Gayib bath-house: a low hall dug into the slope, its domes on a flat roof, one portal ----------
// domes: [x, z, radius, rise]
export const BATH = { on: [-1117.5, 968.6], h: 4.4, P: [[-1124.8, 976.6], [-1116.2, 964.4], [-1127, 946.7], [-1131, 944], [-1143, 951], [-1146, 966.5], [-1134, 969.3], [-1127.8, 973]],
	portal: { at: 3, W: 4.8, D: 1.5, H: 5.2, aw: 3, ah: 4.3 }, // metres along the front from its south end
	domes: [[-1124.6, 963.6, 3.3, 2.8], [-1132.5, 957.5, 2.6, 2.2], [-1120.3, 961.6, 1.7, 1.3], [-1125.8, 970.2, 1.1, 0.8], [-1130.8, 963.6, 1.4, 1], [-1134.6, 965.4, 1.1, 0.8], [-1136.4, 961.6, 1.1, 0.8], [-1140, 964.4, 1, 0.7],
		[-1127.4, 956.4, 1.2, 0.9], [-1129, 952.6, 1.1, 0.8], [-1133, 951.6, 1.1, 0.8], [-1137.6, 954.6, 1.2, 0.9], [-1141, 958.6, 1, 0.7], [-1129.4, 948.6, 0.8, 0.5]],
	lanterns: [[-1121.8, 966.6], [-1128, 960], [-1136.8, 957.8], [-1141.2, 954], [-1131.4, 947.4], [-1141.4, 961.8]], // on collars of their own
	posts: [[-1123, 978.6], [-1113.9, 965.6]] } // the chain before the front

// ---------- the ruins of St Bartholomew's chapel, in front of it: footings of rubble ----------
export const RUINS = { on: [-1112, 969], rail: [[-1119.4, 973.5], [-1112.5, 963.6], [-1104.6, 969.2], [-1111.5, 979]], walls: [[[-1118.6, 973.4], [-1112.4, 964.6], 0.9], [[-1112.4, 964.6], [-1105.6, 969.4], 0.7], [[-1105.6, 969.4], [-1111.6, 978], 0.5], [[-1116.4, 970.3], [-1113.6, 972.2], 1.1], [[-1111.2, 974.2], [-1108.8, 970.8], 0.8], [[-1113.6, 966.4], [-1111.2, 968.2], 1.2]] }

// Buildings the model stands in place of: a point (scene metres) in each outline, and whether the plain building was
// drawn before the model came: its place in the draws of colour (index.html) is kept, so no other building changes its own
export const MODELLED = [[-1104, 925, false], [-1078, 890, true], [-1132, 958, true], [-1150, 934, true], // the last: Çay Bağı 145 (teaGarden.mjs)
	// oldLandmarksCore.mjs: Khan, Gasim bey, the Khans' Palace, the two baths, Beyler mosque and its minaret, Khidir, Chin
	[-1203, 1097, true], [-1125, 1035, true], [-1127, 765, true], [-1135, 722, true], [-1135, 698, true], [-1337, 1246, true], [-1316, 973, true], [-1314.7, 986, true], [-1338, 1115.5, true], [-1488, 1005, true]]
const KX = Math.cos(40.375 * Math.PI / 180) * 111320, KY = 110540
export const inside = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
const modelled = ring => MODELLED.find(([x, z]) => inside(49.85 + x / KX, 40.375 - z / KY, ring))
export const isModelled = ring => !!modelled(ring)
export const keepsNumber = ring => !!modelled(ring)?.[2]

// collects prisms with heights over the ground at their `on`
export function prisms() {
	const out = []
	const seg = (a, b, t) => { const l = dist(a, b) || 1, nx = -(b[1] - a[1]) / l * t / 2, nz = (b[0] - a[0]) / l * t / 2; return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]] }
	const add = (on, P, bottom, top) => top > bottom && out.push({ P, holes: [], bottom, top, on })
	const wall = (on, { a, b, t, y0, y1, holes }) => {
		let s = 0
		for (const [m, w, h, sill = y0] of holes) { if (m - w / 2 > s + 0.01) add(on, seg(along(a, b, s), along(a, b, m - w / 2), t), y0, y1); add(on, seg(along(a, b, m - w / 2), along(a, b, m + w / 2), t), h - w * 0.2, y1); add(on, seg(along(a, b, m - w / 2), along(a, b, m + w / 2), t), y0, sill); s = m + w / 2 }
		add(on, seg(along(a, b, s), b, t), y0, y1)
	}
	return { out, seg, add, wall }
}
// whether a place stands clear of every monument here by r metres (parked cars)
let solids = null
export function offMonuments(x, z, r = 0) {
	solids ||= monumentSolids().map(({ P }) => { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); return { P, c, R: Math.max(...P.map(p => dist(p, c))) } })
	return !solids.some(({ P, c, R }) => dist(c, [x, z]) < R + r && (inside(x, z, P) || P.some((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < r })))
}
// what a walker bumps into or steps on
export function monumentSolids() {
	const { out, seg, add, wall } = prisms()
	for (const I of INNS) { const M = inn(I); for (const w of M.walls) wall(I.on, w); for (const P of M.floors) add(I.on, P, -1, M.F)
		for (const [p, r, h] of [[I.pool, I.pool?.[2], 0.5], [I.tree, 0.2, 2.5]]) if (p) add(I.on, [[p[0] - r, p[1] - r], [p[0] + r, p[1] - r], [p[0] + r, p[1] + r], [p[0] - r, p[1] + r]], M.F - 0.1, M.F + h) }
	const S = SQUARE, { front, back } = arcade()
	front.slice(1).forEach((b, i) => {
		const a = front[i], l = dist(a, b), n = S.arches[i]
		add(S.on, [a, b, back[i + 1], back[i]], -1, S.sill); add(S.on, [a, b, back[i + 1], back[i]], S.h - 0.4, S.h)
		wall(S.on, { a: back[i], b: back[i + 1], t: 0.5, y0: -1, y1: S.h, holes: [] })
		for (let k = 0; k <= n; k++) { const p = along(a, b, l * k / n); add(S.on, [[p[0] - 0.2, p[1] - 0.2], [p[0] + 0.2, p[1] - 0.2], [p[0] + 0.2, p[1] + 0.2], [p[0] - 0.2, p[1] + 0.2]], 0, S.h) }
	})
	add(S.on, [...front, S.wall[1]], -1, S.floor)
	wall(S.on, { a: S.wall[0], b: S.wall[1], t: 0.5, y0: -1, y1: 1.6, holes: [] })
	for (const [x, z] of S.graves) add(S.on, seg([x - 0.75, z - 0.46], [x + 0.75, z + 0.46], 0.55), 0, 0.8)
	for (const [x, z, r, h] of S.stones) add(S.on, [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 0, h)
	add(BATH.on, BATH.P, -1, BATH.h); { const p = bathPortal(); for (const k of [-1, 1]) add(BATH.on, seg(p.q(k * (p.W + p.aw) / 4, 0), p.q(k * (p.W + p.aw) / 4, p.D), (p.W - p.aw) / 2), -1, p.H) }
	RUINS.rail.forEach((a, i) => add(RUINS.on, seg(a, RUINS.rail[(i + 1) % 4], 0.12), -1, 1))
	for (const [a, b, h] of RUINS.walls) add(RUINS.on, seg(a, b, 0.8), -1, h)
	for (const { at: [x, z], r } of S.rounds) add(S.on, Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * Math.PI / 5) * r, z + Math.sin(i * Math.PI / 5) * r]), -1, S.floor + 0.14)
	for (const [x, z] of S.beasts) add(S.on, [[x - 0.45, z - 0.45], [x + 0.45, z - 0.45], [x + 0.45, z + 0.45], [x - 0.45, z + 0.45]], 0, 1.1)
	return [...out, ...jumaSolids(), ...teaSolids()]
}
// the bath-house's portal: at = the middle of its face, n = the way it looks
export function bathPortal() {
	const [a, b] = BATH.P, p = BATH.portal, c = along(a, b, p.at), l = dist(a, b), s = Math.sign(area(BATH.P)), n = [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s], u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = p.D
	return { ...p, n, u, at: [c[0] + n[0] * out, c[1] + n[1] * out], q: (k, d) => [c[0] + u[0] * k + n[0] * (out - d), c[1] + u[1] * k + n[1] * (out - d)] }
}

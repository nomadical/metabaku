// The Old City's other listed monuments: the Khan and Gasim bey caravanserais, the Palace of the Baku Khans, two bath-
// houses and six of the quarter mosques. Layout, shared by the model (oldLandmarks.mjs) and walk mode (cityDetail.mjs).
// No three.js here. Scene metres as in oldMonumentsCore.mjs; heights over the ground at each one's `on`.
// Outlines are OSM's (the Ashur, Molla Ahmed and Mirza Ahmed mosques, which it lacks, are read off Esri World Imagery and photos), domes are placed from that imagery,
// the rest is shaped from Wikimedia Commons photos (reference only). No heights are surveyed.
// Gasim bey: its front is from one photo (geotagged before it, 2014); its other sides are a guess.
import { along, grow, prisms } from './oldMonumentsCore.mjs?v=2'

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
// points against a side of a ring: q(metres along it, metres out of it)
export function side(P, i) {
	const a = P[i], b = P[(i + 1) % P.length], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = Math.sign(area(P)), n = [u[1] * s, -u[0] * s]
	return { a, b, l, u, n, q: (k, d) => [a[0] + u[0] * k + n[0] * d, a[1] + u[1] * k + n[1] * d] }
}

// ---------- Khan: what oldMonumentsCore's court of niches does not have ----------
// front: glazed arches [metres from the N corner off the door's middle, width, height]; back: the front down the slope, its
// portal `at` along it; tent: its peak, height over the walls
export const KHAN = { on: [-1211.8, 1088.4], h: 4.2, P: [[-1199.4, 1079.2], [-1223.5, 1098.8], [-1207.2, 1114.7], [-1183.4, 1098.5]],
	front: [[-9.6, 2.5, 2.3], [-5.6, 2.8, 2.5], [5, 3.4, 2.9], [10, 4, 3.3]],
	back: { side: 2, at: 17.5, W: 4.4, out: 0.7, sill: -0.9, slits: true }, tent: [-1202, 1098, 6.2] }

// ---------- Gasim bey: a low hall round a glazed court, a dome at three corners; one portal, a raised pavement before it ----------
// lattice: metres along the front of its small windows; pave: [metres deep, height]
export const GASIM = { on: [-1133.5, 1024.5], h: 4.3, P: [[-1143.3, 1031.8], [-1123.8, 1017.3], [-1107.1, 1039.6], [-1126.6, 1054.1]],
	glass: [[-1133, 1031.5], [-1122.6, 1023.8], [-1113.2, 1036.4], [-1123.4, 1043.6]], portal: { side: 0, at: 12.2, W: 5.4, out: 1.7, H: 4.9, aw: 1.9, ah: 3.1 }, lattice: [3.4, 6.6, 17.8, 21.6], pave: [3.6, 0.32],
	domes: [[-1137.3, 1031.2, 1.7, 1.1], [-1121.8, 1020.6, 1.7, 1.1], [-1124.2, 1048.6, 1.7, 1.1]] }

// ---------- the Khans' Palace: two wings on the lane, a gate tower at the south end of the first ----------
const A = [[-1136.3, 756.9], [-1129.7, 784.8], [-1118.8, 782.3], [-1122.8, 764.9], [-1105.1, 761.2], [-1107.7, 750.2]], W0 = dist(A[0], A[1]), TW = 5.7
export const KHANS = {
	on: [-1132.4, 777], h: 6.6,
	tower: { H: 8.6, P: [along(A[0], A[1], W0 - TW), A[1], A[2], along(A[2], A[3], TW)], arch: [2.6, 3.4], lancets: [4.8, 7] },
	wings: [
		{ on: [-1132.4, 777], P: [A[0], along(A[0], A[1], W0 - TW), along(A[2], A[3], TW), A[3], A[4], A[5]], windowed: [0, 2, 3, 5] },
		{ on: [-1142.4, 728], P: [[-1145.1, 714.5], [-1140.2, 740.1], [-1115.3, 735.4], [-1117.4, 724.6], [-1128.3, 726.7], [-1131.2, 711.9]], windowed: [0, 1, 3, 4] },
	] }

// ---------- the bath-houses: roofs a little over the ground, domes on them ----------
export const BATHS = [
	{ name: 'underground', on: [-1146, 695], h: 0.5, low: 3.2, P: [[-1148.3, 692.8], [-1145.1, 705.7], [-1130.2, 704.4], [-1125.1, 711.5], [-1102, 708.8], [-1102.4, 703], [-1106.2, 702.7], [-1107.1, 701.7], [-1114.6, 693.5], [-1123, 691]],
		plaster: true, glass: [[-1128, 694], [-1125, 694], [-1123.6, 706.5], [-1126.6, 706.5]],
		domes: [[-1116.3, 696.6, 2.2, 1.8], [-1113.7, 703.3, 2.2, 1.8], [-1138.6, 695.6, 1.4, 0.5], [-1141, 699.4, 1.4, 0.5], [-1136, 699.4, 1.4, 0.5]] },
	{ name: 'gasimbey', on: [-1333.7, 1232.1], h: 2.3, low: 2, P: [[-1351, 1250.4], [-1333.1, 1261.9], [-1323.7, 1243.1], [-1333.7, 1232.1], [-1336.2, 1235.7], [-1340.3, 1234]],
		domes: [[-1336.1, 1243.7, 2.6, 2], [-1332, 1237.3, 2.2, 1.7], [-1338.4, 1238.6, 1.9, 1.5], [-1331.2, 1243.9, 1.4, 1.1], [-1341.9, 1244.3, 1.5, 1.2], [-1335, 1250, 0.9, 0.7]] },
]

// ---------- the quarter mosques: plain stone boxes ----------
// windows: [side, metres along it, sill, width, height, pointed]; door: the same, dark; rail: metres out
export const MOSQUES = [
	{ name: 'beyler', on: [-1323.9, 979.2], h: 5, low: 4, P: [[-1325.5, 966], [-1323.1, 974.6], [-1328.7, 976.7], [-1327.6, 980.3], [-1323.9, 979.2], [-1319.6, 983.9], [-1309.7, 981.5], [-1308.6, 977.1], [-1309.2, 973.6], [-1310.8, 969.4], [-1317.5, 961.3]],
		dome: [-1315.3, 975.6, 2.4, 2.9], minaret: { at: [-1314.7, 986], r: 1.25, base: 1.8, balcony: 10.4, top: 12.8 } },
	{ name: 'khidir', on: [-1332.7, 1117.1], h: 7.4, low: 2, crest: true, rough: true, P: [[-1344.3, 1112.4], [-1340.8, 1120.1], [-1338.4, 1119.2], [-1337.9, 1120.3], [-1332.7, 1117.1], [-1334.6, 1114], [-1336.5, 1115], [-1339.2, 1109.8]],
		windows: [[3, 1.7, 1.7, 0.75, 1.5, true], [3, 4.5, 1.7, 0.75, 1.5, true], [3, 3.1, 4.7, 0.8, 1.1]], door: [0, 1.5, 1.8, 0.95, 1.9, true], steps: { side: 0, from: 0.9, to: 6.4, w: 1.2, up: 1.75 } },
	{ name: 'chin', on: [-1491.7, 1010.1], h: 4.6, low: 1, rail: 1.2, P: [[-1491.5, 999.6], [-1485.3, 999.8], [-1485.5, 1010.2], [-1491.7, 1010.1]] },
	{ name: 'ashur', on: [-1168, 1043.4], h: 7, low: 1.5, rough: true, P: [[-1173.3, 1040.6], [-1167.8, 1036.4], [-1164.5, 1040.3], [-1170.6, 1045.4]],
		windows: [[2, 1.6, 0.5, 0.7, 1.2], [2, 6.3, 0.5, 0.7, 1.2], [2, 4, 4.1, 1.1, 1.5]], rail: 0.9, railSides: [1, 2] },
	// carved: an inscription, as a window; kerb: a low wall in front of a side [side, metres out, height]
	{ name: 'molla ahmed', on: [-1203, 823.5], h: 4.6, low: 1.5, P: [[-1202.6, 819.6], [-1203.7, 827.3], [-1209.5, 827.3], [-1208.5, 819.9]],
		windows: [[0, 2, 0.15, 0.85, 1.4, true, 'grille'], [0, 6.3, 0.15, 0.85, 1.4, true, 'grille']], carved: [[0, 4.5, 3, 2.4, 0.55]], kerb: [0, 1.3, 0.4] },
	{ name: 'mirza ahmed', on: [-1200.8, 872.6], h: 4.2, low: 1.5, rough: true, P: [[-1202.9, 868.7], [-1198.6, 876.6], [-1194.9, 875.8], [-1195.1, 868.7]],
		carved: [[1, 2.4, 3, 1.1, 0.6]], annex: { P: [[-1194.9, 875.9], [-1192.4, 875.5], [-1192.4, 874.6], [-1194.9, 874.6]], h: 2.9, door: [0, 1.25, 0, 0.8, 2.05, true] } },
]
export const railLine = M => { const R = grow(M.P, M.rail), S = M.railSides; return S ? [R[S[0]], ...S.map(i => R[(i + 1) % R.length])] : [...R, R[0]] }

export function landmarkSolids() {
	const { out, seg, add, wall } = prisms()
	{ const e = side(KHAN.P, KHAN.back.side), b = KHAN.back; add(KHAN.on, seg(e.q(b.at - b.W / 2, b.out / 2), e.q(b.at + b.W / 2, b.out / 2), b.out), -4.5, KHAN.h) }
	add(GASIM.on, GASIM.P, -2.5, GASIM.h)
	{ const e = side(GASIM.P, 0), p = GASIM.portal, [d, h] = GASIM.pave; add(GASIM.on, seg(e.q(p.at - p.W / 2, p.out / 2), e.q(p.at + p.W / 2, p.out / 2), p.out), -2.5, p.H); add(GASIM.on, seg(e.q(0.1, d / 2), e.q(e.l - 0.1, d / 2), d), -2.5, h) }
	for (const w of KHANS.wings) add(w.on, w.P, -2.5, KHANS.h)
	for (const w of towerWalls()) wall(KHANS.on, w)
	for (const b of BATHS) add(b.on, b.P, -b.low, b.h)
	for (const b of BATHS) for (const [x, z, r, h] of b.domes) if (h > 1) add(b.on, [[x - r * 0.7, z - r * 0.7], [x + r * 0.7, z - r * 0.7], [x + r * 0.7, z + r * 0.7], [x - r * 0.7, z + r * 0.7]], b.h, b.h + h)
	for (const M of MOSQUES) {
		add(M.on, M.P, -M.low, M.h)
		if (M.minaret) { const { at: [x, z], base: r, top } = M.minaret; add(M.on, [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], -M.low, top) }
		if (M.rail) { const L = railLine(M); L.slice(1).forEach((b, i) => add(M.on, seg(L[i], b, 0.12), -M.low, 1)) }
		if (M.annex) add(M.on, M.annex.P, -M.low, M.annex.h)
		if (M.kerb) { const [i, d, h] = M.kerb, e = side(M.P, i); add(M.on, seg(e.q(0, d), e.q(e.l, d), 0.35), -M.low, h) }
		if (M.steps) for (const s of stairs(M)) add(M.on, s.P, -M.low, s.y)
	}
	return out
}
// the gate tower's walls: an arch through it from the lane to the garden
export function towerWalls() {
	const { P, H, arch: [w, h] } = KHANS.tower, R = grow(P, -0.35), y = { t: 0.7, y0: -2.5, y1: H }
	return R.map((a, i) => { const b = R[(i + 1) % 4], l = dist(a, b); return { a, b, ...y, holes: i % 2 ? [] : [[l / 2, w, h, -2.5]] } })
}
// steps along a wall, up to its door
export function stairs(M) {
	const { side: i, from, to, w, up } = M.steps, e = side(M.P, i), n = 9, land = 1.4, out = [{ P: [e.q(from, 0.02), e.q(from + land, 0.02), e.q(from + land, w), e.q(from, w)], y: up }]
	for (let k = 1; k < n; k++) { const d = (to - from - land) / (n - 1), s = from + land + d * (k - 1); out.push({ P: [e.q(s, 0.02), e.q(s + d, 0.02), e.q(s + d, w), e.q(s, w)], y: up * (1 - k / n) }) }
	return out
}

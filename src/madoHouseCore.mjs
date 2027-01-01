// The four-storey house next down the lane to Fountains Square, which stands before its neighbour towards the square, and the
// narrow one between it and the house over the covered passage. Its three upper storeys, their balconies, the side wall over
// the neighbour's roof and the glazed terrace on top are from a public 360° photo of July 2021; its ground floor, the café
// Mado with the columned doorway and the passage behind the open arches, from visitors' photos of 2022 to 2026 (all reference
// only). The narrow house is hidden in all of them: it is drawn on in the same step, which is a guess, and so are the
// measures along the passage. On the plan the house is one with the wing on Nizami, which is lower: split() parts them.
// No three.js: madoHouse.mjs and madoHall.mjs draw it, scripts/test_mado_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=2'
import { Y as SCROLLS } from './scrollHouseCore.mjs?v=2'
import { WALLS as NEXT, PASSAGE as THROUGH } from './passageHouseCore.mjs?v=2'

const A = [140.7, 123.5], M = [156.9, 129], E = NEXT[0][0], S = [135.85, 132.25], SIDE = [139.6, 125.6]
const YARD = [143.7, 153.1], BEND = [135.6, 148.7], WING = [[129.1, 160.4], [122.3, 156.8]], CUT = [128.83, 145.02], FAR = [152.1, 153.1] // CUT: where the wing begins on the wall shared with the café
export const WALLS = [[S, A], [A, M], [M, E]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])) // the side over the café's roof, the front, the narrow house
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = SCROLLS, WAVE = true
export const place = (k, d, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z] }

// street level: [wall, m from its left end, width]; rail: a stone balustrade in it; the second is the columned doorway
export const ground = [[1, 2.7, 2.6, 1], [1, 6.1, 1.6], [1, 8.3, 0.95], [1, 10.7, 2.4], [1, 14.9, 2.4], [2, 1.9, 2.3], [2, 5.6, 2.3]].map(([side, d, w, rail], i) => ({ side, i, d, w, rail, kind: 'open', x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2, y0: -0.6, y1: Y.open }))
export const DOOR = 1
export const AXES = [[2.4, 6.2], [2.7, 6.7, 10.7, 14.9], [1.9, 5.6]]
export const balconies = [[1, 2, 2, 4.1, 1.1], [1, 0, 3, 2.7, 0.95], [1, 2, 3, 2.7, 0.95], [1, 0, 4, 3.1, 0.95], [2, 1, 3, 2.7, 0.95]].map(([side, i, f, w, out]) => { const d = AXES[side][i]; return { side, i, f, d, x: on(side, d), w, out } })
export const BOX = { side: 1, i: 3, w: 2.9, out: 1, y0: Y.f4 - 0.05, y1: Y.f4 + 2.75 } // a balcony someone has glazed
const has = (side, i, f) => balconies.some(b => b.side === side && b.i === i && b.f === f)
export const windows = AXES.flatMap((L, side) => L.flatMap((d, i) => (side ? [2, 3, 4] : [3, 4]).map(f => { // the café's roof hides the side's lower storeys
	const door = has(side, i, f), w = door ? 1.3 : 1.2, base = Y['f' + f]; return { side, i, f, d, x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2, door, y0: base + (door ? 0.1 : 0.85), y1: base + [2.95, 2.75, 2.45][f - 2] }
}))).sort((p, q) => p.x - q.x)

// ---- the passage, on one straight line from the house's corner to the narrow one's end (they bend by 1.3°): x along, z out
export const LINE = [A, E], LONG = Math.hypot(E[0] - A[0], E[1] - A[1]), t = [(E[0] - A[0]) / LONG, (E[1] - A[1]) / LONG], DEEP = 5.2
export const hall = (x, z) => [A[0] + t[0] * x + t[1] * z, A[1] + t[1] * x - t[0] * z], along = p => (p[0] - A[0]) * t[0] + (p[1] - A[1]) * t[1]
const back = [hall(0.5, -DEEP), THROUGH[1]], meet = (() => { const v = [YARD[0] - M[0], YARD[1] - M[1]], u = [back[1][0] - back[0][0], back[1][1] - back[0][1]], s = ((back[0][0] - M[0]) * u[1] - (back[0][1] - M[1]) * u[0]) / (v[0] * u[1] - v[1] * u[0]); return [M[0] + v[0] * s, M[1] + v[1] * s] })()
export const PASSAGE = [hall(0.5, 0), back[0], meet, back[1]] // along its back from its closed west end to the portal into the next house
export const WEST = 0.5, EAST = along(back[1])
export const ALONG = [[0.5, 1.3, 'pier'], [1.3, 4.3, 'glass'], [4.3, 5, 'pier'], [5, 8, 'door'], [8, 8.7, 'pier'], [8.7, 11.7, 'glass'], [11.7, 12.4, 'pier'], [12.4, 15.4, 'glass'], [15.4, 16.1, 'pier'], [16.1, 19.1, 'door'], [19.1, 19.8, 'pier'], [19.8, 22.6, 'glass'], [22.6, 23.95, 'pier']]
export const TABLES = [2, 3.75, 9.35, 11.1, 13.1, 14.8, 20.45, 22.1].map((x, i) => ({ x, z: i % 2 ? -3.75 : -3.6 }))
export const TUBS = [[1.05, -0.95], [23.35, -0.95]] // big potted laurels inside the arches
export const PORTAL = [1.1, 4.1] // the gap in the wall to the next house, from the lane
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6, open = r => same(r[0], r.at(-1)) ? r.slice(0, -1) : r
// the plan's house -> [the wing on Nizami, the part on the lane]; null if the plan is another. Metres east and north, open
export function split(ring) {
	const R = open(ring), all = [M, YARD, BEND, ...WING, SIDE, A], at = all.map(p => R.find(q => same(p, q))); if (R.length !== all.length || at.some(p => !p)) return null
	return [[at[2], at[3], at[4], CUT], [at[0], at[1], at[2], CUT, at[5], at[6]]]
}
// the ground floor of either house without the passage; null if it is neither
export function opened(ring) {
	const R = open(ring), at = p => R.find(q => same(p, q)), [m, y, b, c, s, a, e, f] = [M, YARD, BEND, CUT, SIDE, A, E, FAR].map(at), [P1, P2, P3, P4] = PASSAGE
	if (m && y && b && c && s && a) return [P3, y, b, c, s, a, P1, P2]
	if (m && y && e && f) { const rest = R.filter(p => ![m, y, e, f].includes(p)).sort((p, q) => q[0] - p[0]); return [P4, f, ...rest, y, P3] }
	return null
}
export function solids() { // the piers, the balustrade, what is left of the wall to the next house, tables, tubs: [corners, height]
	const out = [], add = (at, x0, x1, z0, z1, top) => out.push([[at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], top])
	for (const k of [1, 2]) { let d = 0; for (const h of [...ground.filter(h => h.side === k), null]) { add((x, z) => place(k, x, z), d, h ? h.d - h.w / 2 : LEN[k], -0.45, 0.36, 4.2); if (h) { d = h.d + h.w / 2; if (h.rail) add((x, z) => place(k, x, z), h.d - h.w / 2, d, -0.14, 0.14, 0.96) } } }
	{ const [a, b] = [E, back[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (d, z) => [a[0] + v[0] * d + v[1] * z, a[1] + v[1] * d - v[0] * z]; for (const [d0, d1] of [[0, PORTAL[0]], [PORTAL[1], l]]) add(q, d0, d1, -0.24, 0.24, 4.2) }
	for (const q of TABLES) add(hall, q.x - 0.36, q.x + 0.36, q.z - 0.36, q.z + 0.36, 0.78)
	for (const [x, z] of TUBS) add(hall, x - 0.3, x + 0.3, z - 0.3, z + 0.3, 1.6)
	return out
}

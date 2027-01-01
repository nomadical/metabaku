// The two three-storey houses on the south side of the lane from Rəsul Rza to Fountains Square, one long front beyond
// N. Rəfibəyli 24: open arches with stone rails, paired windows, a glazed bay with a small dome, a gable over each house's
// first axis; and the cut corner on the square. From the public 360° photo of August 2022 (see wingedHouseCore.mjs),
// reference only, which shows them slantwise: the first house well, the second small, the corner hardly at all. How many
// bays the second has, the corner, and sizes (good to some 0.5 m) are guesses. No three.js: laneHouses.mjs draws them,
// scripts/test_lane_houses.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=2'
import { ON } from './wingedHouseCore.mjs?v=3'

const A = [191.4, 127.8], B = [170.9, 120.7], C = [148.3, 113.2], D = [146.3, 108.6]
export const WALLS = [[A, B], [B, C], [C, D]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const place = (k, d, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z] }

// the arches along each wall: [m from its left end, width, what stands in it]
const AXES = [[[1.8, 1.35, 'way'], [5.35, 2.3, 'grille'], [8.8, 2.1, 'rail'], [12.15, 2.1, 'open'], [15.5, 2.1, 'rail'], [18.95, 2.1, 'rail']], [[2.1, 1.9, 'open'], [5.95, 2.1, 'rail'], [9.75, 2.1, 'rail'], [13.55, 2.1, 'rail'], [17.35, 2.1, 'rail'], [21.2, 1.9, 'open']], [[LEN[2] / 2, 1.7, 'door']]]
export const ground = AXES.flatMap((L, side) => L.map(([d, w, kind]) => ({ side, d, x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2, y0: -0.6, y1: 4.1, arch: 1, rise: kind === 'way' || kind === 'door' ? w / 2 : 0.5, kind })))
export { ON }
export const LOGGIAS = [{ d0: 0, d1: LEN[0], deep: ON, ends: [0, 0] }, { d0: 0, d1: 22.5, deep: ON, ends: [0, 1] }] // the passage behind them: it comes from the corner house and runs on to the last arch, as wide as the one across the lane
const [a1, a2, a3, a4, a5, a6] = AXES[0].map(a => a[0]), [b1, ...bs] = AXES[1].map(a => a[0]), c = LEN[2] / 2
export const BAY = { d: a4, x: on(0, a4), w: 2.7, front: 1.5, out: 1.15 } // the glazed bay on the upper storey
export const balconies = [[0, a1, 3.1, 1.05, 2], [0, a4, 3.3, 1.05, 2], [0, a1 + 0.1, 3.4, 1.15, 3], [0, a4, 9.6, 1.05, 3], [1, b1, 3.2, 1.05, 2], [1, b1, 3.2, 1.05, 3], [2, c, 3, 1, 2], [2, c, 2.6, 0.95, 3]].map(([side, d, w, out, f]) => ({ side, d, x: on(side, d), w, out, f }))
const pair = (side, f, d, e, w, door, arch) => [-e, e].map(s => [side, f, d + s, w, door, arch])
export const windows = [
	[0, 2, a1, 1.25, 1, 1], ...pair(0, 2, a4, 0.56, 0.84, 1, 1), ...[a2, a3, a5, a6].flatMap(d => pair(0, 2, d, 0.56, 0.84, 0, 1)),
	[0, 3, a1, 1.15, 1], ...pair(0, 3, a2, 0.78, 0.95), [0, 3, a3, 1.1, 1], [0, 3, a5, 1.1, 1], ...pair(0, 3, a6, 0.78, 0.95),
	...pair(1, 2, b1, 0.56, 0.84, 1, 1), ...bs.flatMap(d => pair(1, 2, d, 0.82, 0.95)), [1, 3, b1, 1.15, 1], ...bs.flatMap(d => pair(1, 3, d, 0.82, 0.95)),
	[2, 2, c, 1.15, 1], [2, 3, c, 1.15, 1]].map(([side, f, d, w, door, arch]) => ({ side, f, d, x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2, door: !!door, y0: f === 2 ? (door ? 5.68 : 6.4) : door ? 9.88 : 10.55, y1: f === 2 ? 8.5 : 12.35, ...(arch && { arch: 1, rise: w / 2 }) })).sort((p, q) => p.x - q.x)
export const STAIRS = { d: 5.35, w: 1.6, z0: -0.6, z1: 2, top: 0.18, deep: 2.3 } // stairs to another shop below ground: in under an iron arch and straight down, square to the street, beneath the passage
export const GABLES = [on(0, a1), on(1, b1)]

// what stands in one's way under the arches and at the gate: [corners, height]
const box = (k, d0, d1, z0, z1) => [place(k, d0, z0), place(k, d1, z0), place(k, d1, z1), place(k, d0, z1)]
export function solids() {
	const out = []
	for (const [k, L] of LOGGIAS.entries()) { const list = ground.filter(h => h.side === k && h.kind !== 'door'); let d = L.d0; for (const h of [...list, null]) { const w = h ? h.x1 - h.x0 : 0, a = h ? h.d - w / 2 : L.d1; if (a - d > 0.1) out.push([box(k, d, a, -0.45, 0.3), 4]); if (h?.kind === 'rail' || h?.kind === 'grille') out.push([box(k, a, a + w, -0.1, 0.2), 0.96]); if (h) d = a + w } }
	return [...out, [box(0, STAIRS.d - STAIRS.w / 2 - 0.2, STAIRS.d + STAIRS.w / 2 + 0.2, STAIRS.z0 - 0.15, STAIRS.z1 + 0.1), 1.2]]
}
export const MIDDLE = [[189.3, 133.7], [169, 126.7], [151, 120.5]] // down the middle of the lane, for the footpath

// a house's ground floor with the passage cut out, for computers. ring: metres east and north, open
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
export function opened(ring) {
	for (const [k, L] of LOGGIAS.entries()) {
		const [a, b] = WALLS[k], n = ring.length, i = ring.findIndex(p => same(p, a)), j = ring.findIndex(p => same(p, b)); if (i < 0 || j < 0) continue
		const R = (i + 1) % n === j ? ring : [...ring].reverse(), o = R.findIndex(p => same(p, a)), t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]], deep = p => -((p[0] - a[0]) * t[1] - (p[1] - a[1]) * t[0]) // how far in from the wall
		const side = (p, q) => { const e = L.deep / deep(q); return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e] }, rest = Array.from({ length: n - 2 }, (_, m) => R[(o + 2 + m) % n]) // along the wall shared with a neighbour
		return [...rest, side(a, rest.at(-1)), ...(L.ends[1] ? [place(k, L.d1, -L.deep), place(k, L.d1, 0), b] : [side(b, rest[0])])]
	}
	return null
}
export const PASSAGE = [place(1, 0, -ON), place(1, LOGGIAS[1].d1, -ON), place(1, LOGGIAS[1].d1, 0)] // its outline from where the houses meet

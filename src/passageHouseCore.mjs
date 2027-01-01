// The four-storey house over the covered passage on the north side of the lane to Fountains Square, next to the house of scrolls:
// six open arches on the lane, behind them the restaurant Passage 145 with its carpets, the stairs to the hotel and a souvenir
// shop. The passage is from visitors' photos of 2023 to 2026 (reference only): the order of what stands in it is theirs, the
// measures along it are a guess, and so is the way the stairs turn. No photo of the front itself was found: its storeys follow
// the houses on both sides, which are one work with it (the house of scrolls, and the one next towards the square in a public
// 360° photo of July 2021: axes 4 m apart, columns by the third floor's windows, their hoods joined to one wave).
// No three.js: passageHouse.mjs and passageHall.mjs draw it, scripts/test_passage_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=2'
import { Y as SCROLLS, PASSAGE as THROUGH, WALLS as NEXT } from './scrollHouseCore.mjs?v=2'

const W = [164, 131.6], E = NEXT[0][0], BACK_W = [152.1, 153.1], X = [181.6, 149.4] // the front's two ends and where its side walls run to
export const WALLS = [[W, E]], LEN = [Math.hypot(E[0] - W[0], E[1] - W[1])]
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = SCROLLS, WAVE = true // every window of the third floor between columns
const t = [(E[0] - W[0]) / LEN[0], (E[1] - W[1]) / LEN[0]]
export const place = (k, d, z) => [W[0] + t[0] * d + t[1] * z, W[1] + t[1] * d - t[0] * z]
export const AXES = [[2.35, 6.3, 10.3, 14.3, 18.25, 22.2].map(d => [d, 'open', 2.5])]
export const ground = AXES[0].map(([d, kind, w], i) => ({ side: 0, i, d, w, kind, x: d, x0: d - w / 2, x1: d + w / 2, y0: -0.6, y1: Y.open }))
export const balconies = [[0, 3, 2.7, 0.95], [1, 4, 3.1, 0.95], [2, 2, 4.5, 1.1], [2, 3, 2.7, 0.95], [4, 3, 2.7, 0.95], [4, 4, 3.1, 0.95], [5, 2, 3.2, 1]].map(([i, f, w, out]) => ({ side: 0, i, f, d: AXES[0][i][0], x: AXES[0][i][0], w, out }))
const has = (i, f) => balconies.some(b => b.i === i && b.f === f)
export const windows = AXES[0].flatMap(([d], i) => [2, 3, 4].map(f => { const door = has(i, f), w = door ? 1.3 : 1.2, base = Y['f' + f]; return { side: 0, i, f, d, x: d, x0: d - w / 2, x1: d + w / 2, door, y0: base + (door ? 0.1 : 0.85), y1: base + [2.95, 2.75, 2.45][f - 2] } }))

// ---- the passage behind the arches: x along the lane from the house's west end, z out of its front, so -5.2 is its back
const across = (p, q, deep) => { const v = [q[0] - p[0], q[1] - p[1]], s = deep / (-v[0] * t[1] + v[1] * t[0]); return [p[0] + v[0] * s, p[1] + v[1] * s] }
export const DEEP = 5.2, PASSAGE = [W, across(W, BACK_W, DEEP), THROUGH[1]] // along its back from west to east; there the next house's begins
const inX = p => (p[0] - W[0]) * t[0] + (p[1] - W[1]) * t[1]
export const SIDE = [inX(PASSAGE[1]), inX(PASSAGE[2])] // where its back begins and ends
// what stands along the back, from west to east: [x0, x1, kind]
export const ALONG = [[-0.7, 0.4, 'stone'], [0.4, 3.4, 'glass'], [3.4, 4.7, 'carpet'], [4.7, 7.5, 'door'], [7.5, 8.8, 'carpet'], [8.8, 11.6, 'glass'], [11.6, 13.5, 'rough'], [13.5, 15.7, 'stairs'], [15.7, 16.8, 'rough'], [16.8, 18.8, 'window'], [18.8, 20.2, 'shop'], [20.2, 22.2, 'window'], [22.2, 23.7, 'rough']]
export const STEPS = Array.from({ length: 5 }, (_, i) => ({ x0: 13.6, x1: 15.6, z0: -4.96, z1: -3.35 - i * 0.29, top: 0.06 + (i + 1) * 0.16 }))
export const TABLES = [{ x: 1.35, z: -3.85, round: 1 }, { x: 3.35, z: -3.75 }, { x: 8.75, z: -3.75 }, { x: 10.85, z: -3.85, round: 1 }] // the long ones seat four, the round ones two
export const RUGS = [[0.35, 4.55, -4.7, -2.75], [7.6, 11.6, -4.7, -2.75]]
export const GOODS = [[16.9, 18.6, -4.7, -4.1, 1.7], [20.4, 22.1, -4.7, -4, 0.8]] // dresses on their stands; folded carpets
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
// the house's ground floor without the passage. ring: metres east and north, open; null if the plan is another
export function opened(ring) {
	const n = ring.length, i = ring.findIndex(p => same(p, W)); if (i < 0) return null
	const R = same(ring[(i + 1) % n], BACK_W) ? ring : [...ring].reverse(), o = R.findIndex(p => same(p, W)), Q = R.map((_, k) => R[(o + k) % n])
	return same(Q[1], BACK_W) && same(Q.at(-1), E) && same(Q.at(-2), X) ? [PASSAGE[1], ...Q.slice(1, -1), PASSAGE[2]] : null
}
export function solids() { // the piers on the lane, the tables, the stairs, what the shop has put out: [corners, height]
	const out = [], add = (x0, x1, z0, z1, top) => out.push([[place(0, x0, z0), place(0, x1, z0), place(0, x1, z1), place(0, x0, z1)], top])
	let d = 0; for (const h of [...ground, null]) { add(d, h ? h.x0 : END, -0.45, 0.36, 4.2); if (h) d = h.x1 }
	for (const q of TABLES) add(q.x - (q.round ? 0.4 : 0.75), q.x + (q.round ? 0.4 : 0.75), q.z - 0.4, q.z + 0.4, 0.78)
	for (const s of STEPS) add(s.x0, s.x1, s.z0, s.z1, s.top)
	for (const [x0, x1, z0, z1, top] of GOODS) add(x0, x1, z0, z1, top)
	return out
}

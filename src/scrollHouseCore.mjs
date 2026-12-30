// The four-storey house of scrolls between the lane to Fountains Square, Rəsul Rza and Nizami, across the lane from
// N. Rəfibəyli 24: channelled piers, a passage open at its cut corner, carved shields between long brackets, columns and
// curved hoods by the balconies, a deep cornice. From the public 360° photo of August 2022 taken on the crossing (reference
// only): where its bays and balconies are on the corner and the first 30 m of Rəsul Rza was worked out from it, good to some
// 0.4 m; the rest of that side carries on in the same step. Its shops are nizamiCore.mjs'. The two openings on the lane, the
// inside of the passage and the upper storeys on Nizami are guesses. No three.js: scrollHouse.mjs and scrollHall.mjs draw it,
// scripts/test_scroll_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=1'

const A = [187.2, 139.5], B = [194.7, 142.1], C = [196.8, 147.3], E = [175.2, 181.7], F = [169.7, 182.8], N = [159, 176.9]
export const WALLS = [[A, B], [B, C], [C, E], [E, F], [F, N]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])) // the lane, the open corner, Rəsul Rza, the corner on Nizami, Nizami
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = { open: 4.1, beam: 4.12, ledge: 5.1, f2: 5.6, f3: 9.7, f4: 13.6, cornice: 16.75, top: 18.1 }
export const place = (k, d, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z] }

// the axes along each wall, and what stands on each at street level: [m from its left end, kind, width]
export const AXES = [
	[[2.1, 'open', 2.2], [5.75, 'open', 2.2]], [[LEN[1] / 2, 'open', 2.2]],
	[[1.5, 'open', 2.2], [4.75, 'shop', 2.4], [8.3, 'shop', 2.5], [12.4, 'glass', 1.7], [17, 'barred', 1.3], [21.5, 'shop', 3], [25.9, 'shop', 3], [30.2, 'shop', 3], [34.3, 'shop', 2.9], [38.2, 'shop', 2.9]],
	[[LEN[3] / 2, 'shop', 3]], [[2.3, 'shop', 2.8], [6.4, 'portal', 2.3], [10.3, 'barred', 1.3]]]
export const ground = AXES.flatMap((L, side) => L.map(([d, kind, w], i) => ({ side, i, d, w, kind, x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2 })))
	.map(h => ({ ...h, ...(h.kind === 'barred' ? { y0: 1, y1: 3.1 } : h.kind === 'portal' ? { y0: -0.6, y1: 3.75, arch: 1 } : { y0: -0.6, y1: h.kind === 'shop' ? 3.98 : Y.open }) }))
// balconies: [wall, axis, storey, width, how far out]; those of the third floor stand between columns, the fourth floor's on top of them
export const balconies = [
	[1, 0, 2, 4.5, 1.25], [1, 0, 3, 2.9, 1.1], [1, 0, 4, 3.3, 1.05], [0, 0, 2, 3.2, 1], [0, 1, 3, 2.6, 0.95],
	[2, 0, 3, 2.6, 0.95], [2, 2, 2, 4.7, 1.15], [2, 2, 3, 2.7, 0.95], [2, 2, 4, 3, 0.95], [2, 4, 3, 2.6, 0.95], [2, 7, 2, 4.7, 1.15], [2, 7, 3, 2.7, 0.95], [2, 7, 4, 3, 0.95], [2, 9, 3, 2.6, 0.95],
	[3, 0, 2, 4.2, 1.15], [3, 0, 3, 2.9, 1], [4, 1, 2, 3.4, 1.05], [4, 1, 3, 2.7, 0.95]].map(([side, i, f, w, out]) => { const d = AXES[side][i][0]; return { side, i, f, d, x: on(side, d), w, out } })
const has = (side, i, f) => balconies.some(b => b.side === side && b.i === i && b.f === f)
export const windows = AXES.flatMap((L, side) => L.flatMap(([d], i) => [2, 3, 4].map(f => {
	const door = has(side, i, f), w = door ? 1.3 : 1.2, base = Y['f' + f]; return { side, i, f, d, x: on(side, d), x0: on(side, d) - w / 2, x1: on(side, d) + w / 2, door, y0: base + (door ? 0.1 : 0.85), y1: base + [2.95, 2.75, 2.45][f - 2] }
}))).sort((p, q) => p.x - q.x)

// the passage: in at the corner, out on Rəsul Rza and on the lane, dark shop fronts along its back
export const HALL = { end: 3.1, deep: 4, in: 5.2 } // it ends so far up Rəsul Rza, goes so deep there, and so deep in from the lane
const X = [181.6, 149.4] // the far end of the wall shared with the next house down the lane
export const PASSAGE = (() => { const far = place(0, 0, -1), n = [far[0] - A[0], far[1] - A[1]], v = [X[0] - A[0], X[1] - A[1]], s = HALL.in / (v[0] * n[0] + v[1] * n[1]); return [A, [A[0] + v[0] * s, A[1] + v[1] * s], place(2, HALL.end, -HALL.deep), place(2, HALL.end, 0)] })() // along its back, from the lane to Rəsul Rza
// the portal towards the next house, along the passage's first wall [from, to], and its height
export const PORTAL = [1.15, 4.15], PORTAL_TOP = 3.35
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
// the house's ground floor without the passage, for computers. ring: metres east and north, open; null if the plan is another
export function opened(ring) {
	const n = ring.length, i = ring.findIndex(p => same(p, A)); if (i < 0) return null
	const R = same(ring[(i + 1) % n], B) ? ring : [...ring].reverse(), o = R.findIndex(p => same(p, A)), Q = R.map((_, k) => R[(o + k) % n])
	return same(Q[1], B) && same(Q[2], C) && same(Q.at(-1), X) ? [...Q.slice(3), PASSAGE[1], PASSAGE[2], PASSAGE[3]] : null
}
// the piers one cannot walk through: [corners, height]
export function solids() {
	const out = [], box = (k, d0, d1) => [place(k, d0, -0.45), place(k, d1, -0.45), place(k, d1, 0.36), place(k, d0, 0.36)]
	for (const [k, to] of [[0, LEN[0]], [1, LEN[1]], [2, HALL.end]]) { let d = 0; for (const h of [...ground.filter(h => h.side === k && h.kind === 'open'), null]) { const a = h ? h.d - h.w / 2 : to; if (a - d > 0.1) out.push([box(k, d, a), 4.2]); if (h) d = h.d + h.w / 2 } }
	{ const [a, b] = PASSAGE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (d, z) => [a[0] + v[0] * d + v[1] * z, a[1] + v[1] * d - v[0] * z]; for (const [d0, d1] of [[0, PORTAL[0]], [PORTAL[1], l]]) out.push([[q(d0, -0.24), q(d1, -0.24), q(d1, 0.24), q(d0, 0.24)], 4.2]) }
	return out
}

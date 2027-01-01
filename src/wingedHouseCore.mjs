// The three-storey house at N. Rəfibəyli 24, where Rəsul Rza meets the lane to Fountains Square: two stone harpies
// carry the balcony on its cut corner, and a café (Entrée) sits behind the open arches; and the domed press kiosk in the
// middle of Rəsul Rza before it. Up Rəsul Rza, over the corner, along the lane. From a public 360° photo of August 2022
// taken on the crossing and a newer one of the corner, reference only: the corner arch and the ones beside it are ways into
// a covered passage; Entrée's front is inside it, its window stands over the stairs to a shop below ground, and
// after the next column comes one archway through to the yard, with a market in it. Sizes are good to some 0.4 m; the depths of the archway and the back of the kiosk are guesses. No three.js: wingedHouse.mjs and pressKiosk.mjs draw them,
// scripts/test_winged_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=2'

const S = [214.7, 120.2], P = [207.4, 130], Q = [202.2, 131.6], W = [191.4, 127.8]
export const WALLS = [[S, P], [P, Q], [Q, W]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = { arch: 4.1, frieze: 4.5, ledge: 5.12, f2: 5.6, f3: 9.8, cornice: 13.55, top: 14.9 }
// where on the strip a place is, d metres from the corner's edge, up Rəsul Rza (side 0) or the lane (side 2)
export const off = (side, d) => side ? on(2, d) : on(1, 0) - d
export const MID = on(1, LEN[1] / 2)
// a place by wall k: d metres along it, z out of it (in: below 0)
export const place = (k, d, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z] }

const hole = (side, d, w, y0, y1, rise, kind) => { const x = side === 1 ? MID : off(side, d); return { side, d, x, x0: x - w / 2, x1: x + w / 2, y0, y1, arch: 1, rise, kind } }
// the passage: one wide hall behind the arches. Entrée is no deeper than its window is wide, so its front, square to Rəsul Rza, stands
// just FROM m from the corner; the hall reaches DEEP m in from the lane and down it to the neighbour's wall, where the passage goes on
// behind the next houses' arches, ON m wide, as the passage across the lane is (the user, who knows the place, 2027-01-01; laneHousesCore.mjs)
export const FROM = 3.35, DEEP = 8.2, ON = 5.2, DOOR = { w: 1.9 }, LOGGIA = { d1: LEN[2] }
const X1 = [199.3, 113.8] // the far end of the wall shared with that neighbour
const deep = p => (Q[1] - p[1]) * (Q[0] - W[0]) / LEN[2] - (Q[0] - p[0]) * (Q[1] - W[1]) / LEN[2], reach = (a, b, d) => { const t = (d - deep(a)) / (deep(b) - deep(a)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] } // deep: how far in from the lane's wall
export const PASSAGE = [place(0, LEN[0] - FROM, 0), reach(place(0, LEN[0] - FROM, 0), place(0, LEN[0] - FROM, -1), DEEP), reach(W, X1, DEEP), reach(W, X1, ON)]
export const STAIRS = { d0: 3.7, d1: 6.6, z0: 0.5, z1: 1.8, top: 0.3, deep: 2.2 } // the opening of the stairs, inside its kerb, from column to column under Entrée's window; down towards the corner
// the archway with the market in it, right through the house into the yard behind; cut: its sides, metres along wall 0, and how far in each comes out
export const YARD = (() => {
	const d = 9.6, w = 2.1, [a, b] = [[199.3, 113.8], [201.4, 110.1]], near = LEN[0] - d + w / 2 + 0.16, far = LEN[0] - d - w / 2 - 0.16 // a to b: the house's wall on the yard
	const out = e => { const p = place(0, e, 0), q = place(0, e, -1), u = [q[0] - p[0], q[1] - p[1]], v = [b[0] - a[0], b[1] - a[1]]; return ((a[0] - p[0]) * v[1] - (a[1] - p[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]) }
	return { d, w, a, b, cut: { near, far, deep: [out(near), out(far)] } }
})()
export const ground = [hole(0, 1.9, 1.25, -0.6, 3.95, 0.5, 'way'), hole(0, 5, 2.1, -0.6, Y.arch, 0.75, 'shop'), hole(0, 9.6, 2.1, -0.6, Y.arch, 0.7, 'yard'),
	hole(1, 0, DOOR.w, -0.6, Y.arch, 0.95, 'corner'),
	hole(2, 1.95, 1.5, -0.6, Y.arch, 0.5, 'open'), hole(2, 5.05, 2.9, -0.6, Y.arch, 0.55, 'rail'), hole(2, 8.6, 2.1, -0.6, Y.arch, 0.5, 'rail')].sort((a, b) => a.x - b.x)
const BAL = [[0, 6.85, 3.5, 1.05], [1, 0, 3.9, 1.25]] // the balconies of both upper floors: side, middle, width, how far out
export const balconies = [2, 3].flatMap(f => BAL.map(([side, d, w, out]) => ({ f, side, x: side ? MID : off(0, d), w: side && f === 3 ? 3 : w, out: side && f === 3 ? 1.1 : out })))
export const windows = [2, 3].flatMap(f => [[0, 1.6], [0, 3.6], [0, 6.05, 1], [0, 7.65, 1], [0, 10.4], [1, 0, 1], [2, 1.7], [2, 3.8], [2, 5.65], [2, 7.9], [2, 9.8]].map(([side, d, door]) => {
	const x = side === 1 ? MID : off(side, d), w = door ? 1.15 : 1.06; return { f, side, d, x, x0: x - w / 2, x1: x + w / 2, door: !!door, y0: f === 2 ? (door ? Y.f2 + 0.08 : 6.4) : door ? Y.f3 + 0.08 : 10.55, y1: f === 2 ? 8.5 : 12.35 }
})).sort((a, b) => a.x - b.x)
export const FIGURES = [-1, 1].map(s => MID + s * 1.62) // the harpies, left and right of the door

// the house's ground floor with the passage and the archway to the yard cut out, for computers: two pieces, one on either side of
// the archway. ring: metres east and north, open; null if the plan is not the one this was drawn on
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
export function opened(ring) {
	const n = ring.length, i = ring.findIndex(p => same(p, P)); if (n !== 7 || i < 0) return null
	const R = same(ring[(i + 1) % n], Q) ? ring : [...ring].reverse(), p = R.findIndex(q => same(q, P)), [, q, w, x1, x2, x3, s] = R.map((_, k) => R[(p + k) % n]); if (!same(q, Q) || !same(w, W) || !same(s, S)) return null
	const { near, far, deep } = YARD.cut; return [[x1, place(0, near, -deep[0]), place(0, near, 0), ...PASSAGE.slice(0, 3)], [place(0, far, -deep[1]), x2, x3, s, place(0, far, 0)]]
}

// what stands in one's way: the piers between the arches, the terrace's rails, the stairs' railing: [corners, height]
export function solids() {
	const out = [], box = (k, d0, d1, z0, z1) => [place(k, d0, z0), place(k, d1, z0), place(k, d1, z1), place(k, d0, z1)], L = LEN[0]
	for (const [k, from, to] of [[0, L - FROM, L], [1, 0, LEN[1]], [2, 0, LOGGIA.d1]]) { let d = from; for (const h of [...ground.filter(h => h.side === k && ['way', 'corner', 'open', 'rail'].includes(h.kind)), null]) { const w = h ? h.x1 - h.x0 : 0, a = h ? h.x0 - on(k, 0) : to; if (a - d > 0.1) out.push([box(k, d, a, -0.45, 0.3), 4]); if (h?.kind === 'rail') out.push([box(k, a, a + w, -0.1, 0.2), 0.96]); if (h) d = a + w } }
	const r = L - YARD.d - YARD.w / 2; out.push([box(0, r, r + 0.42, -3.3, -0.75), 2.2]) // the market's shelves in the archway
	return [...out, [box(0, L - STAIRS.d1 - 0.3, L - STAIRS.d0 + 0.2, 0.3, STAIRS.z1 + 0.2), 1.3]]
}

// ---- the kiosk ---- its front looks up Rəsul Rza to the crossing
const AXIS = (() => { const l = Math.hypot(S[0] - P[0], S[1] - P[1]); return [(P[0] - S[0]) / l, (P[1] - S[1]) / l] })() // up the street
export const KIOSK = { at: [213.32, 131.67], w: 4.3, d: 2.4, eaves: 3.05, top: 3.6, dome: 5.05, tip: 6.1, main: 3.4 } // in the photo it takes 44 % of the street's width, with the bottles, and as much is free on either side; main: the part under the dome; the rest is the lower box with the fridge
export const kioskAt = (x, z) => [KIOSK.at[0] - AXIS[1] * x + AXIS[0] * z, KIOSK.at[1] + AXIS[0] * x + AXIS[1] * z].map(v => +v.toFixed(3)) // x to the right as one faces its front, z towards one

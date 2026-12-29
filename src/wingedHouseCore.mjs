// The three-storey house at N. Rəfibəyli 24, where Rəsul Rza meets the lane to Fountains Square: two winged women of stone
// carry the balcony on its cut corner, and a café (Entrée) sits behind the open arches; and the domed press kiosk in the
// middle of Rəsul Rza before it. Up Rəsul Rza, over the corner, along the lane. From a public 360° photo of August 2022
// taken on the crossing, reference only: it shows the corner and the lane's side well, Rəsul Rza's side slantwise. Sizes
// are good to some 0.4 m; the back of the kiosk is a guess. No three.js: wingedHouse.mjs and pressKiosk.mjs draw them,
// scripts/test_winged_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=1'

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
export const LOGGIA = { d0: 0.9, d1: 10.1, deep: 2.3 }, DOOR = { w: 1.9, deep: 1.7 } // the café's terrace behind the lane's arches; the corner door
export const ground = [hole(0, 1.9, 1.25, -0.6, 3.95, 0.5, 'way'), hole(0, 4.7, 2.1, -0.6, Y.arch, 0.75, 'shop'), hole(0, 7.7, 1.8, -0.6, Y.arch, 0.7, 'shop'), hole(0, 10.4, 1.8, -0.6, Y.arch, 0.7, 'market'),
	hole(1, 0, DOOR.w, -0.6, Y.arch, 0.95, 'corner'),
	hole(2, 1.95, 1.5, -0.6, Y.arch, 0.5, 'open'), hole(2, 5.05, 2.9, -0.6, Y.arch, 0.55, 'rail'), hole(2, 8.6, 2.1, -0.6, Y.arch, 0.5, 'rail')].sort((a, b) => a.x - b.x)
const BAL = [[0, 6.85, 3.5, 1.05], [1, 0, 3.9, 1.25]] // the balconies of both upper floors: side, middle, width, how far out
export const balconies = [2, 3].flatMap(f => BAL.map(([side, d, w, out]) => ({ f, side, x: side ? MID : off(0, d), w: side && f === 3 ? 3 : w, out: side && f === 3 ? 1.1 : out })))
export const windows = [2, 3].flatMap(f => [[0, 1.6], [0, 3.6], [0, 6.05, 1], [0, 7.65, 1], [0, 10.4], [1, 0, 1], [2, 1.7], [2, 3.8], [2, 5.65], [2, 7.9], [2, 9.8]].map(([side, d, door]) => {
	const x = side === 1 ? MID : off(side, d), w = door ? 1.15 : 1.06; return { f, side, d, x, x0: x - w / 2, x1: x + w / 2, door: !!door, y0: f === 2 ? (door ? Y.f2 + 0.08 : 6.4) : door ? Y.f3 + 0.08 : 10.55, y1: f === 2 ? 8.5 : 12.35 }
})).sort((a, b) => a.x - b.x)
export const FIGURES = [-1, 1].map(s => MID + s * 1.62) // the winged women, left and right of the door

// the house's plan with the terrace and the corner door cut out, for computers: its floors stand over them, before the front
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
export function opened(ring) { // ring: metres east and north, open; the same way round again
	const n = ring.length, i = ring.findIndex(p => same(p, P)); if (i < 0) return ring
	const back = !same(ring[(i + 1) % n], Q), R = back ? [...ring].reverse() : ring, p = R.findIndex(q => same(q, P)), rest = []
	if (!same(R[(p + 1) % n], Q) || !same(R[(p + 2) % n], W)) return ring
	for (let k = 2; k <= n; k++) rest.push(R[(p + k) % n]) // from W round to P
	const notch = (k, d0, d1, deep) => [place(k, d0, 0), place(k, d0, -deep), place(k, d1, -deep), place(k, d1, 0)], m = LEN[1] / 2
	const out = [...rest, ...notch(1, m - DOOR.w / 2 - 0.15, m + DOOR.w / 2 + 0.15, DOOR.deep), Q, ...notch(2, LOGGIA.d0, LOGGIA.d1, LOGGIA.deep)]
	return back ? out.reverse() : out
}

// ---- the kiosk ---- its front looks up Rəsul Rza to the crossing
const AXIS = (() => { const l = Math.hypot(S[0] - P[0], S[1] - P[1]); return [(P[0] - S[0]) / l, (P[1] - S[1]) / l] })() // up the street
export const KIOSK = { at: [214.35, 129.5], w: 5.2, d: 2.4, eaves: 3.05, top: 3.6, dome: 5.05, tip: 6.1, main: 4.1 } // main: the part under the dome; the rest is the lower box with the fridge
export const kioskAt = (x, z) => [KIOSK.at[0] - AXIS[1] * x + AXIS[0] * z, KIOSK.at[1] + AXIS[0] * x + AXIS[1] * z].map(v => +v.toFixed(3)) // x to the right as one faces its front, z towards one

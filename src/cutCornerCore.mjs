// The three-storey house of 1890 where Nizami meets Gogol Street, with its corner cut off, as a front with real relief: up
// Gogol Street, over the cut corner, along Nizami. From a public 360° photo of December 2021 taken on the crossing,
// reference only: it shows the corner and the Gogol side well, the far end of that side small. Of the Nizami side only a
// blur was found: it is given the same parts in the same order, which is a guess, as are sizes (good to some 0.3 m) and
// how much of the corner is cut off (the map draws it whole). No three.js: cutCorner.mjs draws it,
// scripts/test_cut_corner.mjs checks it.
import { strip } from './reliefKitCore.mjs?v=1'

const S = [314.7, 202.6], C = [306.7, 228.2], W = [275.5, 217.5], CUT = 2.1
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), from = (a, b, d) => a.map((v, i) => v + (b[i] - v) * d / len(a, b))
export const CORNER = C, P = from(C, S, CUT), Q = from(C, W, CUT) // the corner on the map; where the cut leaves Gogol Street and Nizami
export const WALLS = [[S, P], [P, Q], [Q, W]], LEN = WALLS.map(w => len(...w))
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = { f1: 4.85, f2: 9.25, cornice: 12.75, top: 13.95, base: 1.35 }

// where along the strip a place is, d metres from the cut corner along Gogol Street (side 0) or Nizami (side 2)
export const off = (side, d) => side ? on(2, d) : on(1, 0) - d
export const PORCH = 6.2 // m from the corner: a door between two windows, pilasters and a pediment round them
const ROWS = { 0: [[10.2, 'rr'], [12, 'rr'], [13.9, 'fr'], [15.7, 'ff'], [17.5, 'rr'], [19.4, 'ff'], [21.2, 'fr'], [23.1, 'rr']], 2: [[10.4, 'rr'], [12.2, 'rr'], [14.1, 'fr'], [15.9, 'ff'], [17.8, 'rr'], [19.7, 'rr'], [21.6, 'ff'], [23.4, 'fr'], [25.3, 'rr'], [27.2, 'rf'], [29, 'rr']] }
// the storeys' openings: { x, w, f: 1 or 2, door, porch, y0, y1 }
export const openings = [0, 2].flatMap(side => [[2.06, 'rr', 1.15], [PORCH - 1.62, 'rr', 0.8, 1], [PORCH, 'ff', 1.2, 1], [PORCH + 1.62, 'rr', 0.8, 1], ...ROWS[side]].flatMap(([d, kinds, w = 1.02, porch]) => [1, 2].map(f => ({ x: off(side, d), side, d, w, f, porch, door: kinds[f - 1] === 'f' }))))
	.concat([1, 2].map(f => ({ x: on(1, LEN[1] / 2), side: 1, d: 0, w: 1.05, f, door: true })))
	.map(o => ({ ...o, x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.f === 1 ? (o.door ? Y.f1 + 0.12 : 5.6) : o.door ? Y.f2 + 0.12 : 10.05, y1: o.f === 1 ? 7.5 : 11.9 })).sort((a, b) => a.x - b.x)
// a balcony under every run of doors
export const balconies = [1, 2].flatMap(f => {
	const D = openings.filter(o => o.f === f && o.door), out = []
	for (const o of D) { const l = out.at(-1); if (l && l.side === o.side && o.x - l.last < 2) { l.x1 = o.x1 + 0.6; l.last = o.x } else out.push({ f, side: o.side, last: o.x, porch: o.porch, x0: o.x0 - (o.porch && f === 1 ? 1.5 : 0.65), x1: o.x1 + (o.porch && f === 1 ? 1.5 : 0.65) }) }
	return out
})
// what the ground floor is: bays: [Gogol Street's, Nizami's], as nizamiCore.mjs lists them from left to right
export const ground = bays => bays.flatMap((list, k) => { const side = k * 2, n = list.length, D = LEN[side] / n; return list.map((b, i) => { const x = on(side, (i + 0.5) * D), w = b.t === 'shop' ? (b.name === 'DERIMOD' ? 2.1 : 2.6) : b.t === 'portal' ? 1.7 : 1.1; return { b, side, x, x0: x - w / 2, x1: x + w / 2, y0: b.t === 'blank' ? 1.6 : -0.6, y1: b.t === 'blank' ? 3.3 : 3.75, arch: b.t === 'blank' ? 0 : 1, rise: b.t === 'portal' ? 0.85 : 0.32, kind: b.t } }) })
	.concat([{ side: 1, b: {}, x: on(1, LEN[1] / 2), x0: on(1, LEN[1] / 2) - 0.6, x1: on(1, LEN[1] / 2) + 0.6, y0: -0.6, y1: 3.6, arch: 1, rise: 0.6, kind: 'corner' }]).sort((a, b) => a.x - b.x)

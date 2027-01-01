// The two-storey house between Nizami Street, Fountains Square and the lane, its three street fronts in one, round the corners:
// segmental arches between channelled piers, windows in pairs over them, long balconies, a deep cornice, a glazed terrace on
// the roof. From public photos (reference only): a 360° photo of March 2021 taken on the square, measured to some 0.5 m near the
// corner and 1.5 m at the far end, one of July 2021 for the lane, two of 2019 for Nizami (four even bays, measured to some 0.3 m), and pictures of December 2026 for what is in it now (Popeyes
// below, the Khan restaurant above, the Irish pub on the roof). The third and the last bay on the square stand behind a kiosk
// and trees there: their place is worked out from the piers. No three.js: cornerCafe.mjs draws it, scripts/test_corner_cafe.mjs
// checks this.
import { strip } from './reliefKitCore.mjs?v=2'

const E = [122.3, 156.8], N = [105.4, 147.5], C = [120.5, 118.4], O = [139.6, 125.6]
export const WALLS = [[E, N], [N, C], [C, O]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])) // 0: Nizami, 1: the square, 2: the lane
const TURN = 0.5
export const STRIP = strip(WALLS, TURN), { END, ARCS, bend, on } = STRIP
export const Y = { spring: 2.78, arch: 3.35, ledge: 4.2, f2: 4.75, sill: 5.3, head: 7.25, cornice: 8.65, top: 10.15, roof: 12.75 }
// k: which wall, u: metres along it from its left end, z: out of it -> metres east and north
export const place = (k, u, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * u + t[1] * z, a[1] + t[1] * u - t[0] * z] }
const sq = d => LEN[1] - d // on the square things are measured from the corner

const arch = (side, u, w, kind) => { const x = on(side, u); return { side, u, x, w, kind, x0: x - w / 2, x1: x + w / 2, y0: -0.6, y1: Y.arch, arch: 1, rise: Y.arch - Y.spring } }
const BAYS = [28.5, 21.5, 14.6, 8.6, 3.05] // the middles of the five bays on the square
const NORTH = [2.77, 7.27, 11.77, 16.27] // and of the four on Nizami
export const ground = [...NORTH.map((u, i) => arch(0, u, 2.5, i === 1 ? 'canopy' : 'grid')), ...BAYS.map(d => arch(1, sq(d), 2.42, 'grid')), arch(2, 2.55, 2.4, 'rail'), arch(2, 6.45, 2.4, 'rail'), arch(2, 10.45, 2.6, 'door'), arch(2, 14.8, 2.5, 'rail')]
const span = (side, a, b) => [on(side, a), on(side, b)]
// channelled, from the foot to the cornice
export const PIERS = [[0.4, 1], [4.69, 5.35], [9.19, 9.85], [13.69, 14.35], [18.05, 18.7]].map(q => span(0, ...q)).concat([[32.2, 31.5], [25.3, 24.6], [18.1, 17.4], [11.7, 11], [5.75, 5.05], [1.25, 0.6]].map(([a, b]) => span(1, sq(a), sq(b))), [[0.6, 1.2], [4.05, 4.75], [8.1, 8.75], [12.25, 12.95], [16.7, 17.35], [18, 18.55]].map(q => span(2, ...q)))
const window = (side, u, pair, second) => { const x = on(side, u); return { side, u, pair, second, f: 2, x, x0: x - 0.43, x1: x + 0.43, y0: Y.sill, y1: Y.head, kind: 'wood' } }
export const windows = [...NORTH.map(u => [u - 0.77, u + 0.77, 0]), ...BAYS.map(d => [sq(d) - 0.78, sq(d) + 0.78, 1]), [1.85, 3.25, 2], [5.65, 7.1, 2], [9.7, 11.25, 2], [14, 15.55, 2]].flatMap(([a, b, side], i) => [window(side, a, i, 0), window(side, b, i, 1)])
export const NICHE = { side: 2, u: 19.3, f: 2, x: on(2, 19.3), x0: on(2, 18.92), x1: on(2, 19.68), y0: 6.1, y1: 7.65, arch: 1, rise: 0.2 } // the small window by the taller house
export const BALCONIES = [[1, sq(23.6), sq(19.5)], [1, sq(10.7), sq(6.5)], [2, 5.9, 11]].map(([side, a, b]) => ({ side, x0: on(side, a), x1: on(side, b), out: 0.95 }))
export const PIPES = [on(0, 10.05), on(1, sq(24.35)), on(1, sq(12.2)), on(2, 4.9), on(2, 13.1)]
export const TERRACE = { posts: [0.4, 3.4, 6.4, 9.4, 12.4, 15.6].map(u => on(0, u)).concat(ARCS[0].reduce((a, b) => a + b) / 2, [28.9, 25, 21.4, 17.9, 14.3, 10.8, 7.3, 3.8].map(d => on(1, sq(d))), ARCS[1].reduce((a, b) => a + b) / 2, [3, 6, 9, 12, 15, 18].map(u => on(2, u))), sign: [on(2, 4.2), on(2, 13.8)], box: [on(2, 18.25), on(2, 20.1)], deep: 4.2 }
export const CANOPY = { side: 0, u: ground[1].u, x: ground[1].x, w: 4, out: 1.25, y0: 4, y1: 4.5 } // over Popeyes' door on Nizami
// the house's plan (metres, not closed) with its two street corners cut off, so that they stay inside the round ones
export const blunted = R => R.flatMap((p, i) => {
	if (![N, C].some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.6)) return [p]
	return [R.at(i - 1), R[(i + 1) % R.length]].map(q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return p.map((v, k) => v + (q[k] - v) * TURN / l) })
})
// boxes of flowers in front of the lane's arches with a balustrade, [wall, u0, u1]
export const PLANTERS = [[2, 1.3, 7.7], [2, 13.5, 16.1]], BOX = { z0: 0.55, z1: 1.05, h: 0.62 }
export const solids = () => PLANTERS.map(([k, a, b]) => [[[a, BOX.z0], [b, BOX.z0], [b, BOX.z1], [a, BOX.z1]].map(q => place(k, ...q)), 0.9])

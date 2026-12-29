// The two-storey house on the corner of Fountains Square and the lane, both its street fronts in one, round the corner:
// segmental arches between channelled piers, windows in pairs over them, long balconies, a deep cornice, a glazed terrace on
// the roof. From public photos (reference only): a 360° photo of March 2021 taken on the square, measured to some 0.5 m near the
// corner and 1.5 m at the far end, one of July 2021 for the lane, and pictures of December 2026 for what is in it now (Popeyes
// below, the Khan restaurant above, the Irish pub on the roof). The third and the last bay on the square stand behind a kiosk
// and trees there: their place is worked out from the piers. No three.js: cornerCafe.mjs draws it, scripts/test_corner_cafe.mjs
// checks this.
import { strip } from './reliefKitCore.mjs?v=1'

const N = [105.4, 147.5], C = [120.5, 118.4], O = [139.6, 125.6]
export const WALLS = [[N, C], [C, O]], LEN = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])) // 0: the square, 1: the lane
export const STRIP = strip(WALLS, 0.5), { END, ARCS, bend, on } = STRIP
export const Y = { spring: 2.78, arch: 3.35, ledge: 4.2, f2: 4.75, sill: 5.3, head: 7.25, cornice: 8.65, top: 10.15, roof: 12.75 }
// k: which wall, u: metres along it from its left end, z: out of it -> metres east and north
export const place = (k, u, z) => { const [a, b] = WALLS[k], t = [(b[0] - a[0]) / LEN[k], (b[1] - a[1]) / LEN[k]]; return [a[0] + t[0] * u + t[1] * z, a[1] + t[1] * u - t[0] * z] }
const sq = d => LEN[0] - d // on the square things are measured from the corner

const arch = (side, u, w, kind) => { const x = on(side, u); return { side, u, x, w, kind, x0: x - w / 2, x1: x + w / 2, y0: -0.6, y1: Y.arch, arch: 1, rise: Y.arch - Y.spring } }
const BAYS = [28.5, 21.5, 14.6, 8.6, 3.05] // the middles of the five bays on the square
export const ground = [...BAYS.map((d, i) => arch(0, sq(d), 2.42, i === 2 ? 'canopy' : 'grid')), arch(1, 2.55, 2.4, 'rail'), arch(1, 6.45, 2.4, 'rail'), arch(1, 10.45, 2.6, 'door'), arch(1, 14.8, 2.5, 'rail')]
const span = (side, a, b) => [on(side, a), on(side, b)]
// channelled, from the foot to the cornice
export const PIERS = [[32.35, 31.65], [25.3, 24.6], [18.1, 17.4], [11.7, 11], [5.75, 5.05], [1.25, 0.6]].map(([a, b]) => span(0, sq(a), sq(b))).concat([[0.6, 1.2], [4.05, 4.75], [8.1, 8.75], [12.25, 12.95], [16.7, 17.35], [18, 18.55]].map(q => span(1, ...q)))
const window = (side, u, pair, second) => { const x = on(side, u); return { side, u, pair, second, f: 2, x, x0: x - 0.43, x1: x + 0.43, y0: Y.sill, y1: Y.head, kind: 'wood' } }
export const windows = [...BAYS.map(d => [sq(d) - 0.78, sq(d) + 0.78, 0]), [1.85, 3.25, 1], [5.65, 7.1, 1], [9.7, 11.25, 1], [14, 15.55, 1]].flatMap(([a, b, side], i) => [window(side, a, i, 0), window(side, b, i, 1)])
export const NICHE = { side: 1, u: 19.3, f: 2, x: on(1, 19.3), x0: on(1, 18.92), x1: on(1, 19.68), y0: 6.1, y1: 7.65, arch: 1, rise: 0.2 } // the small window by the taller house
export const BALCONIES = [[0, sq(23.6), sq(19.5)], [0, sq(10.7), sq(6.5)], [1, 5.9, 11]].map(([side, a, b]) => ({ side, x0: on(side, a), x1: on(side, b), out: 0.95 }))
export const PIPES = [on(0, sq(24.35)), on(0, sq(12.2)), on(1, 4.9), on(1, 13.1)]
export const TERRACE = { posts: [32.4, 28.4, 24.9, 21.4, 17.9, 14.3, 10.8, 7.3, 3.8].map(d => on(0, sq(d))).concat(ARCS[0].reduce((a, b) => a + b) / 2, [3, 6, 9, 12, 15, 18].map(u => on(1, u))), sign: [on(1, 4.2), on(1, 13.8)], box: [on(1, 18.25), on(1, 20.1)], deep: 4.2 }
export const CANOPY = { x: ground[2].x, w: 4, out: 1.25, y0: 4, y1: 4.5 } // over Popeyes' door on the square
// boxes of flowers in front of the lane's arches with a balustrade, [wall, u0, u1]
export const PLANTERS = [[1, 1.3, 7.7], [1, 13.5, 16.1]], BOX = { z0: 0.55, z1: 1.05, h: 0.62 }
export const solids = () => PLANTERS.map(([k, a, b]) => [[[a, BOX.z0], [b, BOX.z0], [b, BOX.z1], [a, BOX.z1]].map(q => place(k, ...q)), 0.9])

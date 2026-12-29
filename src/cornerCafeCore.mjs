// The two-storey café on the corner of the lane and Fountains Square, its front on the lane: segmental arches with stone
// balustrades between channelled piers, windows in pairs under pink awnings, a balcony over the middle pier, a deep cornice
// and a glazed terrace on the roof. All of it from a public 360° photo of July 2021 (reference only), measured from it to some
// 0.4 m; the names on it are that year's. Its other fronts are nizamiCore.mjs'.
// No three.js: cornerCafe.mjs draws it, scripts/test_mado_house.mjs checks this.
import { strip } from './reliefKitCore.mjs?v=1'

export const WALLS = [[[120.5, 118.4], [139.6, 125.6]]], LEN = [Math.hypot(19.1, 7.2)]
export const STRIP = strip(WALLS, 0.02), { END, bend, on } = STRIP
export const Y = { spring: 2.78, arch: 3.35, ledge: 4.2, f2: 4.75, sill: 5.3, head: 7.25, cornice: 8.65, top: 10.15, roof: 12.75 }
const [a, b] = WALLS[0], t = [(b[0] - a[0]) / LEN[0], (b[1] - a[1]) / LEN[0]]
export const place = (k, d, z) => [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z]
export const ground = [[2.55, 2.4, 'rail', 'Corner'], [6.45, 2.4, 'rail'], [10.45, 2.6, 'door'], [14.8, 2.5, 'rail', 'Corner']].map(([d, w, kind, name], i) => ({ side: 0, i, d, w, kind, name, x: d, x0: d - w / 2, x1: d + w / 2, y0: -0.6, y1: Y.arch, arch: 1, rise: Y.arch - Y.spring }))
export const PIERS = [[0.12, 1], [4.05, 4.75], [8.1, 8.75], [12.25, 12.95], [16.7, 17.35], [18, 18.55]] // channelled, from the foot to the cornice
export const windows = [[1.85, 3.25], [5.65, 7.1], [9.7, 11.25], [14, 15.55]].flat().map((d, i) => ({ side: 0, i, f: 2, d, x: d, x0: d - 0.43, x1: d + 0.43, y0: Y.sill, y1: Y.head, kind: 'wood' }))
export const NICHE = { side: 0, i: 8, f: 2, d: 19.3, x: 19.3, x0: 18.92, x1: 19.68, y0: 6.1, y1: 7.65, arch: 1, rise: 0.2 } // the small window by the taller house
export const BALCONY = { x0: 5.9, x1: 11, out: 0.95 }
export const TERRACE = { posts: [0.25, 3, 6, 9, 12, 15, 18], sign: [15, 18], box: [18.25, 20.1], deep: 4.5 } // posts along the edge, the panel with its name, the dark glass box beside it

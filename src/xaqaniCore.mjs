// The Xaqani shopping centre (Xaqani Ticarət Mərkəzi), from Rəsul Rza Street round the corner to Xaqani Street, as a front
// with real relief: where its arches, columns, panel bands, glass and two entrances are. From a public 360° photo of August
// 2022 and visitors' photos of 2025 and 2026 on the map (reference only). How many arches stand right of the porch on Rəsul
// Rza is counted from the side and the map's wall is too short for a fifth; the wing past the great entrance on Xaqani is
// taken to be like the near one; heights are read off by eye. No three.js: xaqani.mjs draws it, scripts/test_xaqani.mjs checks it.
import { strip } from './reliefKitCore.mjs?v=2'

export const A = [204.6, 153.8], B = [224.1, 125.2], C = [228.8, 124], D = [269, 137.7] // left to right as the streets see it
export const WALLS = [[A, B], [B, C], [C, D]]
export const STRIP = strip(WALLS, 0.25), { END, bend, on } = STRIP
export const LONG = WALLS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]))
export const PITCH = 3.62, HALF = 1.3 // m: from arch to arch, half an arch's width
export const Y = { spring: 2.65, crown: 3.95, course: 4.62, frieze: 5, ledge: 6.28, cornice: 18, top: 19.5, glass: [[6.55, 8.1], [10.3, 11.5], [13.5, 14.7], [16.7, 18]], bands: [[8.1, 10.3], [11.5, 13.5], [14.7, 16.7]] }
export const PORCH = { x: 15.55, half: 3.6, deep: 2.5 } // the shell over the entrance on Rəsul Rza; deep: how far in its shops stand
export const GATE = { x0: 12, x1: 34.5, x: 23.25, half: 3.75, deep: 4.6 } // the set-back middle on Xaqani, x along its wall

const arch = (wall, d, o) => ({ wall, d, x: on(wall, d), ...o })
export const arches = [
	...[0, 1, 2].map(i => arch(0, 2.26 + i * PITCH, { kind: 'clothes', name: i === 1 ? '' : 'ERNO', look: 'erno', door: i === 1 })),
	...[0, 1, 2, 3].map(i => arch(0, 21.61 + i * PITCH, i ? { kind: 'houseware', awning: 1 } : { kind: 'food', door: 1 })),
	arch(1, LONG[1] / 2, { kind: 'houseware', awning: 1, door: 1 }),
	...[0, 1].map(i => arch(2, 2.6 + i * PITCH, { kind: 'houseware', awning: 1 })), arch(2, 2.6 + 2 * PITCH, { kind: 'food', name: 'Salam Baku', look: 'navy', door: 1 }),
	arch(2, 36.55, { kind: 'food', name: 'Baku Center Inn', look: 'navy', door: 1 }), arch(2, 36.55 + PITCH, { kind: 'clothes' }),
]
// the columns, singles by the corners and the porch, else in pairs
export const columns = [0.18, 0.72, ...[1, 2].flatMap(i => [0.45 + i * PITCH - 0.28, 0.45 + i * PITCH + 0.28]), 11.2, 19.95, ...[1, 2, 3].flatMap(i => [19.8 + i * PITCH - 0.28, 19.8 + i * PITCH + 0.28]), 34.1].map(d => on(0, d))
	.concat([0.36, 0.86, LONG[1] - 0.86, LONG[1] - 0.36].map(d => on(1, d)), [0.55, ...[1, 2].flatMap(i => [0.79 + i * PITCH - 0.28, 0.79 + i * PITCH + 0.28]), 11.45, 34.95, 38.08, 38.64, 41.9].map(d => on(2, d)))
// how far the panel bands reach towards the porch, storey by storey, from its middle; all glass between
export const STEPS = [[-6.3, 4.9], [-3.6, 2.9], [-1.5, 1.5]]
export const NAMES = [['ERNO', 'erno'], ['Büyükfırat', 'board'], ['Damat Tween', 'bare'], ['Kafeden', 'orange'], ['Salam Baku', 'navy'], ['Baku Center Inn', 'navy'], ['Podium', 'bare'], ['Brands', 'bare']]

// The building's ground plan with the porch and the set-back middle cut out of it, for what is drawn in relief before them.
export const place = (wall, d, z) => { const [a, b] = WALLS[wall], L = LONG[wall], t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return [a[0] + t[0] * d + t[1] * z, a[1] + t[1] * d - t[0] * z] }
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6
export function hollowed(ring) { // ring: metres east and north, open; the same way round again
	const i = ring.findIndex(p => same(p, A)), n = ring.length; if (i < 0) return ring
	const back = !same(ring[(i + 1) % n], B), R = back ? [...ring].reverse() : ring, a = R.findIndex(p => same(p, A)), d = R.findIndex(p => same(p, D)); if (d < 0) return ring
	const rest = []; for (let k = d; k !== (a + 1) % n; k = (k + 1) % n) rest.push(R[k])
	const notch = (w, x0, x1, deep) => [place(w, x0, 0), place(w, x0, -deep), place(w, x1, -deep), place(w, x1, 0)]
	const out = [...rest, ...notch(0, PORCH.x - PORCH.half, PORCH.x + PORCH.half, PORCH.deep), B, C, ...notch(2, GATE.x0, GATE.x1, GATE.deep)]
	return back ? out.reverse() : out
}

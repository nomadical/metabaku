// Nizami 50, the house with the round corner by Fountains Square, as a front with real relief: its layout, unrolled into
// one flat strip (reliefKitCore.mjs) from its east end, round the corner and down Rəsul Rza. From photos on Wikimedia Commons ("Yaşayış binası,
// Nizami küçəsi, 50 (2)", "Nezami Street"), reference only: they show the half from the big doorway to the corner; the
// half to the east repeats it, and sizes are read off by eye. The wing down Rəsul Rza goes on over the next house of the map to
// the flower shop in its last doorway, as a public 360° photo of August 2022 shows it (reference only): its bays, doorways and
// shop windows are counted there; which shop has which window is a guess but for the flowers. No three.js: nizami50.mjs draws it, scripts/test_nizami50.mjs checks it.
import { strip } from './reliefKitCore.mjs?v=2'

export const A = [246.4, 208.4], B = [190.1, 190.1], C = [187.1, 184.6], D = [204.6, 153.8] // the walls' ends, metres round Fountains Square's ORIGIN
export const BAY = Math.hypot(A[0] - B[0], A[1] - B[1]) / 13, TOP = 19.15
export const FLOORS = [0, 4.4, 8.5, 13, 16.45] // the storeys' floors, and where the cornice begins
const TURN = 4.7 // m from where the two streets' walls would meet to where the round corner begins

export const STRIP = strip([[A, B], [C, D]], TURN), { END, ARCS, bend } = STRIP, [[ARC0, ARC1]] = ARCS, MID = (ARC0 + ARC1) / 2

// what stands where. axis: a bay with doors onto balconies, 2: the great ones over a doorway
export const BAYS = []
const AXIS = { 0: 1, 3: 1, 6: 2, 11: 2 }, WEST = 8, W = (END - ARC1) / WEST
for (let i = 0; i < 13; i++) BAYS.push({ x: (i + 0.5) * BAY, w: BAY, axis: AXIS[i] || 0, i, ac: (i * 7) % 5 })
for (let i = 0; i < WEST; i++) BAYS.push({ x: ARC1 + (i + 0.5) * W, w: W, axis: i === 3 || i === 7 ? 2 : 0, i: 13 + i, ac: (i * 3 + 1) % 5, west: 1 })
// the wing's ground floor: a shop window a bay, w wide, but for the doorways; a small door with a pediment between two of them
export const WING_AT = bend(ARC1).p.map((v, i) => v - bend(ARC1).t[i] * (ARC1 - STRIP.on(1, 0))) // where its x is 0: the corner the two walls would make
export const WING = { w: 2.6, x: BAYS.slice(13).map((b, i) => b.x + (i === 5 ? -0.35 : i === 6 ? 0.35 : 0)), door: ARC1 + 6 * W, flowers: 7 }
// openings: x0, x1, y0, y1, arch, kind: pvc, wood, shop, door, barred, real (Miniso's own front: nizamiEast.mjs)
export function openings() {
	const O = [], add = (x, w, y0, y1, kind, more) => O.push({ x0: x - w / 2, x1: x + w / 2, y0, y1, kind, ...more })
	for (const b of BAYS) {
		const [, f1, f2, f3] = FLOORS
		if (b.axis) add(b.x, 1.3, f1 + 0.22, f1 + 3.05, 'pvc', { f: 1, door: 1, b }); else add(b.x, 1.3, f1 + 0.95, f1 + 3.15, 'pvc', { f: 1, b })
		add(b.x, 1.25, f2 + 0.2, f2 + 2.95, 'wood', { f: 2, door: 1, b })
		if (b.axis) add(b.x, 1.15, f3 + 0.2, f3 + 2.7, 'pvc', { f: 3, door: 1, b }); else add(b.x, 1.15, f3 + 0.85, f3 + 2.7, 'pvc', { f: 3, b })
	}
	for (const s of [-1, 0, 1]) { const x = MID + s * 1.16; add(x, 0.82, 5.3, 7.75, 'pvc', { f: 1, drum: 1 }); add(x, 0.82, 8.75, 11.7, 'wood', { f: 2, door: 1, drum: 1 }); add(x, 0.82, 13.25, 15.9, 'pvc', { f: 3, drum: 1 }) }
	add(MID, 2.1, -0.4, 3.75, 'door', { arch: 1, drum: 1 })
	return O
}
// is there wall for a balcony's two brackets (reliefKit.mjs), w wide with its floor at y, or do they hang before an opening?
export const carried = (x, w, y, holes) => [-1, 1].every(s => { const c = x + s * (w / 2 - 0.42); return !holes.some(h => c + 0.16 > h.x0 && c - 0.16 < h.x1 && h.y1 > y - 1.45 && h.y0 < y) })

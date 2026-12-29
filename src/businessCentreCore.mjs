// Baku Business Centre on the boulevard, Neftçilər avenue: its measures, shared with scripts/test_business_centre.mjs.
// Sizes and heights: street panoramas of 2018-2022 from the avenue, the west and the quay solved together, press and travel photos and
// aerial imagery, used as references only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: z along the building's axis, out of the gateway to the avenue (minus: towards the sea), x to its right as one
// looks at the gateway, y up; 0, 0 is under the gateway's front
const through = (P, v) => { // a smooth line through [z, value], z falling
	let i = 0; while (i < P.length - 2 && v < P[i + 1][0]) i++; const s = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]) }, [a, p] = P[i], [b, q] = P[i + 1], h = b - a, t = (v - a) / h
	return p * (1 + 2 * t) * (1 - t) ** 2 + s(i) * h * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + s(i + 1) * h * t * t * (t - 1)
}
export const fall = (z, x = 0) => (z > 1 ? 0.042 : 0.0335) * (z - 1) + 0.0075 * x * Math.min(1, Math.max(0, -z / 40)) // the plaza: it falls three metres to the sea
export const ENDS = [-5, -92.8], EAVES = [[-5, 8.6], [-10, 12.3], [-15.5, 15.5], [-27, 18.9], [-42, 20.3], [-57, 19.6], [-74, 17.1], [-92.8, 12.3]]
export const half = z => through(EAVES, z) // the leaf-shaped roof: half its width
export const high = z => 6.6 + 14.8 * (z - ENDS[1]) / (ENDS[0] - ENDS[1]) // its upper edge: one plane, falling to the sea
export const STRIP = 4.7, FRONT = -86.3, THICK = [0.28, 1.2] // the ring's width at the sides, its inner edge towards the sea, its thickness at the lip and inside
export const over = z => 0.9 + 2.9 * Math.min(1, Math.max(0, (-z - 10) / 54)) // how far it stands out over the glass
export const glass = z => half(z) - over(z)
export const soffit = (z, d) => high(z) - THICK[0] - (THICK[1] - THICK[0]) * d / STRIP
export const LEVELS = [-1.4, 1.3, 4.4, 7.4, 10.5, 13.6, 16.7, 19.8], BAY = 1.87
export const END = { foot: -59.4, top: -63.6, y0: -1.4, y1: 11.1, n: 16, band: 9.9 }, START = -8 // the leaning glass wall towards the sea
export const plinth = z => Math.max(fall(z) + 0.35, 7.4 + 8.7 * (z + 15) / 34) // the pale foot of the side walls
export const COLS = [[7, -88.4], [14.4, -74.3], [16, -67]], COL = 0.5
export const DRUM = { half: 8.2, R: 10, z: 0.6, back: -11.2, top: 33.7 }, drumZ = x => DRUM.z - DRUM.R + Math.sqrt(DRUM.R ** 2 - x * x)
export const drumTop = z => { const d = DRUM.z - z; return DRUM.top - 0.5 * d - 0.03 * d * d }
export const OVAL = { y: 28.3, a: 3.4, b: 2.4 }, SKY = { z: -5.8, a: 2.9, b: 2.3 } // the round window and the skylight
export const ARCH = { w: 3.1, spring: 7.4, top: 13.9 }, NICHE = { w: 2.5, spring: 7.5, top: 10.65, z: -2.7, door: 2.85, leaf: 2.2 }
export const vault = (A, x) => A.spring + (A.top - A.spring) * Math.max(0, 1 - Math.min(1, Math.abs(x) / A.w) ** 1.95) ** 0.54
export const BLADE = { P: [[8.75, -0.9], [12.5, -5.5], [16.1, -15.5]], thick: 0.55, top: 23.2, knee: [0.62, 19.5], lean: 0.7 } // the two pale walls beside it
export const bladeAt = t => [0, 1].map(k => (1 - t) ** 2 * BLADE.P[0][k] + 2 * t * (1 - t) * BLADE.P[1][k] + t * t * BLADE.P[2][k])
export const bladeTop = t => { const [k, y] = BLADE.knee; return t < k ? BLADE.top - (BLADE.top - y) * (t / k) ** 1.8 : y * (1 - (t - k) / (1 - k)) }
export const DECK = { y: 15.9, step: -30 } // the flat roof with the plant behind the gateway; the white one after it falls with the ring
export const APRON = 5.5 // dark paving round it

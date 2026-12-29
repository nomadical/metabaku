// Fountains Square as it is: where its fountains, colonnade, carousel, planted beds and lamps stand.
// Outlines of the pools, the carousel and the colonnade's walk are OpenStreetMap's; the beds, the coloured paving and
// the planters are read off aerial imagery (their edges run under the trees: good to a metre or two); what each thing
// looks like is from photos on Wikimedia Commons, 2010 to 2026 (reference only). Heights are read off people standing by.
// No three.js here: fountainsSquare.mjs draws it, scripts/test_fountains_square.mjs checks it.
// All in metres east and north of ORIGIN.
export const ORIGIN = [49.8367, 40.3708]
const KX = 111320 * Math.cos(40.375 * Math.PI / 180), KY = 110950
export const toLonLat = ([x, y]) => [ORIGIN[0] + x / KX, ORIGIN[1] + y / KY]
export const toLocal = ([lon, lat]) => [(lon - ORIGIN[0]) * KX, (lat - ORIGIN[1]) * KY]

// OSM w273101274
export const SQUARE = [[-97, 38.1], [-90.6, 40.3], [114.4, 107.9], [118.9, 96], [92.3, 26.8], [74.7, -24.3], [67.2, -34.9], [5, -55.3], [-2.5, -57.8], [-10, -60.1], [-51.4, -74.7], [-58.9, -77], [-96, 34.5]]

export const BOWL = { at: [-17.2, -0.3], r: 5.5 }        // the great bowl on a fluted foot (w25452496)
export const STEPPED = { at: [10.3, 23.9], r: 2.75, hippos: 12 } // onyx steps the water runs down, stone hippos round it (w176301129)
export const SPHERES = { ring: [[73.9, 62.8], [70.8, 54.5], [79.1, 51.4], [82.3, 59.6]] } // steel balls on a round trough (w273101278)
export const SMALL_POOLS = [ // mapped, but in no photo we have: plain low basins
	{ ring: [[57.1, -14.7], [60.8, -18.1], [63.7, -15], [59.9, -11.6]], jets: 4 },
	{ ring: circle([60.2, 67.6], 2.3, 16), jets: 3 },
]
export const CHANNEL = [[62.2, 45.3], [45.7, 6.2], [9.3, -6.4], [11.5, -12.3], [50.4, 1.5], [67.5, 43.3]] // w1503988891, under the trees
export const COLONNADE = { at: [-24.5, -2.8], r: 11.7, from: 88, to: 282, columns: 10, h: 3.3 } // degrees from east, turning north
export const CAROUSEL = { at: [-33, -33.4], r: 4.9 }      // w273101275
export const PALM_DRUM = { at: [75, 71.9], r: 3.1, h: 0.9 }
export const TUBS = [[70.2, 75, 1.4], [87, 81.5, 1.4]]  // round wooden flower tubs

export const BEDS = [
	[[-22.5, 13.5], [-10, 12], [-7, 15], [-6, 23.5], [-4, 28], [-12, 33], [-29, 33]],
	[[-30, 38], [-10, 38], [-4, 43], [8, 43], [14, 37.5], [34, 45.5], [52, 53], [57, 62], [52, 72], [42, 73.5], [22, 66.5], [-34, 48]],
	[[19.5, 23], [37, 30.8], [44, 34.8], [48.5, 39], [52, 45.6], [35, 38.6], [17.8, 31.2]],
	[[1, 8], [5, -3], [9.5, -4], [44, 8], [59, 44.5], [57.5, 46.5], [53, 36], [47, 30], [39, 25.5], [18, 16]],
	[[-9, -14], [5, -13.5], [11, -14.5], [51.8, -0.2], [69.2, 42.4], [75, 45], [74, 36], [67, 14], [64, 3], [56, -6], [46, -9], [26, -17], [6, -22], [-9, -27]],
	[[-38, 30], [-62, 22.5], [-72, 25.5], [-79, 20], [-72, -4], [-62, -20], [-54, -42], [-42, -42], [-41, -26], [-39.5, -17], [-41.5, -8], [-42, 3], [-37.5, 12], [-32.5, 14]],
	[[-41, 37], [-63, 30], [-73, 33.5], [-80, 35], [-43, 46.5]],
	[[-44, -46], [-27, -43], [-24, -48], [-44, -55]],
	circle([38, -21.5], 1, 24).map(([x, y]) => [38 + (x - 38) * 9, -21.5 + (y + 21.5) * 5.5]),
	circle([11, -33], 3.4, 18),
]
export const NE_ZONE = [[55, 69], [90, 87.5], [81, 61], [67, 63.5]] // coloured setts round the palm drum

function circle([x, y], r, n) { return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] }) }
export { circle }
export const inside = ([x, y], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) s = !s } return s }
export const edgeDist = ([x, y], P) => { let m = Infinity; P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)) }); return m }
export const inSquare = (lon, lat) => inside(toLocal([lon, lat]), SQUARE)

export function columns() {
	const { at, r, from, to, columns: n } = COLONNADE
	return Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return { a, p: [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r] } })
}
// what nothing else may stand on: every pool and built thing, as outlines
export function built() {
	return [circle(BOWL.at, BOWL.r + 0.1, 24), circle(STEPPED.at, 3.9, 24), SPHERES.ring, ...SMALL_POOLS.map(p => p.ring), CHANNEL, circle(CAROUSEL.at, CAROUSEL.r + 0.3, 24), circle(PALM_DRUM.at, PALM_DRUM.r, 18), ...TUBS.map(([x, y, r]) => circle([x, y], r, 12)), ...columns().map(c => circle(c.p, 0.55, 8))]
}
// the tree register's points are a few metres off: one on the paving belongs in the bed beside it
// -> where it goes, or null for one that stands in something built with no bed near
export function plant(p, reach = 7) {
	if (BEDS.some(b => inside(p, b))) return p
	let best = null
	for (const b of BEDS) {
		const d = edgeDist(p, b)
		if (d > reach || best && d >= best.d) continue
		for (let r = d + 0.4; r < d + 4; r += 0.4) for (let k = 0; k < 24; k++) { // the nearest spot well inside
			const q = [p[0] + Math.cos(k * Math.PI / 12) * r, p[1] + Math.sin(k * Math.PI / 12) * r]
			if (inside(q, b) && edgeDist(q, b) > 0.8) { best = { d, q }; r = Infinity; break }
		}
	}
	if (best) return best.q
	return built().some(b => inside(p, b) || edgeDist(p, b) < 1.2) ? null : p
}
// lamps, benches: along the beds' walls, on the paved side, clear of everything built and of other beds
export function furniture() {
	const lamps = [], benches = [], B = built()
	const free = (p, d) => inside(p, SQUARE) && !BEDS.some(b => inside(p, b) || edgeDist(p, b) < d) && !B.some(b => inside(p, b) || edgeDist(p, b) < 0.8)
	for (const bed of BEDS) {
		const turn = Math.sign(bed.reduce((s, a, i) => { const b = bed[(i + 1) % bed.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0))
		let s = 0, k = 0
		bed.forEach((a, i) => {
			const b = bed[(i + 1) % bed.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1] * turn, -t[0] * turn]
			for (let u = 4.5 - (s % 4.5); u < L - 1.2; u += 4.5, k++) {
				if (u < 1.2) continue
				const lamp = k % 4 === 0, off = lamp ? 0.75 : 0.95, p = [a[0] + t[0] * u + n[0] * off, a[1] + t[1] * u + n[1] * off]
				if (!free(p, off - 0.15)) continue
				if (lamp) { if (!lamps.some(l => Math.hypot(l.p[0] - p[0], l.p[1] - p[1]) < 11)) lamps.push({ p, n }) } else if (k % 2 === 0 && !benches.some(q => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 3)) benches.push({ p, n })
			}
			s += L
		})
	}
	// the row of red ones along the east side
	const red = []
	for (let y = 8; y < 50; y += 8.5) { const p = [78 + (y - 8) * 0.31, y]; if (free(p, 0.6)) red.push({ p, n: [0.95, -0.3] }) }
	return { lamps, benches, red }
}

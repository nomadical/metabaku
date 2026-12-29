// What stands out from the walls of the city's plain blocks close by: surrounds, sills, hoods, string courses, pilasters,
// cornices, and on the Soviet blocks canopies, coolers and drainpipes. The walls themselves are flat, their windows painted by
// surfaceDetail.mjs (FACADE_DAY) on a grid of storeys and bays; this lays real stone on that same grid. The idea of a
// painted wall far off and real mouldings near by, one set of rules a style, is Volta's (github.com/jcllobet/volta).
// No three.js here. Drawn by dress.mjs.
import { stoneGrid, STALIN, NEW_STONE } from './stoneStyle.mjs?v=4'

export const PLAIN = 1, HIST = 8 // the ordinary block; the oil-boom centre's houses that have no front of their own (oldHouses.mjs)
export const styleOf = (cls, h) => cls === STALIN || cls === NEW_STONE ? cls : cls === 8 && h >= 6 ? HIST : cls >= 10 && cls < 13 ? Math.floor(cls) : cls >= 0 && cls < 5 && h >= 8 ? PLAIN : 0
const parapet = h => h >= 40 ? 1.2 : 0.8

// the storeys and the bay's openings, as the wall's shader has them. x is from the bay's middle, y from the storey's floor
export function gridOf(style, h) {
	if (style === STALIN || style === NEW_STONE) return stoneGrid(style, h)
	if (style >= 10) { const n = Math.max(1, Math.floor(h / 3.2 + 0.5)); return { n, fh: h / n, ww: 3.6 } }
	if (style === HIST) { const fh = Math.min(5.4, Math.max(3.8, h / Math.max(1, Math.floor(h / 4.6 + 0.5)))); return { n: Math.max(1, Math.floor(h / fh + 0.01)), fh, ww: 3.4 } }
	return { n: Math.floor(h / 3.6), fh: 3.6, ww: 4.2 }
}
export function openingOf(style, G, fl) {
	const g = fl === 0, last = fl === G.n - 1
	if (style === STALIN || style === NEW_STONE) {
		const neo = style === NEW_STONE, hw = g ? (neo ? 1.3 : 0.8) : neo ? 0.78 : 0.6, y0 = g ? (neo ? 0.12 : 0.6) : neo ? 0.5 : 0.8, y1 = G.fh - (g ? 0.5 : neo ? 0.6 : 0.75) - (last ? 0.65 : 0)
		return { x: 0, hw, y0, y1, arch: neo && (g || last) }
	}
	if (style === HIST) return { x: 0, hw: g ? 1.05 : 0.62, y0: g ? 0.15 : 0.95, y1: G.fh - (g ? 0.75 : 1), arch: true }
	if (style >= 10) return { x: 0, hw: 0.75, y0: 0.85, y1: G.fh - 0.8, arch: false }
	return { x: 0.105, hw: 1.155, y0: 1.08, y1: 2.952, arch: false }
}

// the outline's walls, each with its way out (nx, nz) and the shader's own measure along it: u = x * tx + z * tz
export function wallsOf(P) {
	const o = P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1
	return P.map((p, i) => {
		const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, nx = dz / L * o, nz = -dx / L * o, tx = -nz, tz = nx, a = p[0] * tx + p[1] * tz, b = q[0] * tx + q[1] * tz
		return { i, L, nx, nz, tx, tz, u0: Math.min(a, b), u1: Math.max(a, b), out: p[0] * nx + p[1] * nz }
	})
}

const roll = (a, b, c) => { const v = Math.sin(a * 41.3 + b * 17.9 + c * 7.7) * 9731.17; return v - Math.floor(v) }

// house: { P, h, cls, seed, edges: sovietType's side of each wall }. -> pieces { part, wall, u, y, w, h, d, tone }: `part` one
// of dress.mjs' shapes, u and y its middle along the wall and its foot, w, h, d how wide, tall and far out;
// tone: 'pale' stone, 'wall', 'white', 'dark'
export function dress(house) {
	const { P, h, seed = 0, edges } = house, style = styleOf(house.cls, h), out = [], below = [] // below: the ground floor's windows
	if (!style) return out
	const G = gridOf(style, h), hist = style === HIST, stone = hist || style === STALIN || style === NEW_STONE, stalin = style === STALIN, soviet = style >= 10 && !stone, top = h - parapet(h) - (hist ? 0.6 : 0.3), W = wallsOf(P)
	for (const w of W) {
		if (w.L < 1.2) continue
		const kind = edges ? edges[w.i] - Math.floor(edges[w.i] + 0.01) : 0, blind = soviet && kind > 0.4, entrance = soviet && kind > 0.15 && !blind
		const add = (part, u, y, wd, ht, d, tone = 'pale') => out.push({ part, wall: w, u, y, w: wd, h: ht, d, tone }), mid = (w.u0 + w.u1) / 2, along = (part, y, ht, d, tone) => add(part, mid, y, w.L + 2 * (d > 0.05 ? d * 0.98 : 0), ht, d, tone)
		// along the whole wall
		if (stone) {
			along('cornice', top, stalin ? 0.62 : hist ? 0.55 : 0.42, stalin ? 0.55 : hist ? 0.45 : 0.34)
			if (hist) for (let f = 1; f < G.n; f++) along('course', f * G.fh, 0.28, 0.13)
			else if (G.n > 1) along('course', G.fh, 0.3, stalin ? 0.16 : 0.1)
			if (!hist && G.n > 3) along('course', G.fh * (G.n - 1), 0.3, stalin ? 0.13 : 0.08)
			along('box', 0, 0.55, 0.05, 'wall')
			if (stalin || hist) for (let u = Math.ceil(w.u0 / 0.6) * 0.6 + 0.3; u < w.u1 - 0.1; u += 0.6) add('bracket', u, top - 0.3, 0.2, 0.3, 0.32)
			// pilasters every third bay
			const s = G.ww * 3
			if (!hist && G.n > 2) for (let m = Math.ceil((w.u0 + 0.6) / s); m * s < w.u1 - 0.6; m++) { const y = G.fh + 0.3, H = G.fh * (G.n > 3 ? G.n - 1 : G.n) - y; if (G.n > 3 || top > y + 1) { const tall = Math.min(H, top - 0.35 - y); add('box', m * s, y, 0.64, tall, stalin ? 0.1 : 0.06); add('box', m * s, y, 0.78, 0.22, stalin ? 0.15 : 0.1); add('box', m * s, y + tall - 0.24, 0.78, 0.24, stalin ? 0.16 : 0.1) } }
		} else {
			along('course', h - 0.16, 0.18, soviet ? 0.08 : 0.12, soviet ? 'white' : 'pale')
			if (!soviet) for (let f = 1; f < G.n; f++) along('box', f * G.fh - 0.25, 0.25, 0.045, 'wall')
			if (soviet && w.L > 9 && !blind) for (const u of [w.u0 + 0.25, w.u1 - 0.25]) add('pipe', u, 0.35, 0.11, h - 0.6, 0.11, 'dark')
		}
		if (blind) continue
		// bay by bay
		for (let b = Math.floor(w.u0 / G.ww); b * G.ww < w.u1; b++) for (let f = 0; f < G.n; f++) {
			const O = openingOf(style, G, f), u = (b + 0.5) * G.ww + O.x, y = f * G.fh, g = f === 0
			const stair = entrance && ((b % 6) + 6) % 6 === 2
			if (stair) { if (g && u - 1.3 > w.u0 && u + 1.3 < w.u1) { add('box', u, 2.3, 2.5, 0.18, 1.25, 'white'); for (const s of [-1, 1]) add('post', u + s * 1.12, 0, 0.07, 2.3, 1.12, 'dark') } continue }
			if (u - O.hw - 0.36 < w.u0 || u + O.hw + 0.36 > w.u1 || y + O.y1 + 0.2 > (stone ? top - 0.3 : h - 0.5)) continue // cut short by the corner or the cornice
			if (g && !stone && (soviet ? style > 10 : h >= 12)) continue // shops, each with its own front
			const { hw } = O, y0 = y + O.y0, y1 = y + O.y1, spring = O.arch ? y1 - hw : y1, sr = stalin ? 0.2 : hist ? 0.18 : stone ? 0.14 : 0.1, z = stalin || hist ? 0.08 : stone ? 0.06 : 0.045
			if (soviet) {
				add('sill', u, y0 - 0.09, hw * 2 + 0.2, 0.09, 0.15, 'white')
				if (!g && roll(b, f, seed) > 0.8) add('cooler', u + hw + 0.5, y + 1, 0.62, 0.55, 0.32, 'white')
				continue
			}
			if (g) below.push([w, u - hw - sr, u + hw + sr])
			for (const s of [-1, 1]) add('box', u + s * (hw + sr / 2), y0, sr, spring - y0, z)
			if (O.arch) { add('arch', u, spring, hw, hw, z); add('key', u, y1 - 0.04, 0.26, 0.36, z + 0.07) } else { add('box', u, y1, (hw + sr) * 2, sr, z); if (stalin && g) add('key', u, y1 - 0.02, 0.3, 0.38, z + 0.08) }
			if (!g || !stone) add('sill', u, y0 - 0.17, (hw + (stone ? 0.28 : 0.16)) * 2, 0.17, stone ? 0.2 : 0.14)
			if (hist && f === 1 && seed > 0.45 && y1 + 1 < top - 0.3) { add('gable', u, y1 + sr + 0.15, (hw + 0.45) * 2, 0.55, 0.2); for (const s of [-1, 1]) add('bracket', u + s * (hw + 0.28), y1 + sr - 0.12, 0.15, 0.27, 0.16) }
			if (stalin && !g && f < G.n - 1) { add('course', u, y1 + 0.26, (hw + 0.32) * 2, 0.17, 0.24); if (f === 1) for (const s of [-1, 1]) add('bracket', u + s * (hw + 0.14), y1 - 0.02, 0.15, 0.28, 0.17) }
		}
	}
	// corner stones, long and short by turns
	if (stalin) for (const w of W) if (w.L > 4) for (let k = 0; 0.55 + k * 0.45 < G.fh - 0.3; k++) for (const [u, s] of [[w.u0, 1], [w.u1, -1]]) { const L = k % 2 ? 0.42 : 0.7, a = Math.min(u, u + s * L), b = a + L; if (!below.some(q => q[0] === w && a < q[2] && b > q[1])) out.push({ part: 'box', wall: w, u: u + s * L / 2, y: 0.57 + k * 0.45, w: L, h: 0.41, d: 0.06, tone: 'pale' }) }
	return out
}

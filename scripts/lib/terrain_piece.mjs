// What the finer pieces of ground share (build_old_city_terrain.mjs, build_bluff_terrain.mjs, build_yanar_dag_terrain.mjs): the city's 30 m ground,
// the SRTM it was made from (raw/terrain, fetched by build_terrain.mjs), the same without the houses, and the file format.
import fs from 'node:fs'
import { decodePng } from './png.mjs'

const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540, SEA = -27.2, Z = 13
export const STEP = 5
const SEEN = 22, CAP = 9
export const read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
export const proj = ([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KY]
export const T = read('data/terrain.json')
const png = decodePng(fs.readFileSync('data/terrain.png'))
export const base = (x, z) => {
	const fx = (x - T.x0) / T.step, fz = (z - T.z0) / T.step, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j
	const v = (i, j) => { const k = (j * T.w + i) * png.bpp; return (png.data[k] * 256 + png.data[k + 1]) * T.unit }
	return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b
}
const tiles = new Map()
export const srtm = (x, z) => {
	const n = 2 ** Z * 256, lat = (LAT0 - z / KY) * Math.PI / 180
	const fx = (LON0 + x / KX + 180) / 360 * n - 0.5, fy = (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n - 0.5, px = Math.floor(fx), py = Math.floor(fy), a = fx - px, b = fy - py
	const e = (X, Y) => {
		const k = `${Z}_${X >> 8}_${Y >> 8}`
		if (!tiles.has(k)) tiles.set(k, decodePng(fs.readFileSync(`raw/terrain/${k}.png`)))
		const t = tiles.get(k), i = ((Y & 255) * 256 + (X & 255)) * t.bpp
		return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768 - SEA
	}
	return (e(px, py) * (1 - a) + e(px + 1, py) * a) * (1 - b) + (e(px, py + 1) * (1 - a) + e(px + 1, py + 1) * a) * b
}
export const inRing = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
export const edge = (x, z, ring) => { let d = Infinity; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[j], dx = ring[i][0] - a, dz = ring[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t)) } return d }

// the piece's grid: the points' box and `room` round it, on every second line of the 30 m grid (phones draw those only)
export function gridRound(points, room, step = STEP) {
	const C = 2 * T.step
	const lo = (k, o) => Math.floor((Math.min(...points.map(p => p[k])) - room - o) / C) * C + o, hi = (k, o) => Math.ceil((Math.max(...points.map(p => p[k])) + room - o) / C) * C + o
	const x0 = lo(0, T.x0), z0 = lo(1, T.z0)
	return { x0, z0, w: (hi(0, T.x0) - x0) / step + 1, h: (hi(1, T.z0) - z0) / step + 1 }
}

// a working grid `pad` samples wider than the piece on every side: SRTM lowered by the houses round each sample, and a blur
export function bareGround({ x0, z0, w, h }, pad = 14) {
	const W = w + 2 * pad, H = h + 2 * pad, X = i => x0 + (i - pad) * STEP, Z = j => z0 + (j - pad) * STEP
	const blur = (a, s) => {
		const r = Math.ceil(s * 2.5 / STEP), k = Array.from({ length: 2 * r + 1 }, (_, d) => Math.exp(-(((d - r) * STEP) ** 2) / (2 * s * s))), sum = k.reduce((p, q) => p + q)
		const pass = (a, dx, dy) => { const o = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let v = 0; for (let d = -r; d <= r; d++) v += k[d + r] * a[Math.min(H - 1, Math.max(0, j + d * dy)) * W + Math.min(W - 1, Math.max(0, i + d * dx))]; o[j * W + i] = v / sum } return o }
		return pass(pass(a, 1, 0), 0, 1)
	}
	// roof heights over the ground, on the same grid (one test per node: houses are wider than 5 m)
	const roof = new Float32Array(W * H)
	for (const b of read('data/buildings.json').buildings) {
		const P = b.r.map(proj), xs = P.map(p => p[0]), zs = P.map(p => p[1])
		for (let j = Math.max(0, Math.ceil((Math.min(...zs) - Z(0)) / STEP)); j < H && Z(j) <= Math.max(...zs); j++) for (let i = Math.max(0, Math.ceil((Math.min(...xs) - X(0)) / STEP)); i < W && X(i) <= Math.max(...xs); i++)
			if (inRing(X(i), Z(j), P) && !(b.i || []).some(q => inRing(X(i), Z(j), q.map(proj)))) roof[j * W + i] = Math.max(roof[j * W + i], Math.min(b.h, CAP))
	}
	const seen = blur(roof, SEEN)
	return { W, H, pad, X, Z, blur, bare: Float32Array.from(seen, (v, k) => srtm(X(k % W), Z(Math.floor(k / W))) - v) }
}

// row by row, each height as what it differs by from the one before it
export function writePiece(file, { x0, z0, w, h }, V, step = STEP) {
	const cm = Array.from(V, v => Math.round(v * 100))
	fs.writeFileSync(file, JSON.stringify({ x0, z0, step, w, h, unit: 0.01, source: T.source, d: cm.map((v, i) => v - (i ? cm[i - 1] : 0)) }))
}

// A finer piece of ground for the Old City -> data/terrain_oldcity.json: a 5 m grid laid into the city's 30 m one
// (data/terrain.png), whose 150 m opening and 60 m blur round the palace hill off.
// The source is the same SRTM. It sees roofs, not streets: in a quarter built this densely the houses lift
// it by metres, so each sample is lowered by the houses round it (share of the area covered x height, over SRTM's own
// ~45 m footprint; data/buildings.json; no more than CAP a house, the tall blocks on the avenue hardly show in SRTM)
// before a light blur. It carries no detail SRTM lacks: slopes are right to a few
// metres, single steps and terraces are not in it. Outside the walls it blends into the 30 m ground over 75 m, and its
// edge is exactly that ground.
// The palace's three courts are levelled (src/shirvanshahsCore.mjs), the ground round them drawn to them over NEAR metres,
// and the market square by the Maiden Tower (src/oldMonumentsCore.mjs), over its own shorter `near`.
// Run after scripts/build_terrain.mjs (its tiles are in raw/terrain) and scripts/build_old_city.mjs.
import fs from 'node:fs'
import { decodePng } from './lib/png.mjs'
import { COURTS } from '../src/shirvanshahsCore.mjs'
import { LEVELS } from '../src/oldMonumentsCore.mjs'

const LON0 = 49.85, LAT0 = 40.375, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110540, SEA = -27.2, Z = 13
const STEP = 5, BLEND = 75, SEEN = 22, SIGMA = 18, CAP = 9, NEAR = 30
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const proj = ([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KY]
const T = read('data/terrain.json'), png = decodePng(fs.readFileSync('data/terrain.png'))
const base = (x, z) => {
	const fx = (x - T.x0) / T.step, fz = (z - T.z0) / T.step, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j
	const v = (i, j) => { const k = (j * T.w + i) * png.bpp; return (png.data[k] * 256 + png.data[k + 1]) * T.unit }
	return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b
}
const tiles = new Map()
const srtm = (x, z) => {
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
const inRing = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }

// the piece: the walls' box and room to blend, on every second line of the 30 m grid (phones draw those only)
const ring = read('scripts/old_city_houses.json').ring.map(proj), C = 2 * T.step
const lo = (k, o) => Math.floor((Math.min(...ring.map(p => p[k])) - BLEND - 5 - o) / C) * C + o, hi = (k, o) => Math.ceil((Math.max(...ring.map(p => p[k])) + BLEND + 5 - o) / C) * C + o
const x0 = lo(0, T.x0), z0 = lo(1, T.z0), w = (hi(0, T.x0) - x0) / STEP + 1, h = (hi(1, T.z0) - z0) / STEP + 1

// roof heights over the ground, on the same grid (one test per node: houses are wider than 5 m)
const pad = 14, W = w + 2 * pad, H = h + 2 * pad, roof = new Float32Array(W * H), X = i => x0 + (i - pad) * STEP, ZZ = j => z0 + (j - pad) * STEP
for (const b of read('data/buildings.json').buildings) {
	const P = b.r.map(proj), xs = P.map(p => p[0]), zs = P.map(p => p[1])
	for (let j = Math.max(0, Math.ceil((Math.min(...zs) - ZZ(0)) / STEP)); j < H && ZZ(j) <= Math.max(...zs); j++) for (let i = Math.max(0, Math.ceil((Math.min(...xs) - X(0)) / STEP)); i < W && X(i) <= Math.max(...xs); i++)
		if (inRing(X(i), ZZ(j), P) && !(b.i || []).some(q => inRing(X(i), ZZ(j), q.map(proj)))) roof[j * W + i] = Math.max(roof[j * W + i], Math.min(b.h, CAP))
}
const blur = (a, s) => {
	const r = Math.ceil(s * 2.5 / STEP), k = Array.from({ length: 2 * r + 1 }, (_, d) => Math.exp(-(((d - r) * STEP) ** 2) / (2 * s * s))), sum = k.reduce((p, q) => p + q)
	const pass = (a, dx, dy) => { const o = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let v = 0; for (let d = -r; d <= r; d++) v += k[d + r] * a[Math.min(H - 1, Math.max(0, j + d * dy)) * W + Math.min(W - 1, Math.max(0, i + d * dx))]; o[j * W + i] = v / sum } return o }
	return pass(pass(a, 1, 0), 0, 1)
}
const seen = blur(roof, SEEN)
const bare = blur(Float32Array.from(seen, (v, k) => srtm(X(k % W), ZZ(Math.floor(k / W))) - v), SIGMA)

const edge = (x, z, ring) => { let d = Infinity; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[j], dx = ring[i][0] - a, dz = ring[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t)) } return d }
const court = (x, z) => COURTS.find(c => inRing(x, z, c.P))
function courts(x, z, v) {
	let near = Infinity, sum = 0, by = 0
	for (const { y, P } of COURTS) {
		const d = edge(x, z, P), k = 1 / (d + 1) ** 2
		near = Math.min(near, d); sum += y * k; by += k
	}
	const t = Math.min(1, near / NEAR)
	return v + (sum / by - v) * (1 - t * t * (3 - 2 * t))
}
const V = new Float64Array(w * h)
let most = 0, sum = 0, n = 0
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
	const x = x0 + i * STEP, z = z0 + j * STEP, b = base(x, z), inside = inRing(x, z, ring), t = inside ? 0 : Math.min(1, edge(x, z, ring) / BLEND), k = 1 - t * t * (3 - 2 * t)
	const v = !i || !j || i === w - 1 || j === h - 1 ? b : (court(x, z)?.y ?? courts(x, z, b + (Math.max(0.3, bare[(j + pad) * W + i + pad]) - b) * k))
	if (inside) { most = Math.max(most, Math.abs(v - b)); sum += v - b; n++ }
	V[j * w + i] = v
}
// round the courts the slopes are eased, so the lanes there lie on even ground
const soft = [], idx = (i, j) => j * w + i
for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const x = x0 + i * STEP, z = z0 + j * STEP; if (!court(x, z)) { const d = Math.min(...COURTS.map(c => edge(x, z, c.P))); if (d < NEAR + 10) soft.push([idx(i, j), 0.95 * (1 - d / (NEAR + 10))]) } }
for (let n = 0; n < 200; n++) for (const [k, t] of soft) { const m = (V[k - 1] + V[k + 1] + V[k - w] + V[k + w]) / 4; V[k] += (m - V[k]) * t }
// the small level places: flat to a grid step past their edge, then back to the slope
for (const { y, near, P } of LEVELS) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
	const x = x0 + i * STEP, z = z0 + j * STEP, d = inRing(x, z, P) ? 0 : Math.max(0, edge(x, z, P) - STEP), t = Math.min(1, d / near)
	V[idx(i, j)] += (y - V[idx(i, j)]) * (1 - t * t * (3 - 2 * t))
}
const cm = Array.from(V, v => Math.round(v * 100))
// row by row, each height as what it differs by from the one before it
fs.writeFileSync('data/terrain_oldcity.json', JSON.stringify({ x0, z0, step: STEP, w, h, unit: 0.01, source: T.source, d: cm.map((v, i) => v - (i ? cm[i - 1] : 0)) }))
console.log(`terrain_oldcity: ${w} x ${h} at ${STEP} m; inside the walls ${(sum / n).toFixed(1)} m from the 30 m ground on average, ${most.toFixed(1)} m at most`)

// A finer piece of ground for the bluff under Martyrs' Lane -> data/terrain_bluff.json (a 5 m grid laid into the city's
// 30 m one, as the Old City's is). The 30 m ground is opened over 150 m and blurred over 60 m, which wears the plateau's
// edge down by up to 12 m and spreads the drop over twice its width.
// The heights are SRTM's, less the houses standing on them; the edge is traced (scripts/bluff_edge.json). The two sides
// are blurred apart, never across the line. SRTM itself mixes both sides within some EXCLUDE metres of it, so those
// samples are left out: the plateau runs on level to its edge, and from there the slope falls straight to the first
// height below that can be trusted. Toward the line's ends and the piece's own edge it all eases back to the 30 m ground.
// SRTM is from 2000: where the Flame Towers stand it saw what stood there before, up to 18 m over the ground and on no map
// to take it off by. Round there (GONE) it stays the 30 m ground, whose opening had taken the block away.
// The retaining walls are not in it: nothing here measures them.
// Run after scripts/build_terrain.mjs.
import { STEP, read, proj, base, inRing, edge, gridRound, bareGround, writePiece } from './lib/terrain_piece.mjs'

const SIGMA = 14, EXCLUDE = 20, BLEND = 75, ENDS = 60, NEAR = 15, GONE = { x: -2030, z: 1750, r: 100, fade: 50 }
const doc = read('scripts/bluff_edge.json'), line = doc.edge.map(proj), plateau = [...line, ...doc.behind.map(proj)]
const levels = read('scripts/highland_park.json').level.map(r => r.map(proj))
const grid = gridRound(line, BLEND + 35), { x0, z0, w, h } = grid
const { W, H, pad, X, Z, blur, bare } = bareGround(grid, 20)

// the nearest point of the line: how far off, and how far along from the nearer end
const along = [0]
for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
const total = along.at(-1)
function toLine(x, z) {
	let d = Infinity, s = 0
	for (let i = 1; i < line.length; i++) {
		const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (L * L))), e = Math.hypot(x - a - dx * t, z - b - dz * t)
		if (e < d) { d = e; s = along[i - 1] + L * t }
	}
	return { d, s, end: Math.min(s, total - s) }
}
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const high = new Uint8Array(W * H), near = [], plain = blur(bare, SIGMA)
for (let k = 0; k < W * H; k++) { const x = X(k % W), z = Z(Math.floor(k / W)); high[k] = inRing(x, z, plateau) ? 1 : 0; near.push(toLine(x, z)) }
// one side's own ground: a blur over its samples only (those by the line left out), wide enough to reach over the gap
const side = up => {
	const m = Float32Array.from(high, (v, k) => v === up && near[k].d > EXCLUDE ? 1 : 0), a = blur(m.map((v, k) => v * bare[k]), SIGMA), n = blur(m, SIGMA)
	return (x, z) => { const i = Math.round((x - X(0)) / STEP), j = Math.round((z - Z(0)) / STEP), k = j * W + i; return n[k] > 1e-4 ? a[k] / n[k] : plain[k] }
}
const top = side(1), foot = side(0)
// the plateau's height along the line, evened out over some 25 m so the edge does not wave
const N = Math.ceil(total / 5), raw = [], lip = []
for (let q = 0, i = 1; q <= N; q++) { const s = q / N * total; while (i < line.length - 1 && along[i] < s) i++; const t = (s - along[i - 1]) / (along[i] - along[i - 1]); raw.push(top(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t)) }
for (let q = 0; q <= N; q++) { let a = 0, n = 0; for (let d = -5; d <= 5; d++) if (raw[q + d] !== undefined) { const k = Math.exp(-d * d / 12); a += raw[q + d] * k; n += k } lip.push(a / n) }
const lipAt = s => { const f = s / total * N, i = Math.min(N - 1, Math.floor(f)); return lip[i] + (lip[i + 1] - lip[i]) * (f - i) }

const V = new Float64Array(w * h)
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
	const x = x0 + i * STEP, z = z0 + j * STEP, k = (j + pad) * W + i + pad, { d, s, end } = near[k], b = base(x, z)
	const lo = foot(x, z), hi = top(x, z)
	const sharp = high[k] ? hi + (lipAt(s) - hi) * (1 - smooth(d / (2 * EXCLUDE))) : d > 2 * EXCLUDE ? lo : lipAt(s) + (lo - lipAt(s)) * d / (2 * EXCLUDE)
	const rim = Math.min(i, j, w - 1 - i, h - 1 - j) * STEP
	const gone = smooth((Math.hypot(x - GONE.x, z - GONE.z) - GONE.r) / GONE.fade)
	V[j * w + i] = b + (plain[k] + (sharp - plain[k]) * smooth(end / ENDS) - b) * smooth(rim / BLEND) * gone
}
// the overlook terraces are level to their rims; back over NEAR metres on the plateau, the slope below is left as it is
for (const P of levels) {
	let sum = 0, n = 0
	const nodes = []
	for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const x = x0 + i * STEP, z = z0 + j * STEP, inside = inRing(x, z, P); if (inside) { sum += V[j * w + i]; n++ } const d = inside ? 0 : edge(x, z, P); if (d < NEAR && (inside || high[(j + pad) * W + i + pad])) nodes.push([j * w + i, d]) }
	for (const [k, d] of nodes) V[k] += (sum / n - V[k]) * (1 - smooth(d / NEAR))
	console.log(`terrace: ${n} samples at ${(sum / n).toFixed(1)} m`)
}
// the edge runs aslant to the grid and would come out as a saw: one pass over the neighbours evens it, the terraces stay level
{
	const o = V.slice(), K = [1, 2, 1]
	for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
		if (levels.some(P => inRing(x0 + i * STEP, z0 + j * STEP, P))) continue
		let v = 0
		for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) v += o[(j + b) * w + i + a] * K[a + 1] * K[b + 1] / 16
		V[j * w + i] = v
	}
}
writePiece('data/terrain_bluff.json', grid, V)
console.log(`terrain_bluff: ${w} x ${h} at ${STEP} m; the edge is ${total.toFixed(0)} m long, ${Math.min(...lip).toFixed(0)}-${Math.max(...lip).toFixed(0)} m up`)

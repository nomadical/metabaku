// A finer piece of ground for Yanar Dağ -> data/terrain_yanardag.json (a 2 m grid laid into the city's 30 m one, as the
// Old City's and the bluff's are). SRTM, a sample every 30 m, knows nothing of the place: there it is an even slope.
// The heights are set along traced lines (src/yanarDagCore.mjs: the plaza, the foot of the scarp, the gully; below: the
// brow, the terrace, the hill) and the ground between them is relaxed like a stretched skin; the scarp itself is drawn
// from its own profile. It meets the 30 m ground at the piece's edge and west of the road.
// Run after scripts/build_terrain.mjs.
import { base, inRing, edge, gridRound, writePiece } from './lib/terrain_piece.mjs'
import { PLAZA, PLAZA_Y, ROAD_Y, SEATS, WINGS, TERRACE, toFoot } from '../src/yanarDagCore.mjs'

const STEP = 2, grid = gridRound([[3421, -14129], [3599, -13951]], 0, STEP), { x0, z0, w, h } = grid, W = (w - 1) * STEP + 1, H = (h - 1) * STEP + 1 // worked at 1 m
const LINES = [ // x, z, height
	[[3488, -14051, 95], [3498, -14058, 94.8], [3506, -14067, 94.4], [3516, -14080, 93.6], [3530, -14092, 92.3], [3545, -14104, 90.6]], // the gully's north bank
	[[3486, -14043, 92.6], [3492, -14045, 91.8], [3499, -14047, 91.3]], [[3492, -14037, 91.9], [3499, -14036, 91.6]], // its head under the bridge
	[[3513, -14052, 96.4], [3521, -14062, 95.9], [3532, -14071, 95], [3546, -14080, 92.8]], // its south bank
	[[3512, -14040, 96.8], [3512, -14030, 97], [3512, -14020, 97.1], [3511, -14008, 96.9], [3506, -13997, 96.4], [3500, -13984, 96]], // the terrace over the fire
	[[3525.6, -14020, 99.3], [3525.6, -14003, 99]], // under the letters
	[[3535, -14040, 101], [3546, -14041, 101], [3550, -14031, 101], [3546, -14021.4, 101], [3537, -14025, 101], [3535, -14040, 101]], // the hilltop
	[[3545, -14006, 99.4], [3546, -13988, 97]], [[3547, -14066, 96], [3560, -14046, 95.4], [3572, -14030, 93.6]]] // the shoulder; the track round the east side
const V = new Float64Array(W * H), fixed = new Uint8Array(W * H), X = i => x0 + i, Z = j => z0 + j
const set = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) { V[j * W + i] = v; fixed[j * W + i] = 1 } }
const scarp = (x, z) => { // the foot's own profile: up the rock in 2.6 m, on over the brow; null away from it
	const f = toFoot(x, z); if (f.end || f.d < -1.5 || f.d > 4.5) return null
	const t = Math.max(0, Math.min(1, (f.d - 0.8) / 2.6)); return f.y + f.rock * (t * t * (3 - 2 * t)) + Math.max(0, f.d - 3.4) * 0.25
}
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
	const x = X(i), z = Z(j), b = base(x, z); V[j * W + i] = b
	if (!i || !j || i === W - 1 || j === H - 1 || x < 3456 - Math.max(0, z + 14020) * 0.1 + Math.max(0, -14045 - z) * 0.35) { set(i, j, b); continue }
	if (inRing(x, z, PLAZA)) set(i, j, PLAZA_Y)
	else if (WINGS.some(P => inRing(x, z, P) || edge(x, z, P) < 2)) set(i, j, ROAD_Y)
	else if (Math.hypot(x - TERRACE[0], z - TERRACE[1]) < TERRACE[2] + 1) set(i, j, base(TERRACE[0], TERRACE[1]))
	const s = scarp(x, z); if (s != null && !inRing(x, z, PLAZA)) set(i, j, s)
}
for (const L of LINES) for (let k = 1; k < L.length; k++) { const [a, b] = [L[k - 1], L[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let q = 0; q <= n; q++) { const p = a.map((v, c) => v + (b[c] - v) * q / n); set(Math.round(p[0] - x0), Math.round(p[1] - z0), p[2]) } }
// the ground under the seats runs with them
for (const [[a, b], [c, d]] of SEATS) for (let s = 0; s <= 1; s += 0.04) for (let t = 0; t <= 1; t += 0.06) { const p = [0, 1].map(k => (a[k] + (b[k] - a[k]) * s) * (1 - t) + (c[k] + (d[k] - c[k]) * s) * t); set(Math.round(p[0] - x0), Math.round(p[1] - z0), ROAD_Y - 0.2 + (PLAZA_Y - ROAD_Y) * t) }
// relax what is not set, then round off the creases at the lines, away from the scarp and what is level
for (let n = 0, m = 1; n < 6000 && m > 5e-5; n++) { m = 0; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (fixed[k]) continue; const v = (V[k - 1] + V[k + 1] + V[k - W] + V[k + W]) / 4, e = (v - V[k]) * 1.9; V[k] += e; m = Math.max(m, Math.abs(e)) } }
const keep = new Float32Array(W * H)
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X(i), z = Z(j), f = toFoot(x, z), d = Math.min(f.d > -1.5 && f.d < 4.5 ? 0 : Math.min(Math.abs(f.d + 1.5), Math.abs(f.d - 4.5)), inRing(x, z, PLAZA) ? 0 : edge(x, z, PLAZA), ...WINGS.map(P => inRing(x, z, P) ? 0 : edge(x, z, P)), i, j, W - 1 - i, H - 1 - j); keep[j * W + i] = Math.min(1, d / 5) }
for (let n = 0; n < 24; n++) { const o = V.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; V[k] += ((o[k - 1] + o[k + 1] + o[k - W] + o[k + W]) / 4 - o[k]) * 0.8 * keep[k] } }
const out = new Float64Array(w * h)
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out[j * w + i] = i && j && i < w - 1 && j < h - 1 ? V[j * STEP * W + i * STEP] : base(x0 + i * STEP, z0 + j * STEP)
writePiece('data/terrain_yanardag.json', grid, out, STEP)
console.log(`terrain_yanardag: ${w} x ${h} at ${STEP} m, ${Math.min(...out).toFixed(1)}-${Math.max(...out).toFixed(1)} m`)

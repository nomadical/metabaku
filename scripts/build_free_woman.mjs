#!/usr/bin/env node
// Models the bronze figure of the Free Woman monument (Azad qadın, 1960) -> data/models/free_woman.glb
//   node scripts/build_free_woman.mjs
// Our own model, shaped by hand after photos, which were looked at (2027-01-02) and not copied or traced: she stands with
// her chin up, her right fist draws the veil off her hair, her left hand holds its other end, which falls over the pedestal.
// No photo shows her back: how the veil hangs there is a guess.
// Body, face and hands are distance fields (lib/sculpt.mjs); the veil is thin sheets of cloth.
// Units while modelling: a woman's own size, y up from the bronze base, +z the way she faces, +x her left. SCALE makes them metres.
import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { clamp, step, melt, carve, ball, egg, limb, chain, block, mesh, thin, glb } from './lib/sculpt.mjs'

const SCALE = 2.12, BASE = 0.115 // the base under her feet
const { sin, cos, abs, min, max, hypot, atan2, sqrt, PI } = Math

// a smooth curve through [y, value...] rows
const through = rows => y => {
	let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++
	const a = rows[max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[min(rows.length - 1, i + 2)], h = c[0] - b[0], t = clamp((y - b[0]) / h)
	return b.slice(1).map((v, k) => { const q = k + 1, m0 = i ? (c[q] - a[q]) / (c[0] - a[0]) * h : c[q] - b[q], m1 = i < rows.length - 2 ? (d[q] - b[q]) / (d[0] - b[0]) * h : c[q] - b[q]; return v + t * (m0 + t * (3 * (c[q] - v) - 2 * m0 - m1 + t * (2 * (v - c[q]) + m0 + m1))) })
}
// pleats round a body: narrow valleys between round folds, n of them, wandering with height
const valley = s => 1 - 2.3 * (sqrt(s * s + 0.035) - 0.187)
const pleats = (a, y, n, wander = 0) => valley(sin(a * n / 2 + wander * sin(3 * y + 2 * a) + 0.6 * sin(5 * a)))

// ---------- the head, in its own frame: chin up, leaning a little to her right ----------
const HEAD = [-0.03, 1.64, -0.01], BACK = 0.38, LEAN = 0.07, TURN = -0.1
const cB = cos(BACK), sB = sin(BACK), cL = cos(LEAN), sL = sin(LEAN), cT = cos(TURN), sT = sin(TURN)
const inHead = (X, Y, Z) => { let x = X - HEAD[0], y = Y - HEAD[1], z = Z - HEAD[2]; [x, z] = [x * cT - z * sT, x * sT + z * cT]; [x, y] = [x * cL + y * sL, -x * sL + y * cL]; return [x, y * cB - z * sB, y * sB + z * cB] }
function face(x, y, z) {
	const u = abs(x)
	let d = melt(egg(x, y, z, [0, 0.025, -0.015], [0.069, 0.09, 0.09]), egg(x, y, z, [0, -0.026, 0.03], [0.0545, 0.078, 0.0565]), 0.03)
	d = melt(d, egg(x, y, z, [0, -0.077, 0.046], [0.029, 0.027, 0.034]), 0.034); d = melt(d, ball(x, y, z, [0, -0.0945, 0.0695], 0.0115), 0.024)
	d = melt(d, egg(u, y, z, [0.035, -0.022, 0.0605], [0.018, 0.019, 0.019]), 0.028); d = melt(d, egg(x, y, z, [0, 0.034, 0.064], [0.044, 0.024, 0.0175]), 0.03)
	d = carve(d, egg(u, y, z, [0.0285, 0.0035, 0.0945], [0.0205, 0.0135, 0.0165]), 0.016)
	d = melt(d, ball(u, y, z, [0.028, -0.001, 0.0648], 0.0158), 0.002)
	d = melt(d, chain(u, y, z, [[0.0125, -0.002, 0.0805], [0.02, 0.0066, 0.0827], [0.031, 0.0078, 0.0817], [0.0455, -0.001, 0.0725]], [0.0012, 0.0019, 0.0019, 0.0012], 0.003), 0.004)
	d = melt(d, chain(u, y, z, [[0.0135, -0.0045, 0.0795], [0.028, -0.0108, 0.0782], [0.043, -0.004, 0.0725]], [0.001, 0.0014, 0.001], 0.003), 0.006)
	d = melt(d, chain(u, y, z, [[0.0115, 0.0235, 0.0805], [0.028, 0.0305, 0.0795], [0.0485, 0.0215, 0.066]], [0.0016, 0.002, 0.001], 0.004), 0.009)
	d = melt(d, limb(x, y, z, [0, 0.016, 0.0815], [0, -0.031, 0.0995], 0.0046, 0.0055), 0.013); d = melt(d, ball(x, y, z, [0, -0.0335, 0.0985], 0.0068), 0.008); d = melt(d, ball(u, y, z, [0.0078, -0.0365, 0.0905], 0.0046), 0.007)
	d = melt(d, egg(x, y, z, [0, -0.064, 0.076], [0.022, 0.016, 0.0155]), 0.014)
	d = melt(d, chain(u, y, z, [[0, -0.0598, 0.0918], [0.0055, -0.0582, 0.0915], [0.0185, -0.0632, 0.0825]], [0.0026, 0.0033, 0.0012], 0.004), 0.004)
	d = melt(d, chain(u, y, z, [[0, -0.0693, 0.0905], [0.0075, -0.0688, 0.0893], [0.0165, -0.0645, 0.0825]], [0.0042, 0.0038, 0.0012], 0.004), 0.004)
	return carve(d, limb(x, y, z, [-0.0175, -0.0637, 0.0895], [0.0175, -0.0637, 0.0895], 0.0004, 0.0004), 0.004)
}
function hair(x, y, z) { // parted in the middle, drawn back over the ears
	const a = atan2(x, z + 0.09), w = 0.0015 * sin(46 * a + 30 * y) * step(0.01, 0.03, abs(x)) - 0.0045 * clamp(1 - abs(x) / 0.008) * step(0.02, 0.07, y)
	const d = egg(x, y, z, [0, 0.026, -0.012], [0.082, 0.099, 0.1]) - w + 0.014 * step(0.01, -0.05, z)
	return carve(d, egg(x, y, z, [0, -0.06, 0.095], [0.0555, 0.123 - 0.25 * abs(x), 0.075]), 0.006)
}
const head = (X, Y, Z) => { const [x, y, z] = inHead(X, Y, Z); return melt(face(x, y, z), hair(x, y, z), 0.004) }
const lock = (x, y, z) => { const d = chain(x, y, z, [[0.045, 1.6, -0.01], [0.075, 1.52, 0.01], [0.092, 1.45, 0.045], [0.094, 1.37, 0.085]], [0.022, 0.025, 0.021, 0.008], 0.03); return d - 0.0022 * sin(260 * x + 110 * z + 34 * y) }
const neck = (x, y, z) => melt(limb(x, y, z, [-0.045, 1.4, -0.04], [-0.035, 1.56, -0.025], 0.054, 0.046), melt(limb(x, y, z, [-0.045, 1.425, 0.012], [-0.002, 1.56, -0.012], 0.012, 0.013), limb(x, y, z, [-0.05, 1.425, 0.012], [-0.064, 1.56, -0.012], 0.012, 0.013), 0.02), 0.02)

// ---------- the body: bodice, gathered peplum, long skirt ----------
// [height, middle x, middle z, half width, half depth]
const TRUNK = through([[0.98, -0.05, 0.012, 0.16, 0.125], [1.1, -0.06, 0.01, 0.122, 0.092], [1.2, -0.056, 0.012, 0.138, 0.1], [1.3, -0.05, 0.004, 0.155, 0.103], [1.385, -0.046, -0.015, 0.158, 0.082], [1.44, -0.044, -0.028, 0.1, 0.06], [1.48, -0.043, -0.03, 0.05, 0.045]])
const PEPLUM = through([[0.84, -0.045, 0.022, 0.232, 0.196], [0.92, -0.05, 0.02, 0.212, 0.176], [1.02, -0.056, 0.014, 0.17, 0.132], [1.09, -0.06, 0.01, 0.127, 0.097], [1.13, -0.06, 0.01, 0.12, 0.09]])
const SKIRT = through([[-0.02, 0.055, 0.01, 0.262, 0.214], [0.12, 0.05, 0.008, 0.248, 0.2], [0.4, 0.022, 0.006, 0.222, 0.184], [0.7, -0.022, 0.01, 0.204, 0.168], [0.9, -0.046, 0.014, 0.186, 0.15], [1.05, -0.058, 0.01, 0.13, 0.1]])
const column = (S, x, y, z, folds) => { const [cx, cz, a, b] = S(y), u = (x - cx) / a, v = (z - cz) / b, r = hypot(u, v), t = atan2(u, v); return (r - 1) * min(a, b) * 0.96 - folds(t) }
function body(x, y, z) {
	let d = 9
	if (y < 1.12) { // the skirt: deep folds that fall from the hips, a knee pressing through on her left
		const e = step(1.0, 0.25, y), f = t => (0.005 + 0.019 * e) * pleats(t, y, 15, 0.35) + 0.006 * e * sin(4 * t + 2.2 * y)
		const knee = egg(x, y, z, [0.085, 0.62, 0.118], [0.075, 0.2, 0.06])
		d = column(SKIRT, x, y, z, f); d = melt(d, knee, 0.05); d = max(d, -(y - 0.012 - 0.012 * sin(9 * atan2(x - 0.05, z)))) * 0.8
	}
	if (y > 0.78 && y < 1.2) { const t0 = atan2(x + 0.05, z - 0.015), hem = 0.868 + 0.01 * sin(7 * t0), p = column(PEPLUM, x, y, z, t => (0.0005 + 0.0125 * step(1.095, 0.9, y)) * pleats(t, y, 21, 0.15)); d = min(d, max(p, hem - y) * 0.85) }
	if (y > 0.95) {
		let t = column(TRUNK, x, y, z, () => 0); t = max(t, 1.0 - y)
		for (const s of [-1, 1]) t = melt(t, egg(x, y, z, [-0.05 + s * 0.069, 1.285, 0.079], [0.06, 0.058, 0.056]), 0.035)
		for (const [s, h, q] of [[-1, 0.035, 1], [1, 0.035, 1], [-1, 0.0, 0.8], [1, 0.0, 0.8]]) t -= 0.0026 * q * Math.exp(-((limb(x, y, z, [-0.05 + s * 0.008, 1.262 + h * 0.3, 0.13], [-0.05 + s * 0.06, 1.262 + h, 0.128], 0, 0) / 0.0075) ** 2)) // little pulls of cloth between the breasts
		t += 0.0035 * Math.exp(-(((x + 0.052) / 0.005) ** 2)) * step(1.12, 1.16, y) * step(1.43, 1.38, y) * step(0, 0.05, z) // the seam in front
		t = melt(t, limb(x, y, z, [-0.16, 1.405, -0.03], [0.09, 1.415, -0.03], 0.048, 0.048), 0.05)
		d = min(d, t); d = melt(d, max(column(TRUNK, x, y, z, () => 0.0125), abs(y - 1.108) - 0.0135), 0.004) // the belt
	}
	return d
}
const shoe = (x, y, z, a, b) => max(melt(limb(x, y, z, a, b, 0.033, 0.021), limb(x, y - 0.004, z, b, [b[0] + 0.004, b[1] - 0.004, b[2] + 0.02], 0.019, 0.009), 0.02), -y)
const shoes = (x, y, z) => min(shoe(x, y, z, [0.0, 0.03, 0.12], [-0.02, 0.022, 0.232]), shoe(x, y, z, [0.13, 0.03, 0.1], [0.165, 0.022, 0.222]))

// ---------- arms: wide sleeves that hang from them ----------
const R = { s: [-0.2, 1.395, -0.03], e: [-0.315, 1.185, -0.015], w: [-0.447, 1.283, 0.135] }, L = { s: [0.11, 1.4, -0.03], e: [0.262, 1.165, -0.045], w: [0.338, 0.985, 0.06] }
// cloth hanging from the line a-b down to heights ya, yb
function hang(x, y, z, a, b, ya, yb, w, n, seed) {
	const ux = b[0] - a[0], uz = b[2] - a[2], l = hypot(ux, uz), s = ((x - a[0]) * ux + (z - a[2]) * uz) / l, c = clamp(s / l), off = ((z - a[2]) * ux - (x - a[0]) * uz) / l, top = a[1] + (b[1] - a[1]) * c, low = ya + (yb - ya) * c + 0.014 * sin(9 * c + seed) - 0.05 * sin(PI * c), t = clamp((top - y) / (top - low))
	const wave = 0.013 * t * sin(n * c * PI + seed + 1.5 * t); return max(hypot(max(0, s - l, -s), max(0, y - top, low - y), abs(off - wave) - w * (1 - 0.45 * t)), -1) * 0.8 - 0.006
}
function arms(x, y, z) {
	let r = chain(x, y, z, [R.s, R.e, R.w], [0.056, 0.05, 0.027], 0.03), l = chain(x, y, z, [L.s, L.e, L.w], [0.058, 0.053, 0.028], 0.03)
	r -= 0.006 * sin(95 * y + 40 * x) * step(0.12, 0.03, hypot(x - R.e[0], y - R.e[1])); l -= 0.006 * sin(80 * y - 55 * x) * step(0.16, 0.04, hypot(x - L.e[0], y - L.e[1]))
	r = melt(r, hang(x, y, z, [-0.285, 1.18, -0.02], [-0.428, 1.268, 0.115], 0.985, 0.945, 0.042, 5, 0.4), 0.035); l = melt(l, hang(x, y, z, [0.235, 1.2, -0.05], [0.33, 1.0, 0.05], 0.93, 0.845, 0.046, 4, 2), 0.035)
	return min(r, l)
}
const hand = (x, y, z, P, F, r) => { let d = 9; for (const [a, b, s] of P) d = melt(d, limb(x, y, z, a, b, s, s * 0.92), 0.014); for (const f of F) d = melt(d, chain(x, y, z, f, [r * 1.12, r * 1.06, r * 0.98, r * 0.84], 0.004), 0.005); return d }
// her right fist closed on the veil's edge: fingers curl round towards her
const fist = [0, 1, 2, 3].map(i => { const o = [-0.011 * i, -0.0195 * i, -0.004 * i]; return [[-0.452, 1.322, 0.165], [-0.478, 1.326, 0.196], [-0.504, 1.318, 0.182], [-0.497, 1.308, 0.158]].map(p => p.map((v, k) => v + o[k])) })
const right = (x, y, z) => hand(x, y, z, [[[-0.447, 1.284, 0.135], [-0.464, 1.3, 0.168], 0.022], [[-0.452, 1.275, 0.14], [-0.478, 1.278, 0.17], 0.021]], [...fist, [[-0.447, 1.3, 0.142], [-0.452, 1.326, 0.15], [-0.474, 1.338, 0.168], [-0.492, 1.332, 0.18]]], 0.0112)
// her left hand lets the cloth run through: fingers long and pointing down
const open = [[0.35, 0.944, 0.098, 0.372, 0.9, 0.112], [0.366, 0.942, 0.084, 0.39, 0.895, 0.094], [0.376, 0.942, 0.068, 0.4, 0.9, 0.074], [0.38, 0.945, 0.052, 0.4, 0.912, 0.054]].map(([a, b, c, d, e, f]) => [[a, b, c], [(a + d) / 2 + 0.006, (b + e) / 2, (c + f) / 2 + 0.004], [d, e, f], [d + 0.001, e - 0.022, f - 0.004]])
const left = (x, y, z) => hand(x, y, z, [[[0.338, 0.985, 0.06], [0.356, 0.95, 0.088], 0.0215], [[0.344, 0.985, 0.05], [0.37, 0.95, 0.062], 0.0205]], [...open, [[0.335, 0.97, 0.078], [0.328, 0.945, 0.1], [0.334, 0.918, 0.112], [0.342, 0.9, 0.114]]], 0.0112)

const heads = (x, y, z) => min(head(x, y, z), melt(neck(x, y, z), lock(x, y, z), 0.006)), MASK = [[-0.03, 1.63, 0.075], [0.06, 0.1, 0.058]] // the face cut out of the head, to be finer
// [name, field, box, cell, triangles, the uncut field where it is another]
const PARTS = [
	['face', (x, y, z) => max(heads(x, y, z), block(x, y, z, ...MASK)), [-0.1, 0.04, 1.52, 1.74, 0.0, 0.14], 0.0013, 9000, heads],
	['head', (x, y, z) => max(heads(x, y, z), -block(x, y, z, ...MASK)), [-0.15, 0.15, 1.34, 1.79, -0.16, 0.14], 0.0027, 8000, heads],
	['right hand', right, [-0.55, -0.41, 1.2, 1.37, 0.09, 0.23], 0.003, 1700],
	['left hand', left, [0.29, 0.43, 0.85, 1.02, 0.01, 0.15], 0.003, 1700],
	['arms', arms, [-0.5, 0.4, 0.82, 1.48, -0.14, 0.2], 0.0062, 4200],
	['bodice', (x, y, z) => max(body(x, y, z), 0.84 - y), [-0.32, 0.24, 0.8, 1.5, -0.2, 0.25], 0.0042, 7500],
	['skirt', (x, y, z) => min(max(body(x, y, z), y - 0.9), shoes(x, y, z)), [-0.3, 0.37, -0.01, 0.92, -0.25, 0.28], 0.0052, 9000],
]

// ---------- the veil: sheets between rows of points, folded ----------
const spline = (P, t) => { const n = P.length - 1, u = clamp(t) * n, i = min(n - 1, Math.floor(u)), f = u - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; return b.map((v, k) => v + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k])))) }
const sheet = (rows, fold, thick = 0.0065) => { const at = (u, v) => spline(rows.map(r => spline(r, u)), v), e = 1e-3
	const normal = (u, v) => { const a = at(min(1, u + e), v), b = at(max(0, u - e), v), c = at(u, min(1, v + e)), d = at(u, max(0, v - e)), p = a.map((q, i) => q - b[i]), s = c.map((q, i) => q - d[i]), n = [p[1] * s[2] - p[2] * s[1], p[2] * s[0] - p[0] * s[2], p[0] * s[1] - p[1] * s[0]], l = hypot(...n) || 1; return n.map(q => q / l) }
	return (u, v, side) => { const p = at(u, v), n = normal(u, v), h = fold(u, v) + side * thick; return p.map((q, i) => q + n[i] * h) } }
const CAPE = [
	[[-0.118, 1.63, 0.03], [-0.096, 1.718, 0.024], [-0.03, 1.768, 0.014], [0.035, 1.718, 0.024], [0.058, 1.63, 0.03]],
	[[-0.185, 1.545, 0.055], [-0.13, 1.672, -0.065], [-0.03, 1.738, -0.112], [0.05, 1.672, -0.075], [0.09, 1.55, 0.02]],
	[[-0.325, 1.415, 0.115], [-0.18, 1.52, -0.09], [-0.03, 1.585, -0.172], [0.1, 1.53, -0.11], [0.15, 1.478, 0.04]],
	[[-0.494, 1.305, 0.172], [-0.27, 1.345, -0.06], [-0.035, 1.39, -0.18], [0.18, 1.4, -0.125], [0.222, 1.365, 0.072]],
	[[-0.478, 1.11, 0.13], [-0.3, 1.12, -0.09], [-0.045, 1.15, -0.19], [0.235, 1.18, -0.14], [0.32, 1.185, 0.05]],
	[[-0.44, 0.82, 0.06], [-0.31, 0.83, -0.12], [-0.04, 0.85, -0.235], [0.26, 0.88, -0.15], [0.385, 0.9, 0.06]],
	[[-0.345, 0.42, -0.03], [-0.235, 0.44, -0.17], [0.0, 0.45, -0.275], [0.27, 0.45, -0.18], [0.395, 0.45, 0.075]],
	[[-0.205, 0.004, -0.1], [-0.115, 0.004, -0.22], [0.07, 0.004, -0.29], [0.28, 0.004, -0.21], [0.362, 0.004, 0.07]]]
const crease = (t, n, s) => valley(sin(t * n * PI + s))
const cape = sheet(CAPE, (u, v) => { const f = step(0.1, 0.7, v); return (0.0005 + 0.0025 * step(0.02, 0.1, v) + 0.017 * f) * crease(u + 0.03 * sin(5 * v), 11, 0.4) + 0.008 * f * sin(17 * u + 6 * v) + 0.006 * step(0.1, 0.25, v) * step(0.5, 0.35, v) * step(0.45, 0.1, u) * sin(40 * v + 6 * u) })
// what runs through her left hand: narrow there, spreading to the base in hanging loops
const FALL = [
	[[0.335, 0.925, 0.122], [0.358, 0.93, 0.128], [0.39, 0.925, 0.112], [0.405, 0.92, 0.08]],
	[[0.3, 0.82, 0.14], [0.345, 0.83, 0.17], [0.4, 0.82, 0.14], [0.415, 0.82, 0.07]],
	[[0.235, 0.6, 0.15], [0.32, 0.6, 0.195], [0.4, 0.6, 0.15], [0.42, 0.6, 0.05]],
	[[0.2, 0.3, 0.165], [0.3, 0.3, 0.212], [0.385, 0.3, 0.16], [0.405, 0.3, 0.03]],
	[[0.19, 0.006, 0.175], [0.29, 0.006, 0.222], [0.362, 0.006, 0.17], [0.375, 0.006, 0.02]]]
const fall = sheet(FALL, (u, v) => (0.004 + 0.017 * step(0, 0.5, v)) * crease(u, 5, 0.3 + 0.5 * v) + 0.011 * step(0.05, 0.3, v) * step(1, 0.5, v) * sin(21 * v + 5 * abs(u - 0.45) * 2) )
// its end: over the base and down the pedestal's side
const SPILL = [
	[[0.27, 0.03, 0.1], [0.28, 0.035, 0.0], [0.27, 0.035, -0.12], [0.26, 0.03, -0.2]],
	[[0.365, 0.018, 0.135], [0.372, 0.022, 0.02], [0.37, 0.022, -0.12], [0.362, 0.018, -0.235]],
	[[0.392, -0.06, 0.13], [0.402, -0.06, 0.02], [0.402, -0.06, -0.12], [0.39, -0.06, -0.24]],
	[[0.394, -0.22, 0.075], [0.408, -0.24, -0.01], [0.408, -0.26, -0.13], [0.392, -0.24, -0.235]],
	[[0.394, -0.38, 0.0], [0.406, -0.48, -0.05], [0.406, -0.54, -0.14], [0.392, -0.46, -0.225]],
	[[0.392, -0.45, -0.03], [0.398, -0.62, -0.075], [0.398, -0.74, -0.145], [0.39, -0.58, -0.21]]]
const spill = sheet(SPILL, (u, v) => 0.006 + (0.004 + 0.013 * step(0.15, 0.5, v)) * crease(u + 0.05 * sin(6 * v), 5, 0.2))
const SHEETS = [['veil', cape, 104, 96, 8800], ['fall', fall, 46, 60, 3000], ['spill', spill, 46, 46, 2400]]

// a sheet with two sides and edges, closed, so that it can be thinned like the rest
function cloth(f, nu, nv) {
	const V = [], F = [], id = (i, j, s) => (s * (nv + 1) + j) * (nu + 1) + i
	for (const s of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) V.push(...f(i / nu, j / nv, s ? -1 : 1))
	const quad = (a, b, c, d) => F.push(a, b, c, a, c, d)
	for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { quad(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0)); quad(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1)) }
	for (let j = 0; j < nv; j++) { quad(id(0, j, 1), id(0, j, 0), id(0, j + 1, 0), id(0, j + 1, 1)); quad(id(nu, j, 0), id(nu, j, 1), id(nu, j + 1, 1), id(nu, j + 1, 0)) }
	for (let i = 0; i < nu; i++) { quad(id(i, 0, 0), id(i, 0, 1), id(i + 1, 0, 1), id(i + 1, 0, 0)); quad(id(i, nv, 1), id(i, nv, 0), id(i + 1, nv, 0), id(i + 1, nv, 1)) }
	return { V: Float64Array.from(V), F: Int32Array.from(F) }
}

// each part in a thread of its own
if (!isMainThread) {
	const i = workerData, p = PARTS[i], s = SHEETS[i - PARTS.length], raw = p ? mesh(p[1], p[2], p[3]) : cloth(...s.slice(1, 4)); parentPort.postMessage({ raw: raw.F.length / 3, M: thin(raw, p ? p[4] : s[4]) }); process.exit(0)
}
const ALL = [...PARTS, ...SHEETS], MADE = await Promise.all(ALL.map((_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i }).on('message', ok).on('error', no))))

// ---------- everything together ----------
const P = [], N = [], I = []
for (const [k, [name]] of ALL.entries()) {
	const { raw, M } = MADE[k], at = P.length / 3, n = new Float64Array(M.V.length), f = PARTS[k]?.[5] ?? PARTS[k]?.[1], e = 0.0012
	for (let i = 0; i < M.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => M.I[i + q] * 3), u = [0, 1, 2].map(q => M.V[b + q] - M.V[a + q]), v = [0, 1, 2].map(q => M.V[c + q] - M.V[a + q]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, c]) for (let q = 0; q < 3; q++) n[o + q] += g[q] }
	for (let i = 0; i < M.V.length; i += 3) { const p = M.V.slice(i, i + 3), [x, y, z] = p; let g = [n[i], n[i + 1], n[i + 2]]; if (f) g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]; const l = hypot(...g) || 1; P.push(x, y, z); N.push(...g.map(v => v / l)) }
	for (const i of M.I) I.push(at + i); console.log(name, raw, '->', M.I.length / 3)
}
const figure = P.length / 3
{ // the base: a slab with a worn upper edge
	const S = [], X = [-0.335, 0.362], Z = [-0.3, 0.275], r = 0.03; for (const [cx, cz, a0] of [[X[1] - r, Z[1] - r, 0], [X[1] - r, Z[0] + r, PI / 2], [X[0] + r, Z[0] + r, PI], [X[0] + r, Z[1] - r, 1.5 * PI]]) for (let i = 0; i <= 3; i++) { const a = a0 + PI / 2 * i / 3; S.push([cx + r * sin(a), cz + r * cos(a), sin(a), cos(a)]) }
	const rows = [[0, -BASE, 0], [0, -0.014, 0], [-0.004, -0.004, 0.7], [-0.014, 0, 1]], at = P.length / 3, n = S.length
	for (const [o, y, up] of rows) for (const [x, z, a, b] of S) { P.push(x + a * o, y, z + b * o); const c = sqrt(1 - up * up); N.push(a * c, up, b * c) }
	for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = at + j * n + i, b = at + j * n + (i + 1) % n; I.push(a, a + n, b + n, a, b + n, b) }
	const mid = P.length / 3; P.push(0, 0, 0); N.push(0, 1, 0); for (let i = 0; i < n; i++) I.push(mid, at + 3 * n + (i + 1) % n, at + 3 * n + i)
}
// how open to the sky each point is: rays through a coarse grid of everything solid
const h = 0.014, G = new Set(), key = (x, y, z) => Math.floor(x / h) * 4194304 + Math.floor(y / h + 100) * 2048 + Math.floor(z / h + 500)
for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => P.slice(I[i + q] * 3, I[i + q] * 3 + 3)), m = Math.ceil(max(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])) / h) + 1; for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) G.add(key(...[0, 1, 2].map(q => a[q] + (b[q] - a[q]) * u / m + (c[q] - a[q]) * v / m))) }
const RAYS = Array.from({ length: 40 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 40, r = sqrt(1 - y * y), a = i * 2.39996; return [r * cos(a), y, r * sin(a)] })
const C = []; for (let i = 0; i < P.length / 3; i++) {
	const p = P.slice(i * 3, i * 3 + 3), n = N.slice(i * 3, i * 3 + 3); let free = 0, all = 0
	for (const d of RAYS) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < 0.08) continue; all += c; let t = 2.1 * h; while (t < 0.34) { if (G.has(key(p[0] + n[0] * h * 0.9 + d[0] * t, p[1] + n[1] * h * 0.9 + d[1] * t, p[2] + n[2] * h * 0.9 + d[2] * t))) break; t += h } free += c * clamp(t / 0.34) ** 0.7 }
	// dark bronze: darker in the hollows, a little paler where rain runs
	const o = free / all, rain = clamp(n[1]) ** 2 * o * 0.4; C.push([1, 0.98, 0.95].map((c, k) => Math.round(clamp((0.1 + 0.68 * o ** 1.25) * c * (i < figure ? 1 : 0.75) + rain * [0.22, 0.25, 0.25][k]) * 255)))
}
const out = glb({ P, N, C, I, name: 'free-woman', generator: 'MetaBaku scripts/build_free_woman.mjs', bronze: [0.19, 0.132, 0.096], scale: SCALE, origin: [0, -BASE, 0] }); writeFileSync(new URL('../data/models/free_woman.glb', import.meta.url), out); console.log(`${I.length / 3} triangles, ${P.length / 3} points, ${(out.length / 1024).toFixed(0)} KB`)

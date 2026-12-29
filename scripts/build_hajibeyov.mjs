#!/usr/bin/env node
// Models the bronze figure of the Hajibeyov monument before the Music Academy -> data/models/hajibeyov_monument.glb
//   node scripts/build_hajibeyov.mjs
// Our own model, shaped by hand from rounded volumes that melt into one another: the composer in an armchair, his
// left hand at his chin, his right on an open score across his lap, a coat over his shoulders. After photos, which
// were looked at (2026-12-29) and not copied or traced; a figure in his manner, not a scan or an exact likeness.
// Each part is a distance field, meshed (surface nets), thinned (quadric edge collapse), and shaded where it is hollow.
// Units while modelling: a man's own size, y up from the bronze plinth, +z the way he faces, +x his left. Scaled at the end.
import { writeFileSync } from 'node:fs'

const HEIGHT = 2.9 // of the bronze, plinth included
const { sin, cos, abs, min, max, hypot, exp, PI } = Math

// ---------- distances ----------
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4 }
const carve = (a, b, k) => -melt(-a, b, k)
const ball = (x, y, z, c, r) => hypot(x - c[0], y - c[1], z - c[2]) - r
const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), g = hypot(a / r[0], b / r[1], d / r[2]); return g < 1e-9 ? -min(...r) : k * (k - 1) / g }
let along = 0 // how far along the last limb the nearest point lies
const limb = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = along = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t) }
const chain = (x, y, z, P, R, k = 0.02) => { let d = 9; for (let i = 1; i < P.length; i++) d = i === 1 ? limb(x, y, z, P[0], P[1], R[0], R[1]) : melt(d, limb(x, y, z, P[i - 1], P[i], R[i - 1], R[i]), k); return d }
const block = (x, y, z, c, h, r = 0) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r }
// a crease or a ridge of cloth between two points, reaching w
const fold = (x, y, z, a, b, w, h) => { const d = limb(x, y, z, a, b, 0, 0), t = along; return d > w * 2.5 ? 0 : h * exp(-d * d / (w * w)) * sin(PI * clamp(0.12 + t * 0.76)) }

// ---------- the head, bowed a little over the hand ----------
const NECK = [0, 1.088, -0.02], BOW = 0.2, TURN = -0.1, BIG = 1.07
function head(X, Y, Z) {
	X /= BIG * 1.09; let y0 = (Y - NECK[1]) / BIG, z0 = (Z - NECK[2]) / BIG, y = y0 * cos(BOW) + z0 * sin(BOW), z = z0 * cos(BOW) - y0 * sin(BOW), x = X * cos(TURN) + z * sin(TURN); z = z * cos(TURN) - X * sin(TURN)
	const m = abs(x) // the face is even about its middle; y from the neck's top, chin at 0.01, crown at 0.25
	let d = egg(x, y, z, [0, 0.15, -0.012], [0.075, 0.084, 0.094])
	d = melt(d, egg(x, y, z, [0, 0.085, 0.034], [0.057, 0.082, 0.058]), 0.03)
	d = melt(d, ball(m, y, z, [0.012, 0.022, 0.074], 0.017), 0.028) // chin
	d = melt(d, limb(m, y, z, [0.054, 0.075, 0.0], [0.024, 0.024, 0.062], 0.014, 0.014), 0.03) // jaw
	d = melt(d, ball(m, y, z, [0.042, 0.098, 0.05], 0.021), 0.026) // cheekbones
	d = melt(d, limb(m, y, z, [0.012, 0.141, 0.082], [0.05, 0.142, 0.056], 0.0105, 0.009), 0.014) // brows
	d = carve(d, egg(m, y, z, [0.031, 0.1205, 0.092], [0.02, 0.0135, 0.0165]), 0.012) // sockets
	d = melt(d, ball(m, y, z, [0.0305, 0.1205, 0.0675], 0.0142), 0.002); d += 0.0017 * exp(-((m - 0.029) ** 2 + (y - 0.1205) ** 2) / 1.1e-5) * step(0.06, 0.075, z)
	d = melt(d, limb(m, y, z, [0.017, 0.1285, 0.0785], [0.045, 0.128, 0.069], 0.0042, 0.0036), 0.004); d = melt(d, limb(m, y, z, [0.019, 0.1105, 0.0775], [0.043, 0.112, 0.069], 0.003, 0.003), 0.004) // lids
	d = melt(d, limb(x, y, z, [0, 0.136, 0.084], [0, 0.092, 0.107], 0.0085, 0.0118), 0.012); d = melt(d, ball(m, y, z, [0.0125, 0.089, 0.094], 0.0078), 0.007) // nose
	d = melt(d, limb(m, y, z, [0, 0.0745, 0.0955], [0.019, 0.0705, 0.0875], 0.0068, 0.0045), 0.006) // moustache
	d = melt(d, limb(m, y, z, [0, 0.0615, 0.0925], [0.018, 0.0595, 0.084], 0.0042, 0.003), 0.005); d = melt(d, limb(m, y, z, [0, 0.0505, 0.0905], [0.015, 0.053, 0.084], 0.0055, 0.003), 0.007); d = melt(d, ball(x, y, z, [0, 0.043, 0.072], 0.015), 0.012); d += 0.0012 * exp(-((y - 0.0565) ** 2) / 9e-6) * step(0.026, 0.018, m) * step(0.06, 0.08, z)
	d += fold(m, y, z, [0.02, 0.09, 0.088], [0.034, 0.055, 0.074], 0.0045, 0.0028) + fold(m, y, z, [0.006, 0.142, 0.095], [0.007, 0.158, 0.093], 0.003, 0.002) // cheek and frown lines
	for (const h of [0.163, 0.174]) d += fold(x, y, z, [-0.035, h, 0.078], [0.035, h, 0.078], 0.0035, 0.0012)
	let e = egg(m, y, z, [0.0755, 0.107, -0.012], [0.0095, 0.031, 0.019]); e = carve(e, egg(m, y, z, [0.086, 0.111, -0.009], [0.008, 0.019, 0.0105]), 0.006); d = melt(d, e, 0.006) // ears
	// hair, combed back from a high forehead, in strands
	const w = x + 0.35 * (z - 0.05); let h = egg(x, y, z, [0.003, 0.151, -0.016], [0.0835, 0.0905, 0.104]); const line = 0.183 + 0.008 * cos(m * 70) - step(0.045, 0.076, m) * 0.045 - step(0.06, -0.02, z) * 0.075 - step(-0.02, -0.07, z) * 0.075
	h += 0.0105 * step(0.026, -0.004, y - line); h = max(h, (line - 0.012 - y) * 0.6); h += (0.0014 * sin(w * 250 + 4 * sin(z * 38)) + 0.0009 * sin(w * 470 - 30 * z) + 0.0016 * sin(z * 75 + x * 30)) * step(0.0, 0.018, y - line)
	return melt(d, h, 0.004) * BIG
}
const neck = (x, y, z) => limb(x, y, z, [0, 0.98, -0.055], [0, 1.13, -0.012], 0.056, 0.053)

// ---------- hands: a palm, four fingers and a thumb given as lines of joints ----------
const DROP = [0, -0.026, -0.05] // the chin's hand, up against it
const hand = (x, y, z, P, F, r = 0.0104) => { let d = 9; for (const [a, b, s] of P) d = melt(d, limb(x, y, z, a, b, s, s * 0.92), 0.014); for (const f of F) d = melt(d, chain(x, y, z, f, [r * 1.12, r * 1.04, r * 0.96, r * 0.84], 0.004), 0.0062); return d }
const CHIN = [[[0.074, 1.028, 0.108], [0.052, 1.074, 0.127], 0.0215], [[0.09, 1.034, 0.1], [0.075, 1.078, 0.116], 0.0205]]
const CHIN_F = [ // knuckles up against the chin, the fingers rolled in; the first one laid along the lip
	[[0.043, 1.085, 0.139], [0.02, 1.099, 0.158], [0.004, 1.106, 0.153], [-0.004, 1.107, 0.139]], [[0.049, 1.071, 0.146], [0.022, 1.081, 0.164], [0.006, 1.07, 0.158], [0.016, 1.058, 0.144]],
	[[0.057, 1.056, 0.145], [0.031, 1.06, 0.164], [0.014, 1.05, 0.156], [0.026, 1.041, 0.142]], [[0.066, 1.041, 0.141], [0.043, 1.041, 0.158], [0.027, 1.034, 0.151], [0.037, 1.028, 0.138]], [[0.086, 1.07, 0.112], [0.072, 1.1, 0.12], [0.06, 1.121, 0.113], [0.052, 1.137, 0.106]]]
const REST = [[[-0.268, 0.742, 0.2], [-0.262, 0.744, 0.262], 0.019], [[-0.236, 0.742, 0.2], [-0.232, 0.746, 0.262], 0.019]]
const REST_F = [
	[[-0.223, 0.75, 0.272], [-0.217, 0.753, 0.303], [-0.213, 0.738, 0.324], [-0.212, 0.721, 0.332]], [[-0.24, 0.752, 0.275], [-0.237, 0.757, 0.31], [-0.236, 0.741, 0.334], [-0.236, 0.721, 0.342]],
	[[-0.257, 0.75, 0.272], [-0.258, 0.755, 0.306], [-0.259, 0.739, 0.329], [-0.259, 0.72, 0.336]], [[-0.273, 0.746, 0.265], [-0.277, 0.747, 0.292], [-0.28, 0.733, 0.311], [-0.281, 0.718, 0.317]], [[-0.216, 0.735, 0.21], [-0.197, 0.733, 0.238], [-0.189, 0.725, 0.262], [-0.187, 0.717, 0.279]]]

// ---------- the clothed body ----------
const SCORE = x => 0.706 - 0.078 * exp(-(((x - 0.02) / 0.095) ** 2)) + 0.02 * step(0.12, 0.34, x) // the open score sags between his knees
function score(x, y, z) {
	const u = z - 0.25 - 0.05 * x, sag = SCORE(x) - 0.1 * max(0, u) - 0.012 * sin(x * 17) * step(0, 0.16, u), a = abs(x - 0.005) - 0.335, b = abs(u) - 0.15, c = (abs(y - sag) - 0.0075) * 0.72, q = hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - 0.003
	return q + 0.0045 * exp(-(((x - 0.02) / 0.008) ** 2)) // the gutter between the pages
}
function body(x, y, z) {
	// jacket: chest, back and belly, leaning forward a little
	let d = egg(x, y, z, [0, 0.9, -0.075], [0.178, 0.17, 0.118]); d = melt(d, egg(x, y, z, [0, 0.69, -0.07], [0.165, 0.2, 0.132]), 0.08); d = melt(d, limb(abs(x), y, z, [0.05, 1.03, -0.07], [0.178, 0.985, -0.07], 0.05, 0.058), 0.05)
	d = melt(d, egg(x, y, z, [0, 0.56, -0.05], [0.2, 0.12, 0.17]), 0.06)
	// lapels over a waistcoat; the opening is a hollow between them, with shirt and tie in it
	const open = max(abs(x - 0.004) - 0.062 * step(0.81, 1.05, y), 0.83 - y, -z); d = carve(d, max(open, 0.018 - z), 0.012)
	d = melt(d, egg(x, y, z, [0, 0.93, -0.055], [0.1, 0.17, 0.106]), 0.004)
	for (const s of [-1, 1]) { const g = limb(x, y, z, [s * 0.062, 1.045, 0.004], [s * 0.012, 0.815, 0.062], 0.012, 0.01); d = melt(d, g, 0.012); d = melt(d, limb(x, y, z, [s * 0.086, 1.0, 0.016], [s * 0.03, 0.86, 0.055], 0.01, 0.008), 0.02); d = melt(d, limb(x, y, z, [s * 0.026, 1.077, 0.036], [s * 0.05, 1.04, 0.03], 0.012, 0.007), 0.005) }
	d = melt(d, chain(x, y, z, [[0, 1.05, 0.03], [0, 1.02, 0.045], [0.002, 0.85, 0.05]], [0.013, 0.012, 0.018], 0.006), 0.004)
	d = melt(d, limb(x, y, z, [-0.05, 1.06, -0.03], [0.05, 1.06, -0.03], 0.04, 0.04), 0.02)
	// legs in wide trousers, his right foot forward, his left drawn back
	const R = [[-0.09, 0.545, -0.06], [-0.135, 0.572, 0.33], [-0.128, 0.31, 0.365], [-0.122, 0.105, 0.36]], L = [[0.09, 0.545, -0.06], [0.155, 0.578, 0.31], [0.145, 0.31, 0.27], [0.125, 0.11, 0.2]]
	for (const [P, s] of [[R, -1], [L, 1]]) {
		let g = limb(x, y, z, P[0], P[1], 0.098, 0.08); g += 0.0055 * sin(along * 24 + x * 60) * step(0.45, 0.95, along)
		let q = limb(x, y, z, P[1], P[2], 0.08, 0.069); q += 0.0055 * sin(y * 70 + s * x * 46) * step(0.42, 0.55, y); q = melt(q, limb(x, y, z, P[2], P[3], 0.069, 0.069), 0.02)
		q += 0.004 * sin(Math.atan2(x - P[2][0], z - P[2][2]) * 7 + y * 9) * step(0.55, 0.3, y) + 0.006 * sin(y * 105 + x * 34) * step(0.2, 0.12, y); q -= 0.007 * exp(-(((x - P[2][0] - s * 0.004) / 0.011) ** 2)) * step(P[2][2], P[2][2] + 0.03, z) * step(0.1, 0.25, y)
		q = max(q, 0.082 + 0.05 * (P[3][2] - z) - y); d = melt(d, melt(g, q, 0.035), 0.03)
		const f = P[3], sole = [f[0] + s * 0.012, 0.03, f[2] + 0.07]; let shoe = egg(x, y, z, [sole[0], 0.045, sole[2] + 0.055], [0.044, 0.037, 0.088]); shoe = melt(shoe, limb(x, y, z, [f[0], 0.075, f[2] + 0.02], [sole[0], 0.045, sole[2] + 0.03], 0.045, 0.034), 0.03); shoe = melt(shoe, egg(x, y, z, [f[0], 0.045, f[2] - 0.022], [0.037, 0.05, 0.042]), 0.02)
		shoe = max(shoe, 0.012 - y); shoe = min(shoe, block(x, y, z, [f[0] + s * 0.007, 0.01, f[2] + 0.05], [0.036, 0.01, 0.09], 0.009)); shoe += fold(x, y, z, [sole[0] - 0.035, 0.07, sole[2] + 0.03], [sole[0] + 0.035, 0.07, sole[2] + 0.03], 0.005, 0.003); d = min(d, shoe)
	}
	// arms: the right one down to the score, the left one propped on the chair's arm
	const sleeve = (P, r, n) => { let g = limb(x, y, z, P[0], P[1], r[0], r[1]); g += 0.0065 * sin(along * 25 + (x + z) * 34 * n) * step(0.4, 0.9, along); let q = limb(x, y, z, P[1], P[2], r[1], r[2]); q += 0.006 * sin(along * 27 - (x - z) * 30 * n) * step(0.75, 0.15, along); return melt(g, q, 0.03) }
	d = melt(d, sleeve([[-0.188, 0.975, -0.07], [-0.272, 0.752, -0.03], [-0.255, 0.742, 0.165]], [0.066, 0.06, 0.044], 1), 0.03); d = min(d, limb(x, y, z, [-0.254, 0.742, 0.16], [-0.253, 0.742, 0.187], 0.034, 0.033))
	d = melt(d, sleeve([[0.188, 0.975, -0.07], [0.262, 0.762, 0.085], [0.1, 0.97, 0.052]], [0.066, 0.064, 0.043], -1), 0.022); d = min(d, limb(x, y, z, [0.102, 0.967, 0.051], [0.088, 0.986, 0.053], 0.034, 0.032))
	// the coat, thrown over his shoulders: over the back of the chair, down his left side, across the left knee
	const cloth = (P, R) => chain(x * 1.7, y, z, P.map(p => [p[0] * 1.7, p[1], p[2]]), R, 0.05) / 1.35 // hangs flat against his side
	let c = chain(x, y, z, [[-0.15, 1.0, -0.115], [0, 1.04, -0.12], [0.15, 1.0, -0.11], [0.225, 0.95, -0.085]], [0.05, 0.05, 0.056, 0.05], 0.04)
	c = melt(c, cloth([[0.235, 0.94, -0.1], [0.285, 0.78, -0.11], [0.29, 0.62, -0.07], [0.25, 0.6, 0.12]], [0.085, 0.1, 0.095, 0.07]), 0.05); c = melt(c, cloth([[0.23, 0.59, 0.12], [0.2, 0.585, 0.31], [0.222, 0.45, 0.33], [0.226, 0.31, 0.3]], [0.07, 0.085, 0.09, 0.07]), 0.045)
	c = melt(c, egg(x, y, z, [0, 0.83, -0.18], [0.262, 0.235, 0.085]), 0.06); c = melt(c, cloth([[-0.21, 0.95, -0.12], [-0.27, 0.78, -0.13], [-0.268, 0.58, -0.12], [-0.262, 0.46, -0.06]], [0.08, 0.085, 0.085, 0.07]), 0.05)
	const back = step(0.0, -0.12, z), side = step(0.17, 0.24, abs(x)); c += step(1.03, 0.86, y) * (back * (1 - side) * 0.0085 * sin(x * 44 + 5 * sin(y * 7 + x * 6) + 2 * y) + side * 0.0085 * sin(z * 58 + 7 * y + 3 * sin(y * 11))) + 0.003 * sin(x * 70 - y * 23 + z * 41)
	d = melt(d, c, 0.014)
	// pulls of cloth from the shoulders and round the waist
	d += fold(x, y, z, [-0.15, 0.9, 0.0], [-0.05, 0.74, 0.055], 0.011, 0.007) + fold(x, y, z, [0.14, 0.88, 0.01], [0.045, 0.74, 0.055], 0.011, 0.007) + fold(x, y, z, [-0.14, 0.72, 0.03], [-0.03, 0.68, 0.066], 0.01, 0.006) + fold(x, y, z, [0.13, 0.7, 0.03], [0.04, 0.665, 0.064], 0.01, 0.006) + fold(x, y, z, [-0.17, 0.97, -0.01], [-0.12, 0.86, 0.02], 0.01, 0.006)
	return max(d, 0.004 - y)
}
// parts overlap where cloth or a collar hides it, so that each can have the fineness it needs: [field, box, cell]
const PARTS = [
	['head', (x, y, z) => melt(head(x, y, z), neck(x, y, z), 0.02), [-0.11, 0.11, 1.0, 1.4, -0.16, 0.16], 0.0036, 9500],
	['left hand', (x, y, z) => hand(x - DROP[0], y - DROP[1], z - DROP[2], CHIN, CHIN_F), [-0.03, 0.13, 0.95, 1.14, 0.01, 0.15], 0.0032, 2300],
	['right hand', (x, y, z) => hand(x, y, z, REST, REST_F), [-0.31, -0.16, 0.69, 0.79, 0.16, 0.37], 0.0032, 2000],
	['score', score, [-0.37, 0.37, 0.52, 0.79, 0.03, 0.46], 0.0045, 1600],
	['body', body, [-0.42, 0.42, -0.01, 1.14, -0.32, 0.56], 0.0085, 18000],
]
const whole = (x, y, z) => { let d = 9; for (const [, f, b] of PARTS) if (x > b[0] - 0.1 && x < b[1] + 0.1 && y > b[2] - 0.1 && y < b[3] + 0.1 && z > b[4] - 0.1 && z < b[5] + 0.1) d = min(d, f(x, y, z)); return min(d, y) }

// ---------- a field's surface as triangles ----------
function mesh(f, [x0, x1, y0, y1, z0, z1], s) {
	const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k)
	for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = i && j && k && i < nx - 1 && j < ny - 1 && k < nz - 1 ? f(x0 + i * s, y0 + j * s, z0 + k * s) : max(1e-4, f(x0 + i * s, y0 + j * s, z0 + k * s))
	const V = [], F = [], id = new Int32Array(nx * ny * nz).fill(-1)
	for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
		let n = 0, sx = 0, sy = 0, sz = 0
		for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = a.slice(); b[ax] = 1; const p = D[at(i + a[0], j + a[1], k + a[2])], q = D[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; n++ }
		if (n) { id[at(i, j, k)] = V.length / 3; V.push(x0 + (i + sx / n) * s, y0 + (j + sy / n) * s, z0 + (k + sz / n) * s) }
	}
	const quad = (a, b, c, d, turn) => turn ? F.push(a, c, b, a, d, c) : F.push(a, b, c, a, c, d)
	for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
		const p = D[at(i, j, k)] < 0
		if (p !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p)
		if (p !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p)
		if (p !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p)
	}
	return { V: Float64Array.from(V), F: Int32Array.from(F) }
}
// fewer triangles with the least harm: the edge whose removal strays least from the planes round it goes first (Garland & Heckbert)
function thin({ V, F }, want) {
	const n = V.length / 3, m = F.length / 3, Q = new Float64Array(n * 10), near = Array.from({ length: n }, () => new Set()), stamp = new Int32Array(n), dead = new Uint8Array(m)
	const normal = (a, b, c) => { const ux = V[b * 3] - V[a * 3], uy = V[b * 3 + 1] - V[a * 3 + 1], uz = V[b * 3 + 2] - V[a * 3 + 2], vx = V[c * 3] - V[a * 3], vy = V[c * 3 + 1] - V[a * 3 + 1], vz = V[c * 3 + 2] - V[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
	for (let t = 0; t < m; t++) { const T = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]], N = normal(...T), l = hypot(...N) || 1e-12, [a, b, c] = N.map(v => v / l), d = -(a * V[T[0] * 3] + b * V[T[0] * 3 + 1] + c * V[T[0] * 3 + 2]), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (const v of T) { near[v].add(t); for (let i = 0; i < 10; i++) Q[v * 10 + i] += q[i] * l } }
	const cost = (a, b, x, y, z) => { const q = i => Q[a * 10 + i] + Q[b * 10 + i]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9) }
	const H = [], up = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p } H[i] = e }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c } H[i] = e } return r }
	const offer = (a, b) => { let best = null; for (const t of [0, 0.5, 1]) { const p = [0, 1, 2].map(i => V[a * 3 + i] * (1 - t) + V[b * 3 + i] * t), c = cost(a, b, ...p); if (!best || c < best[0]) best = [c, p] } const l = hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]); up([best[0] + 1e-9 * l * l, a, b, stamp[a], stamp[b], best[1]]) }
	const seen = new Set(); for (let t = 0; t < m; t++) for (let i = 0; i < 3; i++) { const a = F[t * 3 + i], b = F[t * 3 + (i + 1) % 3], k = a < b ? a * n + b : b * n + a; if (!seen.has(k)) { seen.add(k); offer(a, b) } }
	let left = m
	while (left > want && H.length) {
		const [, a, b, sa, sb, p] = pop(); if (stamp[a] !== sa || stamp[b] !== sb) continue
		const ring = v => { const r = new Set(); for (const t of near[v]) for (let i = 0; i < 3; i++) r.add(F[t * 3 + i]); return r }, ra = ring(a), shared = [...ring(b)].filter(v => ra.has(v)).length; if (shared !== 4) continue // would pinch the surface
		let flips = false; for (const v of [a, b]) for (const t of near[v]) { const T = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]]; if (T.includes(a) && T.includes(b)) continue; const N = normal(...T), old = [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]; V.set(p, v * 3); const M = normal(...T); V.set(old, v * 3); if (N[0] * M[0] + N[1] * M[1] + N[2] * M[2] < 0.3 * hypot(...N) * hypot(...M)) { flips = true; break } }
		if (flips) continue
		V.set(p, a * 3); for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]
		for (const t of near[b]) { const T = [0, 1, 2].map(i => F[t * 3 + i]); if (T.includes(a)) { dead[t] = 1; left--; for (const v of T) if (v !== b) near[v].delete(t) } else { F[t * 3 + T.indexOf(b)] = a; near[a].add(t) } }
		near[b].clear(); stamp[b] = -1; stamp[a]++; for (const v of ring(a)) if (v !== a) offer(a, v)
	}
	const id = new Map(), W = [], I = []; for (let t = 0; t < m; t++) if (!dead[t]) for (let i = 0; i < 3; i++) { const v = F[t * 3 + i]; if (!id.has(v)) { id.set(v, W.length / 3); W.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]) } I.push(id.get(v)) }
	return { V: W, I }
}

// ---------- everything together: positions, normals, colours ----------
const P = [], N = [], C = [], I = []
// dark bronze: darker in the hollows, a little paler and greener where rain runs
function tone(x, y, z, n, f) {
	let o = 0; for (const [h, w] of [[0.012, 0.3], [0.03, 0.3], [0.07, 0.4]]) o += w * clamp(f(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h); o = 0.34 + 0.66 * o
	const rain = clamp(n[1]) ** 2 * o * 0.5, h = clamp((o - 0.34) / 0.66) ** 1.3; return [1, 0.98, 0.95].map((c, i) => Math.round(clamp((0.12 + 0.6 * h) * c + rain * [0.24, 0.28, 0.28][i]) * 255))
}
const vertex = (p, n, f = whole) => { P.push(...p); N.push(...n); C.push(tone(...p, n, f)); return P.length / 3 - 1 }
for (const [name, f, b, s, want] of PARTS) {
	const raw = mesh(f, b, s), M = thin(raw, want), k = P.length / 3, e = 0.0012
	for (let i = 0; i < M.V.length; i += 3) { const [x, y, z] = M.V.slice(i, i + 3), g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1; vertex([x, y, z], g.map(v => v / l)) }
	for (const i of M.I) I.push(k + i); console.log(name, raw.F.length / 3, '->', M.I.length / 3)
}
// crisp things: a bar with a rectangular section between two points, w across x and d along z at each end
function bar(a, b, w, d, w1 = w, d1 = d) {
	const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], up = abs(b[1] - a[1]) > abs(b[2] - a[2]), at = (c, [i, j], w, d) => up ? [c[0] + i * w / 2, c[1], c[2] + j * d / 2] : [c[0] + i * w / 2, c[1] + j * d / 2, c[2]]
	const A = q.map(s => at(a, s, w, d)), B = q.map(s => at(b, s, w1, d1)), mid = A.concat(B).reduce((t, p) => t.map((v, i) => v + p[i] / 8), [0, 0, 0])
	for (let [a, b, c, e] of [[A[0], A[1], B[1], B[0]], [A[1], A[2], B[2], B[1]], [A[2], A[3], B[3], B[2]], [A[3], A[0], B[0], B[3]], [A[0], A[1], A[2], A[3]], [B[0], B[1], B[2], B[3]]]) {
		const u = b.map((v, i) => v - a[i]), v = e.map((v, i) => v - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l)
		if ((a[0] - mid[0]) * n[0] + (a[1] - mid[1]) * n[1] + (a[2] - mid[2]) * n[2] < 0) { n = n.map(v => -v); [b, e] = [e, b] } const k = [a, b, c, e].map(p => vertex(p, n)); I.push(k[0], k[1], k[2], k[0], k[2], k[3])
	}
}
for (const s of [-1, 1]) { // the armchair: straight square legs, flat arms, a slatted back
	bar([s * 0.262, 0, 0.215], [s * 0.262, 0.655, 0.195], 0.052, 0.056); bar([s * 0.245, 0, -0.25], [s * 0.24, 0.86, -0.225], 0.05, 0.058)
	bar([s * 0.272, 0.672, -0.24], [s * 0.272, 0.676, 0.262], 0.088, 0.036); bar([s * 0.258, 0.4, -0.22], [s * 0.258, 0.4, 0.19], 0.034, 0.075); bar([s * 0.258, 0.17, -0.22], [s * 0.258, 0.17, 0.19], 0.026, 0.034)
}
bar([0, 0.4, 0.165], [0, 0.4, 0.2], 0.49, 0.075); bar([0, 0.44, -0.24], [0, 0.44, 0.2], 0.5, 0.034); for (const y of [0.52, 0.66]) bar([0, y - 0.035, -0.236], [0, y + 0.035, -0.234], 0.45, 0.03); bar([0, 0.4, -0.25], [0, 0.4, -0.22], 0.45, 0.075)
const figure = C.length
// the bronze plinth, round in front and straight behind, as the stone under it
{ const H = -0.09, r = 0.5, ring = []; for (let i = 0; i <= 40; i++) { const a = PI * (0.13 + 0.74 * i / 40); ring.push([cos(a) * r, sin(a) * r + 0.12]) } ring.push([-0.47, -0.4], [0.47, -0.4])
	const mid = vertex([0, 0, 0], [0, 1, 0]), top = ring.map(([x, z]) => vertex([x, 0, z], [0, 1, 0])); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; I.push(mid, top[(i + 1) % ring.length], top[i]); const l = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; const k = [[p[0], H, p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], H, q[1]]].map(c => vertex(c, n, () => 1)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]) }) }

for (let i = figure; i < C.length; i++) C[i] = C[i].map(v => Math.round(v * 0.62)) // the plinth stays dark
// his build: broader than the measures above
const WIDE = 1.14; for (let i = 0; i < P.length; i += 3) { P[i] *= WIDE; P[i + 2] *= WIDE; const n = [N[i] / WIDE, N[i + 1], N[i + 2] / WIDE], l = hypot(...n) || 1; for (let k = 0; k < 3; k++) N[i + k] = n[k] / l }

// ---------- glTF: positions in 16 bits, normals and colours in 8 ----------
const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v) })
const n = P.length / 3, half = max(...hi.map((v, i) => v - lo[i])) / 2, c = lo.map((v, i) => (v + hi[i]) / 2), pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4).fill(255), idx = new Uint16Array(I); if (n > 65535) throw new Error('too many points: ' + n)
for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round((P[i * 3 + k] - c[k]) / half * 32767); nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127); col[i * 4 + k] = C[i][k] }
const pad = b => Buffer.concat([b, Buffer.alloc(-b.length & 3)]), parts = [idx, pos, nor, col].map(a => pad(Buffer.from(a.buffer))), bin = Buffer.concat(parts), K = HEIGHT / (hi[1] - lo[1]); let o = 0
const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i ? 34962 : 34963 }; if (i) v.byteStride = i === 1 ? 8 : 4; o += b.length; return v })
const bound = f => [0, 1, 2].map(k => { let r = pos[k]; for (let i = 0; i < n; i++) r = f(r, pos[i * 4 + k]); return r })
const json = { asset: { version: '2.0', generator: 'MetaBaku scripts/build_hajibeyov.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'hajibeyov', mesh: 0, scale: [half * K, half * K, half * K], translation: [c[0] * K, (c[1] - lo[1]) * K, c[2] * K] }], meshes: [{ primitives: [{ attributes: { POSITION: 1, NORMAL: 2, COLOR_0: 3 }, indices: 0, material: 0 }] }], materials: [{ name: 'bronze', pbrMetallicRoughness: { baseColorFactor: [0.225, 0.17, 0.12, 1], metallicFactor: 0.4, roughnessFactor: 0.46 } }],
	accessors: [{ bufferView: 0, componentType: 5123, count: I.length, type: 'SCALAR' }, { bufferView: 1, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: bound(min), max: bound(max) }, { bufferView: 2, componentType: 5120, normalized: true, count: n, type: 'VEC3' }, { bufferView: 3, componentType: 5121, normalized: true, count: n, type: 'VEC4' }], bufferViews: views, buffers: [{ byteLength: bin.length }] }
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)])
const head12 = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8); head12.writeUInt32LE(0x46546c67, 0); head12.writeUInt32LE(2, 4); head12.writeUInt32LE(28 + text.length + bin.length, 8); h1.writeUInt32LE(text.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x4e4942, 4)
const out = Buffer.concat([head12, h1, text, h2, bin]); writeFileSync(new URL('../data/models/hajibeyov_monument.glb', import.meta.url), out); console.log(`${I.length / 3} triangles, ${n} points, ${(out.length / 1024).toFixed(0)} KB`)

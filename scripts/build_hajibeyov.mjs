#!/usr/bin/env node
// Models the bronze figure of the Hajibeyov monument before the Music Academy -> data/models/hajibeyov_monument.glb
//   node scripts/build_hajibeyov.mjs
// Our own model, shaped by hand from rounded volumes that melt into one another: the composer in an armchair, his
// left fist at his jaw, his right hand on an open score across his lap, an overcoat over his shoulders and left knee.
// After photos, which were looked at (2026-12-29) and not copied or traced. Only his face and ears come from a scan, of
// another sculptor's bust of him (CC0, see `scan`), fitted to this head.
// Each part is a distance field, meshed (surface nets), thinned (quadric edge collapse), and shaded where it is hollow.
// Units while modelling: a man's own size, y up from the bronze plinth, +z the way he faces, +x his left. Scaled at the end.
import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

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

// ---------- the face: a scan of the composer's bust in Vienna's Donaupark, by noe-3d.at, CC0 ----------
// https://sketchfab.com/3d-models/uzeyir-hajibeyov-ed85523b89164a6b88c1c3746a1934a8 (GLB, 1k), kept as raw/hajibeyov_bust.glb, not in git
const EYES = [[-1.15, 3.122, 0.75], [-0.349, 3.079, 1.798]], CHIN_Y = 1.655, EAR = [0.861, 3.039, 1.508], SCALE = 0.0835 // places on the scan, in tenths of a metre from its middle
// [x, y, z, half sizes, how much]: what is smoothed over: the glasses' bridge and arms, half of the moustache
const SMOOTH = [
	[0, 0.1325, 0.128, 0.0215, 0.0062, 0.016, 1], [-0.0148, 0.125, 0.122, 0.0055, 0.0085, 0.012, 1], [-0.0172, 0.115, 0.118, 0.0058, 0.0085, 0.012, 1], [-0.0202, 0.1045, 0.116, 0.0058, 0.0075, 0.012, 1],
	[0.0152, 0.127, 0.122, 0.0055, 0.0085, 0.012, 1], [0.0188, 0.116, 0.118, 0.0058, 0.0085, 0.012, 1], [0.0222, 0.1045, 0.116, 0.0058, 0.0075, 0.012, 1], [-0.077, 0.1205, 0.068, 0.0205, 0.0098, 0.032, 1],
	...[0, 1, 2, 3, 4, 5, 6].map(i => [0.067 + 0.0038 * i, 0.1225 + 0.0037 * i, 0.087 - 0.0118 * i, 0.014, 0.0066, 0.0115, 1]), [0.001, 0.069, 0.135, 0.0175, 0.0125, 0.02, 0.75]]
let FACE = null
function scan() {
	const b = readFileSync(new URL('../raw/hajibeyov_bust.glb', import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), at = 28 + n, m = j.nodes[0].matrix
	const X = [0, 1, 2].map(i => EYES[1][i] - EYES[0][i]), lx = hypot(...X); X.forEach((v, i) => { X[i] = v / lx }); const Y = [-X[1] * X[0], 1 - X[1] * X[1], -X[1] * X[2]], ly = hypot(...Y); Y.forEach((v, i) => { Y[i] = v / ly })
	const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], mid = [0, 1, 2].map(i => (EYES[0][i] + EYES[1][i]) / 2), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], z0 = dot(EAR, Z), y0 = dot([mid[0], CHIN_Y, mid[2]], Y), x0 = dot(mid, X)
	const V = [], F = [], seen = new Map(), read = (i, size) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], o = at + (v.byteOffset || 0) + (a.byteOffset || 0); return b.buffer.slice(b.byteOffset + o, b.byteOffset + o + a.count * size) }
	for (const { primitives: [p] } of j.meshes) {
		const P = new Float32Array(read(p.attributes.POSITION, 12)), I = new Uint32Array(read(p.indices, 4)), id = []
		for (let i = 0; i < P.length; i += 3) {
			const w = [0, 1, 2].map(k => m[k] * P[i] + m[4 + k] * P[i + 1] + m[8 + k] * P[i + 2] + m[12 + k]), q = [(w[0] + 3.8624) * 10, (w[1] + 52.4194) * 10, (w[2] - 54.2162) * 10], l = [(dot(q, X) - x0) * SCALE, (dot(q, Y) - y0) * SCALE, (dot(q, Z) - z0) * SCALE], k = l.map(v => v.toFixed(5)).join()
			if (!seen.has(k)) { seen.set(k, V.length / 3); V.push(...l) } id.push(seen.get(k))
		}
		for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [id[I[i]], id[I[i + 1]], id[I[i + 2]]]; if (a !== c && c !== d && a !== d) F.push(a, c, d) }
	}
	// smoothing: a chosen patch is drawn tight between its edges like a skin
	const near = Array.from({ length: V.length / 3 }, () => []); for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) near[F[i + k]].push(F[i + (k + 1) % 3], F[i + (k + 2) % 3])
	for (const [x, y, z, a, c, d, much] of SMOOTH) { const S = []; for (let i = 0; i < V.length / 3; i++) if (hypot((V[i * 3] - x) / a, (V[i * 3 + 1] - y) / c, (V[i * 3 + 2] - z) / d) < 1) S.push(i); const was = S.map(i => V.slice(i * 3, i * 3 + 3)); for (let t = 0; t < 500; t++) for (const i of S) { const q = near[i]; for (let k = 0; k < 3; k++) { let s = 0; for (const v of q) s += V[v * 3 + k]; V[i * 3 + k] = s / q.length } } S.forEach((i, n) => { for (let k = 0; k < 3; k++) V[i * 3 + k] = was[n][k] * (1 - much) + V[i * 3 + k] * much }) }
	const N = new Float64Array(V.length); for (let i = 0; i < F.length; i += 3) { const [a, c, d] = [F[i] * 3, F[i + 1] * 3, F[i + 2] * 3], u = [0, 1, 2].map(k => V[c + k] - V[a + k]), v = [0, 1, 2].map(k => V[d + k] - V[a + k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, c, d]) for (let k = 0; k < 3; k++) N[o + k] += q[k] }
	// the distance to it on a grid: how far each point lies from the planes of the points round it
	const h = 0.0015, lo = [-0.11, -0.04, -0.04], nx = 148, ny = 182, nz = 146, D = new Float32Array(nx * ny * nz), W = new Float32Array(nx * ny * nz), R = 3
	for (let i = 0; i < V.length; i += 3) {
		const g = [0, 1, 2].map(k => (V[i + k] - lo[k]) / h); if (g[0] < -R || g[1] < -R || g[2] < -R || g[0] > nx + R || g[1] > ny + R || g[2] > nz + R) continue; const l = hypot(N[i], N[i + 1], N[i + 2]) || 1, [a, c, d] = g.map(Math.round)
		for (let z = max(0, d - R); z <= min(nz - 1, d + R); z++) for (let y = max(0, c - R); y <= min(ny - 1, c + R); y++) for (let x = max(0, a - R); x <= min(nx - 1, a + R); x++) { const u = x - g[0], v = y - g[1], w = z - g[2], q = exp(-(u * u + v * v + w * w) / 1.3), o = x + nx * (y + ny * z); W[o] += q; D[o] += q * (u * N[i] + v * N[i + 1] + w * N[i + 2]) / l * h }
	}
	const known = new Uint8Array(D.length); let edge = []; for (let o = 0; o < D.length; o++) if (W[o] > 1e-4) { D[o] /= W[o]; known[o] = 1; edge.push(o) }
	while (edge.length) { const next = []; for (const o of edge) { const x = o % nx, y = (o / nx | 0) % ny, z = o / (nx * ny) | 0; for (const [ok, p] of [[x > 0, o - 1], [x < nx - 1, o + 1], [y > 0, o - nx], [y < ny - 1, o + nx], [z > 0, o - nx * ny], [z < nz - 1, o + nx * ny]]) if (ok && !known[p]) { known[p] = 1; D[p] = D[o] + (D[o] < 0 ? -h : h); next.push(p) } } edge = next }
	return (x, y, z) => { const a = clamp((x - lo[0]) / h, 0, nx - 1.001), c = clamp((y - lo[1]) / h, 0, ny - 1.001), d = clamp((z - lo[2]) / h, 0, nz - 1.001), i = a | 0, k = c | 0, l = d | 0, u = a - i, v = c - k, w = d - l, o = i + nx * (k + ny * l), e = nx * ny, L = p => (D[p] * (1 - u) + D[p + 1] * u) * (1 - v) + (D[p + nx] * (1 - u) + D[p + nx + 1] * u) * v; return L(o) * (1 - w) + L(o + e) * w }
}
// ---------- the head: upright, long and lean, looking out over the hand ----------
const CHIN_AT = [0.004, 1.087, 0.004], BOW = 0.07, TURN = 0.03
const bump = (d, w) => exp(-d * d / (w * w))
function head(X, Y, Z) {
	const y0 = Y - CHIN_AT[1], z0 = Z - CHIN_AT[2], x0 = X - CHIN_AT[0], y = y0 * cos(BOW) + z0 * sin(BOW), z1 = z0 * cos(BOW) - y0 * sin(BOW), x = x0 * cos(TURN) - z1 * sin(TURN), z = z1 * cos(TURN) + x0 * sin(TURN)
	const m = abs(x) // y from under the chin (0) to the crown (0.243); z from between the ears
	let d = egg(x, y, z, [0, 0.157, -0.016], [0.077, 0.081, 0.089])
	d = melt(d, egg(x, y, z, [0, 0.165, 0.03], [0.062, 0.062, 0.058]), 0.02) // a high, upright forehead
	d = melt(d, egg(x, y, z, [0, 0.093, 0.024], [0.0585, 0.093, 0.061]), 0.025)
	d = melt(d, chain(m, y, z, [[0.0475, 0.084, -0.008], [0.0365, 0.037, 0.02], [0.0125, 0.017, 0.066]], [0.0145, 0.0145, 0.016], 0.02), 0.024) // a square jaw
	d = melt(d, limb(m, y, z, [0, 0.0205, 0.0765], [0.011, 0.0205, 0.0745], 0.0155, 0.0145), 0.016)
	d = melt(d, limb(m, y, z, [0.042, 0.1, 0.056], [0.0585, 0.106, 0.02], 0.0145, 0.0125), 0.026) // cheekbones
	d = carve(d, egg(m, y, z, [0.0735, 0.064, 0.055], [0.0165, 0.028, 0.027]), 0.024) // hollow cheeks
	d = carve(d, egg(m, y, z, [0.086, 0.152, 0.042], [0.0125, 0.024, 0.022]), 0.022) // temples
	d = melt(d, chain(m, y, z, [[0.008, 0.1395, 0.0865], [0.036, 0.1455, 0.0795], [0.059, 0.136, 0.05]], [0.0078, 0.0085, 0.0065], 0.008), 0.014) // heavy, level brows
	d = carve(d, egg(m, y, z, [0.0325, 0.122, 0.0965], [0.0215, 0.0125, 0.0215]), 0.007)
	d = melt(d, ball(m, y, z, [0.032, 0.1205, 0.0665], 0.0142), 0.0025)
	d = melt(d, chain(m, y, z, [[0.0145, 0.1235, 0.077], [0.031, 0.1312, 0.0812], [0.05, 0.1235, 0.0675]], [0.0038, 0.0048, 0.0042], 0.008), 0.0035)
	d = melt(d, chain(m, y, z, [[0.0145, 0.1175, 0.0755], [0.032, 0.1108, 0.077], [0.05, 0.1175, 0.066]], [0.0034, 0.0038, 0.0034], 0.008), 0.006)
	d += 0.0014 * bump(y - (0.1015 + 6 * (m - 0.032) ** 2), 0.0032) * step(0.052, 0.04, m) * step(0.012, 0.02, m) * step(0.05, 0.07, z) // bags under the eyes
	d = melt(d, chain(x, y, z, [[0, 0.143, 0.0855], [0, 0.112, 0.099], [0, 0.0855, 0.1115]], [0.009, 0.0102, 0.0112], 0.008), 0.0105) // a long straight nose
	d = melt(d, ball(m, y, z, [0.0122, 0.0818, 0.094], 0.0084), 0.0095); d = carve(d, ball(m, y, z, [0.0065, 0.0745, 0.1015], 0.0036), 0.003)
	d = melt(d, egg(x, y, z, [0, 0.0605, 0.076], [0.027, 0.02, 0.0165]), 0.012) // the mouth's mound
	d = melt(d, chain(m, y, z, [[0, 0.0595, 0.0918], [0.012, 0.0588, 0.0895], [0.0265, 0.0535, 0.0775]], [0.0034, 0.0034, 0.002], 0.004), 0.005)
	d = melt(d, chain(m, y, z, [[0, 0.0492, 0.0902], [0.012, 0.0495, 0.0878], [0.0245, 0.0522, 0.078]], [0.004, 0.0038, 0.002], 0.004), 0.005)
	d += 0.0017 * bump(y - (0.0545 - 3 * m * m), 0.0022) * step(0.032, 0.022, m) * step(0.06, 0.075, z) // lips pressed together, the corners down
	d += 0.0014 * bump(y - 0.0375, 0.006) * step(0.024, 0.01, m) * step(0.06, 0.08, z)
	d += fold(m, y, z, [0.0205, 0.0855, 0.09], [0.035, 0.042, 0.07], 0.005, 0.0062) + fold(m, y, z, [0.0535, 0.088, 0.058], [0.0445, 0.036, 0.05], 0.006, 0.005) + fold(m, y, z, [0.0045, 0.142, 0.0965], [0.0065, 0.157, 0.0915], 0.0034, 0.0016)
	for (const h of [0.17, 0.183]) d += fold(x, y, z, [-0.036, h, 0.079], [0.036, h, 0.079], 0.0045, 0.0016)
	// short hair, brushed back and over in a wave from a parting on his left, high at the temples
	let h = egg(x, y, z, [0, 0.158, -0.017], [0.0825, 0.0865, 0.0945]); h = melt(h, egg(x, y, z, [0, 0.115, -0.045], [0.064, 0.07, 0.056]), 0.03); h = melt(h, chain(x, y, z, [[-0.05, 0.198, 0.038], [-0.016, 0.2135, 0.05], [0.026, 0.21, 0.046]], [0.0105, 0.0125, 0.0095], 0.012), 0.03)
	const line = 0.2 + 0.012 * bump(m - 0.046, 0.016) - 0.013 * bump(m, 0.016) - step(0.052, 0.018, z) * 0.088 - step(-0.012, -0.045, z) * 0.062
	const w = x * 0.75 + 0.62 * (z - 0.05) * (1.1 * step(0.014, 0.058, x) - 0.55); const crop = step(0.0, -0.05, z); h += (0.0075 - 0.0022 * crop) * step(0.02, -0.002, y - line) // cropped close behind the ears, down to the nape
	h += (1 - crop) * (0.0015 * sin(w * 420 + 3 * sin(z * 45)) + 0.001 * sin(w * 690 + 14 * y) + 0.0018 * sin(w * 175 + 1)) * step(-0.002, 0.014, y - line) + crop * 0.00055 * sin(x * 430 + 1.6 * sin(y * 31 + x * 25)) * sin(y * 150 + 2.5 * sin(x * 260) + z * 60) * step(-0.002, 0.01, y - line); h += fold(x, y, z, [0.036, 0.212, 0.052], [0.04, 0.232, -0.03], 0.0036, 0.004)
	h = max(h, (line - 0.012 - y) * 0.6)
	// the scanned face, a little narrower and shallower as he is here, with its ears; the left side stands in for the right one where the stone hides it
	const front = step(-0.006, 0.014, z) * step(0.212, 0.19, y) * (1 - step(0.052, 0.066, m) * step(0.16, 0.178, y)) * step(-0.014, -0.002, y + 0.25 * max(0, 0.05 - z)), wide = max(front, step(1.25, 0.95, hypot((m - 0.084) / 0.017, (y - 0.103) / 0.046, (z + 0.009) / 0.024)))
	if (wide > 0) { FACE ||= scan(); const u = m / 0.92, w1 = (z + 0.012) / 0.85, other = x < 0 ? max(step(0.03, 0.045, u - 0.35 * y), step(0.062, 0.045, w1)) : 0, f = 0.86 * ((other < 1 ? FACE(x / 0.92, y, w1) * (1 - other) : 0) + (other ? FACE(u, y, w1) * other : 0)); d = d * (1 - wide) + f * wide }
	return melt(d, h, 0.0035)
}
const neck = (x, y, z) => melt(limb(x, y, z, [0, 1.0, -0.075], [0.002, 1.125, -0.018], 0.06, 0.056), limb(x, y, z, [0, 0.98, -0.08], [0.002, 1.165, -0.048], 0.056, 0.049), 0.02) // thick, its back straight down into the collar

// ---------- hands: a palm, four fingers and a thumb given as lines of joints ----------
const hand = (x, y, z, P, F, r = 0.0098) => { let d = 9; for (const [a, b, s] of P) d = melt(d, limb(x, y, z, a, b, s, s * 0.92), 0.014); for (const f of F) d = melt(d, chain(x, y, z, f, [r * 1.12, r * 1.06, r * 0.98, r * 0.86], 0.004), 0.0055); return d }
// the left: a loose fist, its first finger along the jaw by the mouth, the thumb under the chin
const CHIN = [[[0.092, 0.995, 0.092], [0.074, 1.07, 0.115], 0.0245], [[0.078, 0.995, 0.108], [0.056, 1.055, 0.128], 0.023], [[0.058, 1.06, 0.11], [0.05, 1.09, 0.112], 0.026]]
const CHIN_F = [
	[[0.076, 1.107, 0.118], [0.043, 1.121, 0.126], [0.025, 1.112, 0.113], [0.029, 1.1, 0.102]], [[0.068, 1.099, 0.134], [0.037, 1.106, 0.144], [0.019, 1.094, 0.129], [0.026, 1.082, 0.116]],
	[[0.06, 1.08, 0.142], [0.031, 1.085, 0.149], [0.015, 1.073, 0.133], [0.022, 1.062, 0.119]], [[0.056, 1.06, 0.141], [0.031, 1.063, 0.146], [0.018, 1.053, 0.131], [0.025, 1.043, 0.118]], [[0.078, 1.04, 0.095], [0.05, 1.08, 0.088], [0.034, 1.098, 0.092], [0.024, 1.106, 0.1]]]
// the right: laid on the score by the fingers' ends, the wrist raised
const REST = [[[-0.348, 0.768, 0.25], [-0.338, 0.776, 0.318], 0.0215], [[-0.316, 0.768, 0.25], [-0.306, 0.777, 0.318], 0.021]]
const REST_F = [
	[[-0.294, 0.782, 0.33], [-0.286, 0.785, 0.366], [-0.281, 0.762, 0.387], [-0.281, 0.738, 0.392]], [[-0.313, 0.785, 0.334], [-0.308, 0.79, 0.374], [-0.305, 0.767, 0.399], [-0.306, 0.74, 0.404]],
	[[-0.332, 0.782, 0.331], [-0.331, 0.786, 0.37], [-0.331, 0.763, 0.393], [-0.332, 0.739, 0.398]], [[-0.35, 0.776, 0.323], [-0.353, 0.776, 0.356], [-0.355, 0.755, 0.375], [-0.355, 0.737, 0.379]], [[-0.292, 0.76, 0.262], [-0.268, 0.757, 0.296], [-0.257, 0.748, 0.325], [-0.254, 0.737, 0.344]]]

// ---------- the open score: thick with leaves on his right, its middle hanging down between the knees ----------
const sagAt = (x, z) => 0.716 - (0.03 + 0.16 * step(0.12, 0.44, z)) * exp(-(((x - 0.035) / 0.064) ** 2)) - 0.02 * step(-0.1, 0.0, x)
function score(x, y, z) {
	const thick = 0.0065 + 0.0125 * step(0.0, -0.16, x), y0 = sagAt(x, z), front = 0.47 + 0.02 * sin(x * 9) - 0.035 * step(0.12, 0.3, x), leaf = 0.0045 * abs(sin((y - y0) * PI / 0.0135)) * step(0.05, -0.1, x)
	const a = max(-0.405 - x, x - 0.315), b = max(0.09 - z, z - front + leaf), c = (abs(y - y0) - thick) * (abs(x - 0.045) < 0.17 ? 0.5 : 0.85), q = hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - 0.002
	return q + 0.004 * exp(-(((x - 0.045) / 0.007) ** 2))
}
// ---------- the clothed body ----------
const SHIN = { R: [[-0.1, 0.55, -0.08], [-0.125, 0.56, 0.37], [-0.135, 0.33, 0.435], [-0.138, 0.13, 0.475]], L: [[0.1, 0.55, -0.08], [0.168, 0.545, 0.32], [0.158, 0.33, 0.265], [0.145, 0.12, 0.215]] }
function shoe(x, y, z, f, s) {
	const c = cos(0.16 * s), n = sin(0.16 * s), u = (x - f[0]) * c - (z - f[2]) * n, w = (z - f[2]) * c + (x - f[0]) * n // toes turned out
	let d = egg(u, y, w, [0, 0.05, 0.12], [0.05, 0.036, 0.092]); d = melt(d, limb(u, y, w, [0, 0.095, 0.01], [0, 0.056, 0.09], 0.047, 0.036), 0.03); d = melt(d, egg(u, y, w, [0, 0.055, -0.03], [0.042, 0.055, 0.045]), 0.02)
	d += fold(u, y, w, [-0.036, 0.078, 0.1], [0.036, 0.078, 0.1], 0.005, 0.003) + fold(u, y, w, [-0.036, 0.07, 0.118], [0.036, 0.07, 0.118], 0.005, 0.0025); d = max(d, 0.02 - y)
	const sole = max(egg(u, y, w, [0, 0.012, 0.07], [0.054, 0.09, 0.148]), y - 0.021, -y); d = min(d, sole); return d
}
function body(x, y, z) {
	const m = abs(x), front = step(-0.08, 0.0, z)
	// the jacket, broad in the chest
	let d = egg(x, y, z, [0, 0.885, -0.095], [0.2, 0.19, 0.135]); d = melt(d, egg(x, y, z, [0, 0.68, -0.075], [0.185, 0.2, 0.148]), 0.08); d = melt(d, limb(m, y, z, [0.05, 1.045, -0.085], [0.205, 0.985, -0.09], 0.06, 0.07), 0.05); d = melt(d, egg(x, y, z, [0, 0.56, -0.06], [0.215, 0.13, 0.19]), 0.06)
	// lapels raised over the chest, shirt and tie sunk between them
	const v = clamp((y - 0.79) / 0.28) * 0.064, wide = (y > 0.985 ? 0.05 + (y - 0.985) * 0.1 : 0.07 * step(0.775, 0.93, y)), on = step(-0.007, 0.007, m - v) * step(0.007, -0.007, m - v - wide) * step(0.775, 0.79, y) * step(1.1, 1.06, y)
	d -= 0.0095 * on * front; d += 0.012 * step(0.006, -0.006, m - v) * step(0.79, 0.81, y) * front; d += 0.0035 * bump(m - v - wide - 0.006, 0.0075) * step(0.79, 0.81, y) * step(1.07, 1.03, y) * front
	d += 0.004 * bump(x + 0.012 - (0.79 - y) * 0.06, 0.0075) * step(0.79, 0.77, y) * front // the jacket's closing edge
	d = melt(d, chain(m, y, z, [[0.03, 1.09, -0.115], [0.066, 1.078, -0.07], [0.071, 1.06, -0.015], [0.06, 1.03, 0.02]], [0.02, 0.019, 0.014, 0.008], 0.02), 0.022) // its collar, up to the jaw
	d = melt(d, limb(m, y, z, [0.014, 1.074, 0.04], [0.036, 1.04, 0.036], 0.0085, 0.006), 0.007); d = melt(d, chain(m, y, z, [[0.0, 1.076, 0.038], [0.036, 1.08, 0.022], [0.055, 1.088, -0.03]], [0.0105, 0.0115, 0.012], 0.01), 0.012) // the shirt's
	d = melt(d, chain(x * 0.8, y, z, [[0, 1.07, -0.004], [0, 0.95, 0.0], [0, 0.82, 0.024]], [0.042, 0.04, 0.03], 0.02), 0.008)
	d = melt(d, chain(x * 0.62, y, z, [[0, 1.066, 0.034], [0, 1.045, 0.034], [0.001, 0.95, 0.032], [0.001, 0.82, 0.046]], [0.013, 0.009, 0.0135, 0.0135], 0.006), 0.003)
	d += fold(x, y, z, [-0.17, 0.93, 0.0], [-0.06, 0.74, 0.072], 0.016, 0.01) + fold(x, y, z, [-0.18, 0.84, 0.01], [-0.05, 0.69, 0.078], 0.013, 0.009) + fold(x, y, z, [0.13, 0.84, 0.03], [0.04, 0.73, 0.075], 0.013, 0.008) + fold(x, y, z, [0.15, 0.76, 0.03], [0.04, 0.68, 0.078], 0.012, 0.008)
	// wide trousers: the right leg thrust forward, the left drawn back
	for (const [P, s] of [[SHIN.R, -1], [SHIN.L, 1]]) {
		let g = limb(x, y, z, P[0], P[1], 0.106, 0.098), q = limb(x, y, z, P[1], P[2], 0.098, 0.092); q = melt(q, limb(x, y, z, P[2], P[3], 0.092, 0.09), 0.03)
		const a = Math.atan2(x - P[2][0], z - P[2][2] - (P[2][1] - y) * (P[3][2] - P[2][2]) / (P[2][1] - P[3][1]))
		q += 0.0115 * sin(a * 4 + 5 * y + s) * step(0.52, 0.25, y) + 0.0065 * sin(a * 7 - 11 * y) * step(0.45, 0.2, y); q -= 0.008 * bump(a + s * 0.05, 0.2) * step(0.58, 0.46, y) // the crease ironed down the front
		q += fold(x, y, z, [P[1][0] - 0.07, 0.5, P[1][2] + 0.02], [P[1][0] + 0.05, 0.42, P[1][2] + 0.075], 0.017, 0.016) + fold(x, y, z, [P[1][0] + 0.08, 0.47, P[1][2]], [P[1][0] - 0.01, 0.35, P[1][2] + 0.1], 0.016, 0.014)
		g += fold(x, y, z, [P[1][0] + 0.05, 0.635, 0.12], [P[1][0] - 0.02, 0.655, 0.32], 0.014, 0.009) + fold(x, y, z, [P[1][0] - 0.06, 0.62, 0.1], [P[1][0] - 0.05, 0.6, 0.36], 0.012, 0.008)
		const hem = P[3][1] - 0.035 - 0.12 * (z - P[3][2]); q -= 0.0065 * step(hem + 0.05, hem + 0.045, y); q = max(q, hem - y); d = melt(d, melt(g, q, 0.03), 0.03); d = min(d, shoe(x, y, z, [P[3][0], 0, P[3][2] - 0.005], s))
	}
	// arms: the right over the chair's arm to the score, the left propped up on the other
	const sleeve = (P, r) => { let g = limb(x, y, z, P[0], P[1], r[0], r[1]); g += 0.0125 * sin(along * 17 + (x + z) * 24) * step(0.35, 0.9, along); let q = limb(x, y, z, P[1], P[2], r[1], r[2]); q += 0.011 * sin(along * 18 - (x - z) * 22) * step(0.85, 0.1, along); return melt(g, q, 0.03) }
	d = melt(d, sleeve([[-0.222, 0.965, -0.095], [-0.318, 0.785, -0.045], [-0.335, 0.772, 0.205]], [0.08, 0.077, 0.052]), 0.025); d = min(d, limb(x, y, z, [-0.334, 0.77, 0.2], [-0.334, 0.77, 0.226], 0.041, 0.04))
	const l = sleeve([[0.22, 0.965, -0.095], [0.25, 0.775, 0.07], [0.105, 0.938, 0.09]], [0.078, 0.08, 0.053]);
	d = melt(d, l, 0.016); d = min(d, limb(x, y, z, [0.106, 0.936, 0.09], [0.093, 0.957, 0.094], 0.042, 0.041))
	// the overcoat: over the shoulders and the chair's back, its collar standing off his left shoulder
	let c = chain(x, y, z, [[-0.2, 0.99, -0.15], [0, 1.035, -0.165], [0.17, 1.02, -0.13], [0.262, 0.95, -0.1]], [0.055, 0.055, 0.056, 0.046], 0.04)
	c = melt(c, egg(x, y, z, [0.005, 0.8, -0.18], [0.27, 0.27, 0.075]), 0.06); c = melt(c, chain(x * 1.5, y, z, [[0.255 * 1.5, 0.95, -0.11], [0.29 * 1.5, 0.83, -0.12], [0.285 * 1.5, 0.76, -0.1]], [0.062, 0.075, 0.07], 0.06) / 1.3, 0.04); c = melt(c, chain(x * 1.5, y, z, [[-0.27 * 1.5, 0.93, -0.16], [-0.3 * 1.5, 0.78, -0.17]], [0.08, 0.09], 0.04) / 1.3, 0.04)
	c += step(1.03, 0.92, y) * (0.013 * sin(x * 36 + 4 * sin(y * 6 + x * 5) + (z + 0.1) * 30) + 0.004 * sin(x * 83 - y * 9 + z * 31)); d = melt(d, c, 0.01)
	d = melt(d, chain(x, y, z, [[0.075, 1.075, -0.1], [0.125, 1.062, -0.035], [0.185, 0.975, 0.0], [0.225, 0.86, 0.012]], [0.015, 0.015, 0.017, 0.011], 0.02), 0.018)
	// its skirts: one across his left thigh and hanging in a point from the knee, one down beside the right leg
	let k = limb(x, y, z, [0.13, 0.56, -0.05], [0.178, 0.55, 0.31], 0.106, 0.104); k += 0.009 * sin(z * 34 + x * 30) + 0.004 * sin(z * 71 - x * 40)
	const hx = (x - 0.182) / 1.02, hz = (z - 0.265) / 1.12, ang = Math.atan2(hx, hz), grow = 0.106 + (0.56 - y) * 0.1 + 0.012 * sin(ang * 4 + 0.6 + 3 * y) * step(0.55, 0.38, y), hem = 0.3 + 0.05 * sin(ang * 1.5 + 0.9) + 0.014 * sin(ang * 5)
	const skirt = max(abs(hypot(hx, hz) - grow) - 0.011, hem - y, y - 0.57) * 0.85; k = melt(k, skirt, 0.03); d = melt(d, k, 0.008)
	const f = -0.243 - (0.56 - y) * 0.05 + 0.013 * sin(z * 42 + 4 * y), tail = max(abs(x - f) - 0.013, 0.285 + 0.03 * sin(z * 14) - y, y - 0.62, abs(z - 0.115 + (0.6 - y) * 0.03) - 0.135) * 0.85; d = melt(d, tail, 0.018)
	d += 0.0022 * sin(x * 52 + 5 * sin(y * 19) + z * 23) * sin(y * 41 + 4 * sin(z * 17 + x * 9)) * step(0.14, 0.2, y) * (1 - 0.75 * on * front) // the cloth, never quite smooth
	return max(d, 0.002 - y)
}
const CHEST = [[0, 0.94, 0.06], [0.165, 0.18, 0.075]] // cut out of the rest, for finer lapels: middle, half size
// parts overlap where cloth or a collar hides it, so that each can have the fineness it needs: [field, box, cell]
const PARTS = [
	['head', (x, y, z) => melt(head(x, y, z), neck(x, y, z), 0.014), [-0.11, 0.11, 1.02, 1.355, -0.15, 0.14], 0.0019, 17500],
	['left hand', (x, y, z) => hand(x, y + 0.03, z + 0.01, CHIN, CHIN_F, 0.0104), [-0.02, 0.13, 0.92, 1.12, 0.05, 0.18], 0.0032, 2300],
	['right hand', (x, y, z) => hand(x, y, z, REST, REST_F), [-0.39, -0.22, 0.71, 0.82, 0.21, 0.43], 0.0032, 2100],
	['score', score, [-0.42, 0.33, 0.44, 0.76, 0.07, 0.5], 0.0046, 2400],
	['chest', (x, y, z) => max(body(x, y, z), block(x, y, z, ...CHEST)), [-0.18, 0.18, 0.74, 1.13, -0.03, 0.14], 0.0036, 6500, body],
	['body', (x, y, z) => max(body(x, y, z), -block(x, y, z, ...CHEST)), [-0.42, 0.42, -0.01, 1.15, -0.33, 0.72], 0.0078, 14500, body],
]
const whole = (x, y, z) => { let d = 9; for (const [, f, b] of PARTS) if (x > b[0] - 0.1 && x < b[1] + 0.1 && y > b[2] - 0.1 && y < b[3] + 0.1 && z > b[4] - 0.1 && z < b[5] + 0.1) d = min(d, f(x, y, z)); return min(d, y) }

// ---------- a field's surface as triangles ----------
function mesh(f, [x0, x1, y0, y1, z0, z1], s) {
	const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k)
	// in blocks: one well away from the surface needs no closer look
	const B = 6, far = B * s * 1.9; for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
		const m = f(x0 + (a + B / 2) * s, y0 + (b + B / 2) * s, z0 + (c + B / 2) * s), skip = abs(m) > far
		for (let k = c; k < min(nz, c + B); k++) for (let j = b; j < min(ny, b + B); j++) for (let i = a; i < min(nx, a + B); i++) { const d = skip ? m : f(x0 + i * s, y0 + j * s, z0 + k * s); D[at(i, j, k)] = i && j && k && i < nx - 1 && j < ny - 1 && k < nz - 1 ? d : max(1e-4, d) }
	}
	const V = [], F = [], id = new Int32Array(nx * ny * nz).fill(-1)
	for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
		const o = at(i, j, k), q = D[o] < 0; if (q === D[o + 1] < 0 && q === D[o + nx] < 0 && q === D[o + nx + 1] < 0 && q === D[o + nx * ny] < 0 && q === D[o + nx * ny + 1] < 0 && q === D[o + nx * ny + nx] < 0 && q === D[o + nx * ny + nx + 1] < 0) continue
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

// each part in a thread of its own
if (!isMainThread) { const [, f, b, s, want] = PARTS[workerData], raw = mesh(f, b, s); parentPort.postMessage({ raw: raw.F.length / 3, M: thin(raw, want) }); process.exit(0) }
const MADE = await Promise.all(PARTS.map((_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i }).on('message', ok).on('error', no))))

// ---------- everything together: positions, normals, colours ----------
const P = [], N = [], C = [], I = []
// dark bronze: darker in the hollows, a little paler and greener where rain runs
function tone(x, y, z, n, f) {
	let o = 0; for (const [h, w] of [[0.012, 0.3], [0.03, 0.3], [0.07, 0.4]]) o += w * clamp(f(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h); o = 0.34 + 0.66 * o
	const rain = clamp(n[1]) ** 2 * o * 0.5, h = clamp((o - 0.34) / 0.66) ** 1.3; return [1, 0.98, 0.95].map((c, i) => Math.round(clamp((0.12 + 0.6 * h) * c + rain * [0.24, 0.28, 0.28][i]) * 255))
}
const vertex = (p, n, f = whole) => { P.push(...p); N.push(...n); C.push(tone(...p, n, f)); return P.length / 3 - 1 }
for (const [part, [name, cut, , , , f = cut]] of PARTS.entries()) { // f: the uncut field, for the way the surface faces
	const { raw, M } = MADE[part], k = P.length / 3, e = 0.0012
	for (let i = 0; i < M.V.length; i += 3) { const [x, y, z] = M.V.slice(i, i + 3), g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1; vertex([x, y, z], g.map(v => v / l)) }
	for (const i of M.I) I.push(k + i); console.log(name, raw, '->', M.I.length / 3)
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
for (const s of [-1, 1]) { // the armchair: heavy square legs thinning downwards, broad arms, a boarded back
	bar([s * 0.292, 0, 0.235], [s * 0.292, 0.47, 0.215], 0.07, 0.075, 0.095, 0.095); bar([s * 0.3, 0.45, 0.21], [s * 0.304, 0.69, 0.19], 0.05, 0.06)
	bar([s * 0.285, 0, -0.27], [s * 0.285, 0.7, -0.255], 0.062, 0.075, 0.08, 0.1); bar([s * 0.28, 0.69, -0.255], [s * 0.27, 0.95, -0.285], 0.07, 0.075, 0.055, 0.06)
	bar([s * 0.31, 0.7, -0.3], [s * 0.316, 0.695, 0.29], 0.09, 0.042, 0.108, 0.036); bar([s * 0.29, 0.425, -0.22], [s * 0.29, 0.425, 0.18], 0.05, 0.12)
}
bar([0, 0.425, 0.19], [0, 0.425, 0.235], 0.52, 0.12); bar([0, 0.475, -0.25], [0, 0.475, 0.22], 0.54, 0.035); bar([0, 0.425, -0.285], [0, 0.425, -0.245], 0.52, 0.12); bar([0, 0.6, -0.275], [0, 0.9, -0.29], 0.52, 0.03)
const figure = C.length
// the bronze plinth, round in front and straight behind, as the stone under it
{ const H = -0.09, r = 0.565, ring = []; for (let i = 0; i <= 40; i++) { const a = PI * (0.13 + 0.74 * i / 40); ring.push([cos(a) * r, sin(a) * r + 0.135]) } ring.push([-0.515, -0.42], [0.515, -0.42])
	const mid = vertex([0, 0, 0], [0, 1, 0]), top = ring.map(([x, z]) => vertex([x, 0, z], [0, 1, 0])); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; I.push(mid, top[(i + 1) % ring.length], top[i]); const l = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; const k = [[p[0], H, p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], H, q[1]]].map(c => vertex(c, n, () => 1)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]) }) }

for (let i = figure; i < C.length; i++) C[i] = C[i].map(v => Math.round(v * 0.62)) // the plinth stays dark

// ---------- glTF: positions in 16 bits, normals and colours in 8 ----------
const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v) })
const n = P.length / 3, half = max(...hi.map((v, i) => v - lo[i])) / 2, c = lo.map((v, i) => (v + hi[i]) / 2), pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4).fill(255), idx = new Uint16Array(I); if (n > 65535) throw new Error('too many points: ' + n)
for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round((P[i * 3 + k] - c[k]) / half * 32767); nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127); col[i * 4 + k] = C[i][k] }
const pad = b => Buffer.concat([b, Buffer.alloc(-b.length & 3)]), parts = [idx, pos, nor, col].map(a => pad(Buffer.from(a.buffer))), bin = Buffer.concat(parts), K = HEIGHT / (hi[1] - lo[1]); let o = 0
const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i ? 34962 : 34963 }; if (i) v.byteStride = i === 1 ? 8 : 4; o += b.length; return v })
const bound = f => [0, 1, 2].map(k => { let r = pos[k]; for (let i = 0; i < n; i++) r = f(r, pos[i * 4 + k]); return r })
const json = { asset: { version: '2.0', generator: 'MetaBaku scripts/build_hajibeyov.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'hajibeyov', mesh: 0, scale: [half * K, half * K, half * K], translation: [c[0] * K, (c[1] - lo[1]) * K, c[2] * K] }], meshes: [{ primitives: [{ attributes: { POSITION: 1, NORMAL: 2, COLOR_0: 3 }, indices: 0, material: 0 }] }], materials: [{ name: 'bronze', pbrMetallicRoughness: { baseColorFactor: [0.25, 0.148, 0.09, 1], metallicFactor: 0.4, roughnessFactor: 0.46 } }],
	accessors: [{ bufferView: 0, componentType: 5123, count: I.length, type: 'SCALAR' }, { bufferView: 1, componentType: 5122, normalized: true, count: n, type: 'VEC3', min: bound(min), max: bound(max) }, { bufferView: 2, componentType: 5120, normalized: true, count: n, type: 'VEC3' }, { bufferView: 3, componentType: 5121, normalized: true, count: n, type: 'VEC4' }], bufferViews: views, buffers: [{ byteLength: bin.length }] }
let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)])
const head12 = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8); head12.writeUInt32LE(0x46546c67, 0); head12.writeUInt32LE(2, 4); head12.writeUInt32LE(28 + text.length + bin.length, 8); h1.writeUInt32LE(text.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x4e4942, 4)
const out = Buffer.concat([head12, h1, text, h2, bin]); writeFileSync(new URL('../data/models/hajibeyov_monument.glb', import.meta.url), out); console.log(`${I.length / 3} triangles, ${n} points, ${(out.length / 1024).toFixed(0)} KB`)

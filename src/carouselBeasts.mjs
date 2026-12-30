// The carousel's beasts, painted wood: bodies swept along their backbones. Each looks along z, stands on y = 0, its pole goes through x = 0, z = 0.
import * as THREE from 'three'

const rgb = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b] }
// parts gathered into one mesh; aBob: how far a corner goes up and down, and when
export function herd(fine) {
	const P = [], N = [], C = [], B = []; let M = new THREE.Matrix4(), R = new THREE.Matrix3(), bob = [0, 0]; const v = new THREE.Vector3()
	const H = {
		fine, P,
		at(m, b, f) { M = m; R = new THREE.Matrix3().getNormalMatrix(m); bob = b; f(H) },
		still(f) { const b = bob; bob = [0, 0]; f(); bob = b },
		put(p, n, c) { v.set(...p).applyMatrix4(M); P.push(v.x, v.y, v.z); v.set(...n).applyMatrix3(R).normalize(); N.push(v.x, v.y, v.z); C.push(...c); B.push(...bob) },
		// Q: [x, y, z, half its width, half its depth] along the line; hex: a colour or f(x, y, z, i, k) -> [r, g, b]
		sweep(Q, hex, k = 10, sub = 3) {
			if (!fine) { k = Math.max(4, Math.round(k / 2)); sub = 1 }
			const L = []; for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, q = [Q[Math.max(0, i - 1)], Q[i], Q[i + 1], Q[Math.min(Q.length - 1, i + 2)]]; L.push(Q[0].map((_, e) => { const [a, b, c, d] = q.map(p => p[e]), x = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); return e > 2 ? Math.max(0.002, x) : x })) } L.push(Q.at(-1))
			const c0 = typeof hex === 'number' ? rgb(hex) : null, n = L.length
			const rings = L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, [tx, ty, tz] = t.map(e => e / l), s = [Math.hypot(ty, tz), 0, 0]; s[1] = -tx * ty / (s[0] || 1); s[2] = -tx * tz / (s[0] || 1)
				const u = [ty * s[2] - tz * s[1], tz * s[0] - tx * s[2], tx * s[1] - ty * s[0]], slope = -((b[3] + b[4]) - (a[3] + a[4])) / 2 / l
				return Array.from({ length: k }, (_, j) => { const w = j / k * 2 * Math.PI, c = Math.cos(w), d = Math.sin(w), m = [0, 1, 2].map(e => s[e] * c / q[3] + u[e] * d / q[4]), g = Math.hypot(...m) || 1, p = [0, 1, 2].map(e => q[e] + s[e] * c * q[3] + u[e] * d * q[4]); return [p, [0, 1, 2].map(e => m[e] / g + [tx, ty, tz][e] * slope), c0 || hex(...p, i, j)] }) })
			for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const a = rings[i][j], b = rings[i][(j + 1) % k], c = rings[i + 1][(j + 1) % k], d = rings[i + 1][j]; for (const q of [a, b, c, a, c, d]) H.put(...q) }
			for (const [q, s] of [[rings[0], -1], [rings[n - 1], 1]]) { const a = L[s < 0 ? 0 : n - 1], b = L[s < 0 ? 1 : n - 2], t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; for (let j = 0; j < k; j++) { const tri = [[a.slice(0, 3), t, q[0][2]], [q[j][0], t, q[j][2]], [q[(j + 1) % k][0], t, q[j][2]]]; for (const e of s < 0 ? [0, 2, 1] : [0, 1, 2]) H.put(...tri[e]) } }
		},
		mesh(mat) {
			const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aBob', new THREE.Float32BufferAttribute(B, 2))
			return new THREE.Mesh(g, mat)
		},
	}
	return H
}

const legs = (H, col, hoof, L) => { for (const [x, Q] of L) { H.sweep(Q.map(q => [x, ...q]), col, 7, 2); const e = Q.at(-1); H.sweep([[x, e[0] + 0.01, e[1], 0.036, 0.04], [x, e[0] - 0.07, e[1] + 0.015, 0.046, 0.052]], hoof, 7, 1) } }
const COATS = [[0xe9e4d8, 0x8a7a63], [0xd9d6d0, 0x6d7780], [0x6b4630, 0x2a1d17], [0xefe9dc, 0xb4823c], [0x3a332f, 0x1b1918], [0xc9a57a, 0xf0e4c8]]
const CLOTH = [[0x3f5f8c, 0xc9a24a], [0x8c2f2a, 0xd8b45c], [0x2f6b52, 0xd9b154], [0x6a4a86, 0xcfa64b], [0xb05a2c, 0xe6cf8f], [0x2b7c8a, 0xd8ba66]]

export function horse(H, coat, seed = 0) {
	const [skin, hair] = COATS[coat % 6], [cloth, gold] = CLOTH[(coat + seed) % 6], w = seed % 2 ? 0.05 : -0.05, body = [[0, 1.03, -0.53, 0.03, 0.04], [0, 1.05, -0.47, 0.13, 0.15], [0, 1.05, -0.31, 0.185, 0.21], [0, 1, -0.06, 0.175, 0.185], [0, 1.01, 0.18, 0.175, 0.2], [0, 1.07, 0.36, 0.145, 0.2], [0, 1.12, 0.47, 0.05, 0.08]]
	H.sweep(body, skin, 14)
	H.sweep([[0, 1.08, 0.28, 0.12, 0.17], [0, 1.27, 0.41, 0.088, 0.14], [0, 1.44, 0.52, 0.068, 0.11], [0, 1.57, 0.58, 0.058, 0.085]], skin, 12)
	H.sweep([[0, 1.62, 0.5, 0.035, 0.04], [0, 1.6, 0.57, 0.068, 0.085], [0, 1.54, 0.67, 0.062, 0.078], [0, 1.45, 0.78, 0.045, 0.055], [0, 1.385, 0.87, 0.042, 0.046], [0, 1.365, 0.905, 0.02, 0.022]], skin, 10)
	for (const s of [-1, 1]) { H.sweep([[s * 0.04, 1.65, 0.52, 0.02, 0.026], [s * 0.05, 1.76, 0.51, 0.004, 0.005]], skin, 6, 1); if (H.fine) H.sweep([[s * 0.055, 1.575, 0.655, 0.014, 0.014], [s * 0.066, 1.575, 0.655, 0.005, 0.005]], 0x120d0a, 6, 1) }
	H.sweep([[0, 1.7, 0.56, 0.018, 0.03], [0, 1.66, 0.44, 0.03, 0.06], [0, 1.48, 0.35, 0.036, 0.085], [0, 1.28, 0.22, 0.034, 0.08], [0, 1.2, 0.15, 0.012, 0.03]], hair, 8)
	H.sweep([[0, 1.12, -0.5, 0.03, 0.03], [0, 1.13, -0.6, 0.045, 0.05], [0, 0.98, -0.7, 0.05, 0.055], [0, 0.76, -0.71, 0.04, 0.045], [0, 0.55, -0.66, 0.006, 0.01]], hair, 8)
	legs(H, skin, 0x2b2521, [[-0.09, [[0.95, 0.31, 0.075, 0.1], [0.77, 0.47 + w, 0.052, 0.062], [0.68, 0.53 + w, 0.043, 0.046], [0.53, 0.42 + w, 0.029, 0.031], [0.45, 0.36 + w, 0.032, 0.034]]], [0.09, [[0.95, 0.31, 0.075, 0.1], [0.75, 0.42 - w, 0.052, 0.062], [0.66, 0.47 - w, 0.043, 0.046], [0.52, 0.36 - w, 0.029, 0.031], [0.44, 0.3 - w, 0.032, 0.034]]], [-0.1, [[0.98, -0.36, 0.085, 0.13], [0.75, -0.42 + w, 0.062, 0.085], [0.59, -0.54 + w, 0.038, 0.044], [0.42, -0.57 + w, 0.029, 0.032], [0.33, -0.6 + w, 0.033, 0.036]]], [0.1, [[0.98, -0.36, 0.085, 0.13], [0.75, -0.44 - w, 0.062, 0.085], [0.59, -0.57 - w, 0.038, 0.044], [0.42, -0.62 - w, 0.029, 0.032], [0.33, -0.66 - w, 0.033, 0.036]]]])
	// blanket, saddle, straps
	H.sweep([[0, 1.02, -0.25, 0.19, 0.212], [0, 1.005, -0.06, 0.186, 0.198], [0, 1.012, 0.14, 0.186, 0.21]], cloth, 14); H.sweep([[0, 1.025, -0.27, 0.192, 0.214], [0, 1.022, -0.245, 0.194, 0.216]], gold, 14, 1); H.sweep([[0, 1.013, 0.135, 0.188, 0.212], [0, 1.017, 0.16, 0.188, 0.212]], gold, 14, 1)
	H.sweep([[0, 1.24, -0.22, 0.1, 0.03], [0, 1.2, -0.12, 0.13, 0.035], [0, 1.2, 0, 0.12, 0.035], [0, 1.25, 0.1, 0.05, 0.035]], 0x5b2f1d, 10); H.sweep([[0, 1.07, 0.355, 0.152, 0.207], [0, 1.08, 0.385, 0.146, 0.2]], gold, 12, 1)
	if (H.fine) { H.sweep([[0, 1.47, 0.755, 0.054, 0.066], [0, 1.455, 0.775, 0.052, 0.063]], cloth, 10, 1); H.sweep([[0, 1.6, 0.585, 0.072, 0.09], [0, 1.585, 0.605, 0.072, 0.09]], cloth, 10, 1); for (const s of [-1, 1]) H.sweep([[s * 0.056, 1.46, 0.75, 0.007, 0.007], [s * 0.1, 1.33, 0.45, 0.007, 0.007], [s * 0.05, 1.25, 0.12, 0.007, 0.007]], 0x3a1d14, 5, 2) }
}
export function giraffe(H, seed = 0) {
	const cell = (x, y, z) => { let d = 9, e = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = Math.floor(y / 0.14) + i, w = Math.floor((z + x) / 0.14) + j, h = k => { const q = Math.sin(u * 127.1 + w * 311.7 + k * 74.7 + seed) * 43758.5453; return q - Math.floor(q) }, l = Math.hypot(y / 0.14 - u - h(1), (z + x) / 0.14 - w - h(2)); if (l < d) { e = d; d = l } else if (l < e) e = l } return e - d }
	const SPOT = rgb(0x9a5a24), PALE = rgb(0xe6c88e), col = H.fine ? (x, y, z) => cell(x, y, z) > 0.2 ? SPOT : PALE : 0xbd8b4e, k = H.fine ? 6 : 2
	H.sweep([[0, 1.02, -0.42, 0.04, 0.05], [0, 1.05, -0.34, 0.14, 0.16], [0, 1.08, -0.1, 0.17, 0.2], [0, 1.15, 0.16, 0.16, 0.22], [0, 1.2, 0.32, 0.06, 0.1]], col, 18, k); H.sweep([[0, 1.22, 0.16, 0.11, 0.16], [0, 1.55, 0.3, 0.075, 0.095], [0, 1.88, 0.4, 0.056, 0.066], [0, 2.02, 0.44, 0.05, 0.05]], col, 14, k)
	H.sweep([[0, 2.07, 0.38, 0.04, 0.04], [0, 2.07, 0.46, 0.062, 0.066], [0, 2.02, 0.58, 0.042, 0.045], [0, 1.99, 0.67, 0.036, 0.034], [0, 1.985, 0.7, 0.012, 0.012]], 0xd9b478, 10); for (const s of [-1, 1]) { H.sweep([[s * 0.03, 2.11, 0.43, 0.012, 0.012], [s * 0.04, 2.23, 0.41, 0.012, 0.012], [s * 0.04, 2.26, 0.41, 0.02, 0.02]], 0x5a3318, 6, 1); H.sweep([[s * 0.05, 2.09, 0.41, 0.012, 0.025], [s * 0.15, 2.12, 0.38, 0.004, 0.008]], 0xd9b478, 6, 1) }
	legs(H, col, 0x3a2718, [[-0.1, [[1.05, 0.2, 0.065, 0.08], [0.6, 0.23, 0.042, 0.046], [0.12, 0.24, 0.034, 0.036]]], [0.1, [[1.05, 0.2, 0.065, 0.08], [0.6, 0.15, 0.042, 0.046], [0.12, 0.12, 0.034, 0.036]]], [-0.1, [[1, -0.28, 0.07, 0.1], [0.6, -0.33, 0.042, 0.05], [0.12, -0.29, 0.034, 0.036]]], [0.1, [[1, -0.28, 0.07, 0.1], [0.6, -0.27, 0.042, 0.05], [0.12, -0.2, 0.034, 0.036]]]])
	H.sweep([[0, 1.05, -0.24, 0.175, 0.2], [0, 1.08, -0.1, 0.182, 0.212], [0, 1.11, 0.06, 0.178, 0.22]], 0x2f6170, 14); H.sweep([[0, 1.3, -0.17, 0.1, 0.03], [0, 1.29, -0.05, 0.11, 0.03], [0, 1.34, 0.05, 0.04, 0.03]], 0x5b2f1d, 10)
}
export function pig(H) {
	const SKIN = 0xe3a58e, BOW = 0xc65a3c
	H.sweep([[0, 0.86, -0.5, 0.05, 0.06], [0, 0.87, -0.42, 0.2, 0.22], [0, 0.84, -0.15, 0.25, 0.27], [0, 0.84, 0.15, 0.24, 0.26], [0, 0.88, 0.36, 0.17, 0.19], [0, 0.88, 0.52, 0.11, 0.12], [0, 0.85, 0.6, 0.072, 0.075], [0, 0.85, 0.66, 0.07, 0.072]], SKIN, 16)
	for (const s of [-1, 1]) { H.sweep([[s * 0.1, 1.02, 0.34, 0.05, 0.02], [s * 0.17, 1.05, 0.44, 0.06, 0.018], [s * 0.19, 0.92, 0.52, 0.01, 0.006]], 0xd98f7a, 7); if (H.fine) H.sweep([[s * 0.1, 0.95, 0.5, 0.013, 0.013], [s * 0.115, 0.95, 0.51, 0.005, 0.005]], 0x140d0a, 6, 1) }
	legs(H, SKIN, 0x4a3028, [[-0.13, [[0.78, 0.25, 0.085, 0.1], [0.56, 0.35, 0.055, 0.06], [0.42, 0.32, 0.045, 0.048]]], [0.13, [[0.78, 0.25, 0.085, 0.1], [0.56, 0.3, 0.055, 0.06], [0.42, 0.25, 0.045, 0.048]]], [-0.14, [[0.78, -0.3, 0.1, 0.12], [0.56, -0.38, 0.058, 0.065], [0.42, -0.42, 0.045, 0.048]]], [0.14, [[0.78, -0.3, 0.1, 0.12], [0.56, -0.42, 0.058, 0.065], [0.42, -0.48, 0.045, 0.048]]]])
	H.sweep([[0, 0.845, -0.22, 0.26, 0.28], [0, 0.84, -0.02, 0.262, 0.282], [0, 0.84, 0.13, 0.25, 0.272]], 0x5f3a22, 16); H.sweep([[0, 0.87, 0.3, 0.2, 0.225], [0, 0.875, 0.35, 0.185, 0.205]], BOW, 14, 1)
	for (const s of [-1, 1]) H.sweep([[0, 1.1, 0.31, 0.02, 0.025], [s * 0.1, 1.17, 0.29, 0.03, 0.06], [s * 0.16, 1.13, 0.27, 0.01, 0.03]], BOW, 7); H.sweep([[0, 0.98, -0.5, 0.018, 0.018], [0.05, 1.05, -0.56, 0.016, 0.016], [0, 1.1, -0.55, 0.014, 0.014], [-0.03, 1.05, -0.6, 0.006, 0.006]], SKIN, 6)
}
// a round white tub with a bench in it, big enough for four
export function tub(H) {
	const WHITE = rgb(0xe8e2d2), GOLD = rgb(0xc2953f), net = (x, y, z, i, j) => H.fine && (i + j) % 4 === 0 ? GOLD : WHITE
	H.sweep([[0, 0.04, 0, 0.4, 0.4], [0, 0.1, 0, 0.42, 0.42], [0, 0.25, 0, 0.6, 0.6], [0, 0.5, 0, 0.74, 0.74], [0, 0.78, 0, 0.8, 0.8]], net, 32, 3); H.sweep([[0, 0.77, 0, 0.83, 0.83], [0, 0.83, 0, 0.83, 0.83]], 0xc2953f, 32, 1); H.sweep([[0, 0.8, 0, 0.74, 0.74], [0, 0.835, 0, 0.74, 0.74]], 0x6d2a22, 32, 1)
}
// a brass pole twisted like a rope
export const pole = (H, y0, y1, r = 0.034) => H.still(() => { const n = H.fine ? Math.round((y1 - y0) / 0.045) : 1, A = rgb(0xe0b75e), B = rgb(0x8f6424); H.sweep(Array.from({ length: n + 1 }, (_, i) => [0, y0 + (y1 - y0) * i / n, 0, r, r]), H.fine ? (x, y, z, i, j) => (i + j) % 4 < 2 ? A : B : 0xb98d41, 8, 1) })

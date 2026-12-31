// Builds a whole building in the round out of real shapes: walls with openings cut in them, mouldings carried round corners,
// turned columns, and what makes the shapes look like cut stone, cladding, wood, bronze and glass near the eye. The sun's shadows and the
// hollows come from closeShade.mjs. First used for the Supreme Court and the Flame Towers' podium.
import * as THREE from 'three'
import { closeShade, CLOSE_SUN, CLOSE_LIGHTS } from './closeShade.mjs?v=1'

// what a surface is: ASHLAR sawn blocks with thin joints; CUT one piece of stone; BANDED blocks with deep level joints; CLAD grey
// slabs laid in courses; WOOD; METAL; LEAF; PAVED; ROOF sheet; PLASTER; TURF
export const ASHLAR = 0, CUT = 1, BANDED = 2, CLAD = 3, WOOD = 4, METAL = 5, LEAF = 6, PAVED = 7, ROOF = 8, PLASTER = 9, TURF = 10

// root: puts the whole building in its place in the city; everything before it, floodlight too, is in the building's own metres
export function builder(fine = true, root = null) {
	const P = [], N = [], C = [], K = [], U = [], L = [], panes = [], c = new THREE.Color(), v = new THREE.Vector3(), stack = []
	const rn = root && new THREE.Matrix3().getNormalMatrix(root)
	let m = null, nm = null, kind = ASHLAR, rgb = [1, 1, 1], glow = null
	const G = {
		fine, panes, P, N, C, K, U, L,
		as(k, hex, light = 1) { kind = k; c.set(hex); rgb = [c.r * light, c.g * light, c.b * light]; return G },
		lit(f) { glow = f; return G }, // f(x, y, z, normal) -> [r, g, b] of the floodlight there; null: none
		at(mat, f) { stack.push([m, nm]); m = m ? m.clone().multiply(mat) : mat; nm = new THREE.Matrix3().getNormalMatrix(m); f(G); [m, nm] = stack.pop() },
		put(p, n, uv) {
			v.set(...p); if (m) v.applyMatrix4(m); const x = v.x, y = v.y, z = v.z; if (root) v.applyMatrix4(root); P.push(v.x, v.y, v.z); C.push(...rgb); K.push(kind); U.push(...uv)
			v.set(...n); if (nm) v.applyMatrix3(nm); v.normalize(); const g = glow ? glow(x, y, z, v) : null; if (g) L.push(...g); else L.push(0, 0, 0)
			if (rn) v.applyMatrix3(rn).normalize(); N.push(v.x, v.y, v.z)
		},
		// uv: metres along the surface; left out: read off the corners' own position
		tri(a, b, d, na, nb = na, nd = na, uv) { uv ||= [a, b, d].map(p => Math.abs(na[1]) > 0.75 ? [p[0], p[2]] : Math.abs(na[0]) > Math.abs(na[2]) ? [p[2], p[1]] : [p[0], p[1]]); G.put(a, na, uv[0]); G.put(b, nb, uv[1]); G.put(d, nd, uv[2]) },
		quad(a, b, d, e, na, nb = na, nd = na, ne = na, uv) { // turned so that it faces its normal
			const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], x = (u[1] * w[2] - u[2] * w[1]) * na[0] + (u[2] * w[0] - u[0] * w[2]) * na[1] + (u[0] * w[1] - u[1] * w[0]) * na[2]
			const q = uv || null
			if (x >= 0) { G.tri(a, b, d, na, nb, nd, q && [q[0], q[1], q[2]]); G.tri(a, d, e, na, nd, ne, q && [q[0], q[2], q[3]]) } else { G.tri(a, d, b, na, nd, nb, q && [q[0], q[2], q[1]]); G.tri(a, e, d, na, ne, nd, q && [q[0], q[3], q[2]]) }
		},
		// a flat four-sided face cut into pieces no longer than `s`, so that shade can vary over it
		face(a, b, d, e, s = 1.6) {
			if (!fine) s *= 5
			const l = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), i1 = Math.max(1, Math.ceil(Math.max(l(a, b), l(e, d)) / s)), j1 = Math.max(1, Math.ceil(Math.max(l(a, e), l(b, d)) / s))
			const u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => e[i] - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= q
			const at = (i, j) => { const s = i / i1, t = j / j1; return [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (e[k] * (1 - s) + d[k] * s) * t) }
			for (let i = 0; i < i1; i++) for (let j = 0; j < j1; j++) G.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), n)
		},
		box(x0, x1, y0, y1, z0, z1, skip = '') { // skip: letters of the sides nobody sees: l r t b f k(back)
			const f = (k, ...q) => { if (!skip.includes(k)) G.face(...q) }
			f('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); f('k', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
			f('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); f('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
			f('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); f('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
		},
		geo(g) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) { const q = j => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)], o = j => [n.getX(i + j), n.getY(i + j), n.getZ(i + j)]; G.tri(q(0), q(1), q(2), o(0), o(1), o(2)) } },
		// a moulding carried along a line in plan, S: [x, z], seen with its outside on the right as it goes; Q: its section from the
		// bottom up, [out, up]. Corners are mitred; an open line's ends are closed. y: its foot, a number or f(i) for a sloping one
		mould(S, y, Q, { closed = true, caps = true, step = 3 } = {}) {
			const n = S.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }, out = d => [-d[1], d[0]], Y = typeof y === 'function' ? y : () => y
			const J = S.map((p, i) => { const a = closed || i ? out(dir(S[(i + n - 1) % n], p)) : null, b = closed || i < n - 1 ? out(dir(p, S[(i + 1) % n])) : null; if (!a) return b; if (!b) return a; const k = 1 / Math.max(0.2, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k] })
			const W = normals(Q), at = (i, q) => [S[i][0] + J[i][0] * q[0], Y(i) + q[1], S[i][1] + J[i][1] * q[0]]
			for (let i = 0; i < (closed ? n : n - 1); i++) {
				const k = (i + 1) % n, o = out(dir(S[i], S[k])), l = Math.hypot(S[k][0] - S[i][0], S[k][1] - S[i][1]), t = Math.max(1, Math.ceil(l / (fine ? step : step * 6)))
				for (let j = 1; j < Q.length; j++) {
					const [na, nb] = W[j - 1], A = [o[0] * na[0], na[1], o[1] * na[0]], B = [o[0] * nb[0], nb[1], o[1] * nb[0]], a0 = at(i, Q[j - 1]), a1 = at(k, Q[j - 1]), b0 = at(i, Q[j]), b1 = at(k, Q[j]), mix = (p, q, u) => p.map((x, e) => x + (q[e] - x) * u)
					for (let e = 0; e < t; e++) G.quad(mix(a0, a1, e / t), mix(a0, a1, (e + 1) / t), mix(b0, b1, (e + 1) / t), mix(b0, b1, e / t), A, A, B, B)
				}
			}
			if (!closed && caps) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const d = i ? dir(S[n - 2], S[n - 1]) : dir(S[0], S[1]), e = [d[0] * s, 0, d[1] * s]; for (let j = 1; j < Q.length; j++) G.quad(at(i, [0, Q[j - 1][1]]), at(i, Q[j - 1]), at(i, Q[j]), at(i, [0, Q[j][1]]), e) }
		},
		// turned round an upright axis: Q [radius, height]
		turn(x, z, Q, n = 24, y = 0, a0 = 0, a1 = Math.PI * 2) {
			if (!fine) n = Math.max(6, Math.round(n / 2.5)); const W = normals(Q); let s = 0
			for (let j = 1; j < Q.length; j++) { const [r0, h0] = Q[j - 1], [r1, h1] = Q[j], [na, nb] = W[j - 1], l = Math.hypot(r1 - r0, h1 - h0), R = Math.max(r0, r1); for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, p = (r, h, a) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], q = (w, a) => [Math.cos(a) * w[0], w[1], Math.sin(a) * w[0]]; G.quad(p(r0, h0, A), p(r0, h0, B), p(r1, h1, B), p(r1, h1, A), q(na, A), q(na, B), q(nb, B), q(nb, A), [[A * R, s], [B * R, s], [B * R, s + l], [A * R, s + l]]) } s += l }
		},
		// a wall in the plane z = 0 of the present place, x0..x1, y0..y1, with openings [x0, x1, y0, y1] cut in it, their sides `deep` back
		wall(x0, x1, y0, y1, holes = [], deep = 0.35, s = 1.6) {
			const uniq = a => a.filter(v => v >= -1e9).sort((p, q) => p - q).filter((v, i, A) => !i || v - A[i - 1] > 1e-4), H = holes.filter(h => h[1] > x0 && h[0] < x1), X = uniq([x0, x1, ...H.flatMap(h => [Math.max(x0, h[0]), Math.min(x1, h[1])])]), Y = uniq([y0, y1, ...H.flatMap(h => [Math.max(y0, h[2]), Math.min(y1, h[3])])])
			for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const a = (X[i] + X[i - 1]) / 2, b = (Y[j] + Y[j - 1]) / 2; if (!H.some(h => a > h[0] && a < h[1] && b > h[2] && b < h[3])) G.face([X[i - 1], Y[j - 1], 0], [X[i], Y[j - 1], 0], [X[i], Y[j], 0], [X[i - 1], Y[j], 0], s) }
			for (const [a, b, e, f] of H) { G.face([a, e, 0], [a, e, -deep], [a, f, -deep], [a, f, 0]); G.face([b, e, -deep], [b, e, 0], [b, f, 0], [b, f, -deep]); G.face([a, e, 0], [b, e, 0], [b, e, -deep], [a, e, -deep]); G.face([a, f, -deep], [b, f, -deep], [b, f, 0], [a, f, 0]) }
		},
		// a raised frame round a rectangle in the plane z: Q [away from it, out]
		frame(x0, x1, y0, y1, Q, z = 0) {
			const W = normals(Q)
			for (let j = 1; j < Q.length; j++) { const [a, za] = Q[j - 1], [b, zb] = Q[j], [na, nb] = W[j - 1], f = (p, q, r, s, u) => G.quad(p, q, r, s, [u[0] * na[0], u[1] * na[0], na[1]], undefined, [u[0] * nb[0], u[1] * nb[0], nb[1]], [u[0] * nb[0], u[1] * nb[0], nb[1]])
				for (const [x, s] of [[x0, -1], [x1, 1]]) f([x + s * a, y0 - a, z + za], [x + s * a, y1 + a, z + za], [x + s * b, y1 + b, z + zb], [x + s * b, y0 - b, z + zb], [s, 0]); for (const [y, s] of [[y0, -1], [y1, 1]]) f([x0 - a, y + s * a, z + za], [x1 + a, y + s * a, z + za], [x1 + b, y + s * b, z + zb], [x0 - b, y + s * b, z + zb], [0, s]) }
		},
		// a bar from p to q, w wide across and standing d out along n
		strut(p, q, w, d, n) {
			const a = [0, 1, 2].map(i => q[i] - p[i]), l = Math.hypot(...a) || 1, s = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]].map(v => v / l), at = (o, i, j) => o.map((v, k) => v + s[k] * i * w / 2 + n[k] * j * d)
			G.quad(at(p, -1, 1), at(p, 1, 1), at(q, 1, 1), at(q, -1, 1), n); for (const i of [-1, 1]) G.quad(at(p, i, 0), at(p, i, 1), at(q, i, 1), at(q, i, 0), s.map(v => v * i))
		},
		// a smooth surface through points f(u, v), u and v 0..1; out: which side is the outside
		loft(f, nu, nv, out = 1) {
			if (!fine) { nu = Math.max(2, Math.ceil(nu / 3)); nv = Math.max(2, Math.ceil(nv / 3)) }
			const e = 1e-3, N = (u, v) => { const a = f(Math.max(0, u - e), v), b = f(Math.min(1, u + e), v), c = f(u, Math.max(0, v - e)), d = f(u, Math.min(1, v + e)), p = [0, 1, 2].map(i => b[i] - a[i]), q = [0, 1, 2].map(i => d[i] - c[i]), n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n); return l ? n.map(v => v / l * out) : [0, 1, 0] }
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]); G.quad(...q.map(p => f(...p)), ...q.map(p => N(...p))) }
		},
		// a four-sided face a b (foot) c d (top), out: its outward normal's rough direction, with openings: four corners in shares of the face
		// from the lower left round. tilt: how far its courses lean. Gives back at(s, t, in) -> the point, and the normal
		slab(a, b, c, d, out, holes = [], { deep = 0.5, tilt = 0, s = 1.5 } = {}) {
			const P = (u, v) => [0, 1, 2].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v), cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], sub = (p, q) => p.map((v, i) => v - q[i]), len = p => Math.hypot(...p)
			let n = cross(sub(P(1, 0.5), P(0, 0.5)), sub(P(0.5, 1), P(0.5, 0))); const l = len(n) || 1; n = n.map(v => v / l); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(v => -v)
			const W = len(sub(P(1, 0.5), P(0, 0.5))), H = len(sub(P(0.5, 1), P(0.5, 0))), nu = Math.max(1, Math.ceil(W / (fine ? s : 8))), nv = Math.max(1, Math.ceil(H / (fine ? s : 8))), co = Math.cos(tilt), si = Math.sin(tilt), uv = ([u, v]) => [(u * W) * co + v * H * si + a[0], v * H * co - u * W * si + a[2]], tri = (p, q, r) => { const [A, B, C] = [p, q, r].map(x => P(...x)), k = cross(sub(B, A), sub(C, A)); if (k[0] * n[0] + k[1] * n[1] + k[2] * n[2] > 0) G.tri(A, B, C, n, n, n, [p, q, r].map(uv)); else G.tri(A, C, B, n, n, n, [p, r, q].map(uv)) }
			const area = h => h.reduce((t, p, i) => { const q = h[(i + 1) % h.length]; return t + p[0] * q[1] - q[0] * p[1] }, 0), half = (Q, p, q, sign) => { const side = r => ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) * sign, R = []; Q.forEach((r, i) => { const t = Q[(i + 1) % Q.length], x = side(r), y = side(t); if (x >= 0) R.push(r); if ((x > 1e-9 && y < -1e-9) || (x < -1e-9 && y > 1e-9)) { const k = x / (x - y); R.push([r[0] + (t[0] - r[0]) * k, r[1] + (t[1] - r[1]) * k]) } }); return R.length > 2 && Math.abs(area(R)) > 1e-9 ? R : null }
			const cut = holes.map(h => area(h) > 0 ? h : [...h].reverse())
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let L = [[[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => [u / nu, v / nv])]; for (const h of cut) L = L.flatMap(Q => { const keep = []; let rest = Q; for (let e = 0; e < h.length && rest; e++) { const o = half(rest, h[e], h[(e + 1) % h.length], -1); if (o) keep.push(o); rest = half(rest, h[e], h[(e + 1) % h.length], 1) } return rest ? keep : [Q] }); for (const Q of L) for (let q = 1; q + 1 < Q.length; q++) tri(Q[0], Q[q], Q[q + 1]) }
			const at = (u, v, k = 0) => P(u, v).map((x, i) => x - n[i] * k)
			for (const h of cut) { const m = at(...[0, 1].map(i => h.reduce((t, p) => t + p[i] / h.length, 0))); h.forEach((p, i) => { const q = h[(i + 1) % h.length], A = at(...p), B = at(...q), e = sub(B, A); let w = cross(e, n); const k = len(w) || 1; w = w.map(v => v / k); if ((m[0] - A[0]) * w[0] + (m[1] - A[1]) * w[1] + (m[2] - A[2]) * w[2] < 0) w = w.map(v => -v); const t = G.fine ? Math.max(1, Math.ceil(len(e) / 2)) : 1; for (let j = 0; j < t; j++) { const f = k => at(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k), g = k => at(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, deep); G.quad(f(j / t), f((j + 1) / t), g((j + 1) / t), g(j / t), w) } }) }
			return { at, n, W, H }
		},
		// a pane of glass, its corners from the lower left round; o: at, size: its place in the window and the window's size; seed;
		// veil: 0..1 how often curtained; light: how much daylight the room has, 1 for a common one; water: a pool instead, lit from inside at night; clear: glass one sees through (a balustrade, a canopy)
		pane(a, b, d, e, o = {}) { const q = p => { v.set(...p); if (m) v.applyMatrix4(m); if (root) v.applyMatrix4(root); return [v.x, v.y, v.z] }; panes.push([[a, b, d, e].map(q), o]) },
	}
	return G
}
// a section's normals, rounded over where it bends gently: for each piece, at its two ends
function normals(P) {
	const n = P.slice(1).map((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L] })
	const mix = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < 0.72) return a; const L = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / L, (a[1] + b[1]) / L] }
	return n.map((v, i) => [mix(v, n[i - 1]), mix(v, n[i + 1])])
}
export const curve = (x0, y0, x1, y1, s, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return s > 0 ? [x0 + (x1 - x0) * Math.sin(a), y0 + (y1 - y0) * (1 - Math.cos(a))] : [x0 + (x1 - x0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)] })
export const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
export const facing = (x, y, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z) // a frame whose z looks out along the angle a
export const tube = (P, r, n = 12, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, k)

// stone's grain, once, tiling over 1.6 m: height (r), tone (g), pits (b), broad blotches (a)
let grainTex = null
export function grain() {
	if (grainTex) return grainTex
	const n = 512, h = new Float32Array(n * n), tone = new Float32Array(n * n), blot = new Float32Array(n * n), H = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v) }
	const add = (to, cells, amp, s) => { const L = Float32Array.from({ length: cells * cells }, (_, i) => H(i % cells, Math.floor(i / cells), s)); for (let y = 0; y < n; y++) { const fy = y / n * cells, j = Math.floor(fy), v = fy - j, sv = v * v * (3 - 2 * v), r0 = j * cells, r1 = (j + 1) % cells * cells; for (let x = 0; x < n; x++) { const fx = x / n * cells, i = Math.floor(fx), u = fx - i, su = u * u * (3 - 2 * u), i1 = (i + 1) % cells, a = L[r0 + i] + (L[r0 + i1] - L[r0 + i]) * su, b = L[r1 + i] + (L[r1 + i1] - L[r1 + i]) * su; to[y * n + x] += amp * (a + (b - a) * sv) } } }
	add(h, 200, 0.45, 1); add(h, 90, 0.35, 2); add(h, 31, 0.2, 3); add(tone, 7, 0.45, 4); add(tone, 23, 0.33, 5); add(tone, 128, 0.22, 6); add(blot, 3, 0.55, 7); add(blot, 9, 0.3, 8); add(blot, 27, 0.15, 9)
	const pit = new Float32Array(n * n); for (let i = 0; i < 1300; i++) { const cx = H(i, 1, 9) * n, cy = H(i, 2, 9) * n, rx = 1.2 + 3.2 * H(i, 3, 9) ** 3, ry = rx * (0.4 + 0.5 * H(i, 4, 9)); for (let y = Math.floor(-ry - 1); y <= ry + 1; y++) for (let x = Math.floor(-rx - 1); x <= rx + 1; x++) { const d = 1 - Math.hypot(x / rx, y / ry); if (d > 0) { const k = (Math.floor(cy + y) + n) % n * n + (Math.floor(cx + x) + n) % n; pit[k] = Math.max(pit[k], Math.min(1, d * 1.6)) } } }
	const D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) D.set([h[i], tone[i], pit[i], blot[i]].map(v => Math.max(0, Math.min(255, v * 255))), i * 4)
	const t = grainTex = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
	return t
}

// ---------- what stands about a building ----------
const chance = s => i => { const v = Math.sin(s * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v) }
export function cypress(G, x, z, h, seed, y0 = 0) { // a clipped cone of green: sprays laid close over a dark body
	const R = chance(seed), r = h * 0.3; G.as(LEAF, 0x1d2b17); G.turn(x, z, [[0.02, 0.1], [r * 0.8, 0.22], [r * 0.86, 0.5], [r * 0.45, h * 0.6], [0.02, h * 0.97]], 12, y0)
	for (let i = 0; i < (G.fine ? 420 : 0); i++) { const u = 1 - Math.sqrt(1 - R(i) * 0.98), a = R(i + 500) * 2 * Math.PI, w = r * (1 - u) * (0.9 + 0.2 * R(i + 900)) * Math.min(1, 0.72 + u * 5), y = y0 + 0.15 + u * h * 0.98, l = 0.17 + 0.12 * R(i + 300), p = [x + Math.cos(a) * w, y, z + Math.sin(a) * w], t = [-Math.sin(a), 0, Math.cos(a)], q = 0.05 + 0.04 * R(i + 70); G.as(LEAF, [0x35522a, 0x2b4623, 0x42622f, 0x3a5a33][i % 4], 0.75 + 0.55 * R(i + 40)); G.tri([p[0] - t[0] * q, p[1], p[2] - t[2] * q], [p[0] + t[0] * q, p[1], p[2] + t[2] * q], [p[0] + Math.cos(a) * 0.07, p[1] + l, p[2] + Math.sin(a) * 0.07], [Math.cos(a), 0.35, Math.sin(a)]) }
}
export function foliage(G, x, y, z, rx, ry, seed, n = 500, size = 0.22, tones = [0x5c7440, 0x4b6434, 0x6b8249, 0x55703f]) { // a crown or a bush of single leaves round a dark heart
	const R = chance(seed); G.as(LEAF, 0x26331b); G.geo(new THREE.IcosahedronGeometry(1, G.fine ? 1 : 0).scale(rx * 0.72, ry * 0.72, rx * 0.72).translate(x, y, z)); if (!G.fine) { G.as(LEAF, tones[0]); G.geo(new THREE.IcosahedronGeometry(1, 1).scale(rx, ry, rx).translate(x, y, z)); return }
	for (let i = 0; i < n; i++) { const v = 1 - 1.7 * R(i), a = R(i + 700) * 2 * Math.PI, s = Math.sqrt(Math.max(0, 1 - v * v)), k = 0.72 + 0.34 * R(i + 1500), o = [Math.cos(a) * s, v, Math.sin(a) * s], p = [x + o[0] * rx * k, y + o[1] * ry * k, z + o[2] * rx * k], b = R(i + 2100) * 6.28, d = [Math.cos(b), R(i + 2600) - 0.6, Math.sin(b)], e = [-Math.sin(b), 0.3, Math.cos(b)], q = size * (0.6 + 0.8 * R(i + 3100)); G.as(LEAF, tones[i % 4], 0.7 + 0.6 * R(i + 40)); const N = [o[0], o[1] + 0.35, o[2]]; const A = p.map((c, j) => c + d[j] * q), B = p.map((c, j) => c + e[j] * q * 0.45), C = p.map((c, j) => c - e[j] * q * 0.45); G.tri(p, A, B, N); G.tri(p, C, A, N); G.tri(p, B, A, N); G.tri(p, A, C, N) }
}
export function tree(G, x, z, y, h, seed) { const R = chance(seed), r = h * 0.3, top = y + h * 0.42; G.as(WOOD, 0x6a5a48); G.geo(tube([[x, y - 0.1, z], [x + 0.1 * R(1), y + h * 0.2, z], [x + 0.2 * (R(2) - 0.5), top + 0.5, z + 0.2 * (R(3) - 0.5)]], h * 0.02, 6, 7)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(i + 9), c = [x + Math.cos(a) * r * 0.5, top + h * (0.2 + 0.1 * R(i + 4)), z + Math.sin(a) * r * 0.5]; G.as(WOOD, 0x6a5a48); G.geo(tube([[x, top - 0.2, z], [(x + c[0]) / 2, top + h * 0.06, (z + c[2]) / 2], c], h * 0.011, 4, 5)); foliage(G, ...c, r * 0.66, r * 0.56, seed + i * 3.3, 260) } }

function solidMaterial(uNight, shade, bounce = 0) {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 })
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { uNight, bkGrain: { value: grain() } }, shade?.uniforms)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; attribute vec2 aU; attribute vec4 aGlow; varying vec2 bkU; varying float bkK; varying vec3 bkGlow; varying vec3 csN;' + (shade ? 'attribute float aSky; varying vec3 csP;' : '') + ' varying float bkSkyV;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nbkU = aU; bkK = floor(aK.x * 255.0 + 0.5); bkGlow = aGlow.rgb; csN = normal; bkSkyV = ' + (shade ? `mix(${bounce.toFixed(3)}, 1.0, aSky); csP = position;` : '1.0;'))
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			uniform sampler2D bkGrain; uniform float uNight; varying vec2 bkU; varying float bkK, bkSkyV; varying vec3 bkGlow, csN; ${shade ? CLOSE_SUN : ''}
			#define bkSky clamp(bkSkyV, 0.0, 1.0)
			float bkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			bool bkIs(float k) { return abs(bkK - k) < 0.5; }
			// which block a place belongs to (xy), how far it is from the block's edge in metres (z)
			vec3 bkBlock(vec2 q) {
				float c = 0.42, len = 0.92, shift = 0.5;
				if (bkIs(${BANDED}.0)) { c = 0.56; len = 1.35; } else if (bkIs(${CLAD}.0)) { c = 0.62; len = 1.5; shift = 0.37; } else if (bkIs(${PAVED}.0)) { c = 0.6; len = 0.9; } else if (bkIs(${ROOF}.0)) { c = 6.0; len = 0.55; shift = 0.0; }
				float row = floor(q.y / c), u = q.x / len + shift * row + (bkIs(${ASHLAR}.0) ? 0.24 * bkHash(vec2(row, 3.0)) : 0.0), id = floor(u);
				vec2 d = vec2(min(fract(u), 1.0 - fract(u)) * len, min(fract(q.y / c), 1.0 - fract(q.y / c)) * c); if (bkIs(${BANDED}.0)) d.x = 1.0;
				return vec3(id, row, min(d.x, d.y));
			}
			bool bkLaid() { return bkK < 3.5 && !bkIs(${CUT}.0) || bkIs(${PAVED}.0) || bkIs(${ROOF}.0); }
			float bkHeight(vec2 q) { // metres
				vec4 g = texture2D(bkGrain, q / 1.6); float h = bkK < 3.5 || bkIs(${PAVED}.0) ? (g.r - 0.5) * (bkIs(${CLAD}.0) ? 0.0022 : 0.0032) - g.b * 0.0035 : bkIs(${WOOD}.0) ? texture2D(bkGrain, q * vec2(1.6, 0.09)).r * 0.0012 : (g.r - 0.5) * 0.0008;
				if (bkLaid()) { float w = bkIs(${BANDED}.0) ? 0.035 : bkIs(${CLAD}.0) ? 0.011 : bkIs(${ROOF}.0) ? 0.03 : 0.007; h -= (1.0 - smoothstep(0.0, w, bkBlock(q).z)) * (bkIs(${BANDED}.0) ? 0.03 : bkIs(${ROOF}.0) ? -0.03 : 0.009); }
				return h;
			}
			vec3 bkBlk = vec3(0.0); float bkNear = 1.0, bkRough = 0.9;`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{
				vec2 q = bkU, fw = fwidth(q); float px = max(fw.x, fw.y) + 1e-5; vec4 g = texture2D(bkGrain, q / 1.6), g2 = texture2D(bkGrain, q / 7.3 + 0.31), g3 = texture2D(bkGrain, q / 29.0 + 0.7);
				bkNear = clamp(1.3 - px / 0.03, 0.0, 1.0); float stone = bkK < 3.5 || bkIs(${PAVED}.0) ? 1.0 : 0.0;
				if (bkLaid()) {
					bkBlk = bkBlock(q); float a = bkHash(bkBlk.xy), b = bkHash(bkBlk.yx + 7.0), far = clamp(1.5 - px / 0.35, 0.0, 1.0);
					float w = bkIs(${BANDED}.0) ? 0.03 : bkIs(${CLAD}.0) ? 0.009 : bkIs(${ROOF}.0) ? 0.02 : 0.005, j = (1.0 - smoothstep(w, w + max(px, 0.004), bkBlk.z)) * clamp(2.2 * w / px, 0.0, 1.0);
					vec3 tone = bkIs(${CLAD}.0) ? vec3(0.86 + 0.24 * a) * mix(vec3(1.0, 0.985, 0.95), vec3(0.965, 1.0, 1.01), b) : (0.9 + 0.17 * a) * mix(vec3(1.05, 0.985, 0.9), vec3(1.0, 0.99, 0.985), b);
					diffuseColor.rgb *= mix(vec3(0.985), tone, far) * (1.0 - (bkIs(${ROOF}.0) ? 0.2 : 0.52) * j);
				}
				if (bkIs(${CUT}.0)) diffuseColor.rgb *= vec3(0.985, 0.955, 0.9);
				diffuseColor.rgb *= mix(1.0, (0.86 + 0.3 * g.g) * (1.0 - 0.2 * g.b) * (0.88 + 0.25 * g2.a) * (0.92 + 0.17 * g3.a), stone);
				if (bkIs(${WOOD}.0)) { float r = texture2D(bkGrain, q * vec2(2.3, 0.12)).g; diffuseColor.rgb *= 0.65 + 0.7 * r; bkRough = 0.42; }
				else if (bkIs(${METAL}.0)) { diffuseColor.rgb *= 0.85 + 0.3 * g.g; bkRough = 0.4; }
				else if (bkIs(${LEAF}.0) || bkIs(${TURF}.0)) { diffuseColor.rgb *= bkIs(${TURF}.0) ? (0.55 + 0.5 * g.r + 0.45 * g2.g) : 1.0; bkRough = 0.95; }
				else bkRough = bkIs(${CLAD}.0) ? 0.5 + 0.28 * g.g : 0.8 + 0.15 * g.g;
				// rain leaves dirt where it runs and in the hollows; weather lightens what stands free
				float up = csN.y, run = texture2D(bkGrain, vec2(q.x / 2.1, q.y / 26.0)).a * texture2D(bkGrain, vec2(q.x / 0.7, q.y / 17.0) + 0.4).g;
				float dirt = stone * clamp(0.75 * smoothstep(0.62, 0.12, bkSky) * (0.45 + g2.a) + 0.55 * smoothstep(0.24, 0.5, run) * step(abs(up), 0.4) + 0.32 * step(0.7, up) * (bkIs(${PAVED}.0) ? 0.3 : 1.0), 0.0, 0.8);
				diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.455, 0.41), dirt * (bkIs(${CLAD}.0) ? 0.45 : 0.62));
			}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = bkRough;')
			.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nif (bkIs(${METAL}.0)) metalnessFactor = 0.55;`)
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			if (bkNear > 0.01) { // the grain and the joints tilt the light
				vec2 du = dFdx(bkU), dv = dFdy(bkU); float h = bkHeight(bkU); vec2 dh = vec2(bkHeight(bkU + du) - h, bkHeight(bkU + dv) - h) * bkNear;
				vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
				vec3 bent = abs(det) * normal - grad; float size = length(bent); if (size > 1e-12) normal = bent / size;
				if (bkLaid()) normal = normalize(normal + (vec3(bkHash(bkBlk.xy + 3.0), bkHash(bkBlk.xy + 5.0), bkHash(bkBlk.xy + 9.0)) - 0.5) * (bkIs(${CLAD}.0) ? 0.05 : 0.025)); // no two laid quite true
			}`)
			.replace('#include <lights_fragment_begin>', shade ? CLOSE_LIGHTS : '#include <lights_fragment_begin>')
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			{ float o = 0.12 + 0.88 * pow(bkSky, 1.25); reflectedLight.indirectDiffuse *= o * mix(vec3(1.06, 0.98, 0.88), vec3(1.0), bkSky); reflectedLight.indirectSpecular *= o * o; }`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * bkGlow * uNight * 2.4 * (0.35 + 0.65 * bkSky);')
	}
	mat.customProgramCacheKey = () => 'buildkit-solid' + (shade ? 1 + bounce : 0)
	return mat
}

// glass with rooms behind it. warm: how many of the rooms are lit at night, 0..1
function glassMaterial(uNight, shade, { tint = 0x0c1114, warm = 0.5 } = {}) {
	const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.05, metalness: 0, envMapIntensity: 1.25 })
	mat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { uNight, bgWarm: { value: warm } }, shade?.uniforms)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; attribute vec4 aS; attribute vec3 aT; varying vec4 bgW; varying vec4 bgS; varying vec3 bgV; varying vec3 bgT; varying vec3 csN;' + (shade ? 'attribute float aSky; varying vec3 csP;' : '') + ' varying float bkSkyV;')
			.replace('#include <begin_vertex>', '#include <begin_vertex>\nbgW = aW; bgS = aS; bgT = aT; csN = normal; bkSkyV = ' + (shade ? 'aSky; csP = position;' : '1.0;'))
			.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nbgV = transpose(mat3(viewMatrix)) * mvPosition.xyz;') // from the eye, the terrain's lift included
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			#define bkSky clamp(bkSkyV, 0.0, 1.0)
			uniform float uNight, bgWarm; varying vec4 bgW, bgS; varying vec3 bgV, bgT, csN; varying float bkSkyV;
			${shade ? CLOSE_SUN : ''} vec3 bgRoom = vec3(0.0);`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{ // bgW: place in the window and its size, metres; bgS: seed, how curtained, water, how light the room is by day. A curtain hangs close behind, the room's walls and ceiling further in
				vec3 N = normalize(csN), X = normalize(bgT), Y = cross(N, X), V = normalize(bgV), v = vec3(dot(V, X), dot(V, Y), -dot(V, N)); v.z = max(v.z, 0.06); v.xy += step(abs(v.xy), vec2(1e-3)) * 2e-3;
				vec2 p = bgW.xy, s = bgW.zw; float r = fract(bgS.x * 7.548), r2 = fract(bgS.x * 31.7), deep = 4.5;
				vec2 wall = (mix(vec2(-1.4, -0.4), s + vec2(1.4, 0.7), step(0.0, v.xy)) - p) / v.xy; float t = min(deep / v.z, min(wall.x, wall.y)); vec3 h = vec3(p, 0.0) + v * t; bool flat_ = wall.y <= min(wall.x, deep / v.z), back = deep / v.z < min(wall.x, wall.y);
				vec3 room = mix(vec3(0.46, 0.4, 0.32), vec3(0.36, 0.37, 0.36), r2) * (1.0 - 0.12 * t * v.z); if (flat_) room = v.y > 0.0 ? vec3(0.62) : vec3(0.24, 0.17, 0.11);
				if (back) { float w = floor(h.x * 1.1 + r * 9.0), top = 0.7 + 1.5 * fract(sin(w * 12.9 + r2 * 40.0) * 437.5); room *= h.y < top ? 0.35 + 0.35 * fract(sin(w * 7.7) * 91.3) : 1.0; } // what stands along the back wall
				room *= 1.15 - 0.09 * h.z; float lamp = flat_ && v.y > 0.0 ? 1.0 - smoothstep(0.1, 0.16, length(vec2(h.x - s.x * 0.5, mod(h.z, 1.8) - 0.9)) - 0.12) : 0.0;
				vec2 c = p + v.xy / v.z * 0.16; float cloth = step(r, bgS.y) * (r2 < 0.55 ? 1.0 : smoothstep(0.0, 0.04, abs(c.x / s.x - 0.5) - 0.14 - 0.2 * r)), fold = 0.74 + 0.26 * sin(c.x * 40.0 + 3.0 * sin(c.x * 6.0 + bgS.x * 40.0));
				float on = step(fract(bgS.x * 53.1), bgWarm) * uNight; vec3 warmth = mix(vec3(1.0), vec3(1.0, 0.82, 0.6), on);
				bgRoom = mix(room * (0.05 * bgS.w + (0.8 - 0.05 * bgS.w) * on) + lamp * on * 2.0, vec3(0.7, 0.67, 0.6) * fold * (0.16 + 0.5 * on), cloth * 0.86) * warmth * mix(0.25 + 0.75 * bkSky, 1.0, on) * mix(1.0, 0.12 + 0.88 * on, uNight);
				if (bgS.z > 0.5) bgRoom = mix(vec3(0.03, 0.17, 0.19), vec3(0.04, 0.42, 0.55), uNight) * (0.8 + 0.2 * sin(bgW.x * 5.0 + 2.0 * sin(bgW.y * 3.1)) * sin(bgW.y * 6.0));
			}`)
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			normal = normalize(normal + (vec3(fract(bgS.x * 77.7), fract(bgS.x * 91.3), fract(bgS.x * 63.9)) - 0.5) * 0.022 + 0.006 * sin(bgW.yxy * 2.3 + bgS.x * 60.0) + step(0.5, bgS.z) * 0.02 * sin(bgW.xyx * vec3(7.1, 9.3, 5.7) + bgW.yxy * 3.0)); // no pane quite flat`)
			.replace('#include <lights_fragment_begin>', shade ? CLOSE_LIGHTS : '#include <lights_fragment_begin>')
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			{ // below the skyline the glass mirrors houses and trees, not sky
				vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz; float a = atan(R.z, R.x) * 9.0, roof = 0.09 + 0.09 * fract(sin(floor(a) * 12.9) * 4375.5) + 0.03 * sin(a * 3.1), sky = smoothstep(roof - 0.015, roof + 0.015, R.y), F = 0.045 + 0.955 * pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 5.0);
				vec3 town = (R.y < 0.0 ? vec3(0.17, 0.165, 0.155) : vec3(0.24, 0.21, 0.17) * (0.7 + 0.6 * step(0.45, fract(a * 7.0)) * step(0.4, fract(R.y * 60.0)))) * (ambientLightColor * 0.5 + 0.55 * (1.0 - uNight)); // a guess at what stands across
				reflectedLight.indirectSpecular = mix(town * F, reflectedLight.indirectSpecular, sky) * (0.3 + 0.7 * bkSky);
			}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bgRoom;')
	}
	mat.customProgramCacheKey = () => 'buildkit-glass' + (shade ? 1 : 0)
	return mat
}

const clearMaterial = ({ clear = 0x9fb9b0, dense = 0.24 } = {}) => new THREE.MeshStandardMaterial({ color: clear, roughness: 0.06, metalness: 0.1, transparent: true, opacity: dense, side: THREE.DoubleSide, depthWrite: false })
const bytes = (a, s, signed) => { const n = a.length / s, B = signed ? new Int8Array(n * 4) : new Uint8Array(n * 4), k = signed ? 127 : 255; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) B[i * 4 + j] = Math.round(Math.max(signed ? -1 : 0, Math.min(1, a[i * s + j])) * k); return new THREE.BufferAttribute(B, 4, true) }
// a builder's meshes: solid, glass, clear glass, whichever there are; userData.k: which (0, 1, 2)
function meshes(G) {
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.P, 3)); g.setAttribute('normal', bytes(G.N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(G.C, v => Math.round(Math.min(1, v) * 255)), 3, true)); g.setAttribute('aK', bytes(G.K.map(k => k / 255), 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(G.U, 2)); g.setAttribute('aGlow', bytes(G.L, 3))
	const out = [new THREE.Mesh(g)]; out[0].userData.k = 0
	for (const k of [1, 2]) {
		const panes = G.panes.filter(p => !!p[1].clear === (k === 2)); if (!panes.length) continue
		const P = [], N = [], W = [], S = [], X = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3()
		panes.forEach(([Q, o], i) => {
			a.set(...Q[1]).sub(b.set(...Q[0])); const w = a.length(); a.normalize(); b.set(...Q[3]).sub(n.set(...Q[0])); const h = b.length(); n.crossVectors(a, b).normalize(); const u = [[0, 0], [w, 0], [w, h], [0, h]], at = o.at || [0, 0], size = o.size || [w, h], seed = o.seed ?? (i * 0.6180339) % 1
			for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...Q[j]); N.push(n.x, n.y, n.z); W.push(u[j][0] + at[0], u[j][1] + at[1], ...size); S.push(seed, o.veil ?? 0.5, o.water ? 1 : 0, o.light ?? 1); X.push(a.x, a.y, a.z) }
		})
		const p = new THREE.BufferGeometry(); for (const [k, A, s] of [['position', P, 3], ['normal', N, 3], ['aW', W, 4], ['aS', S, 4], ['aT', X, 3]]) p.setAttribute(k, new THREE.Float32BufferAttribute(A, s))
		const m = new THREE.Mesh(p); m.userData.k = k; out.push(m)
	}
	return out
}

// draw(G): the building, in the coordinates of `matrix`. A simple version always stands there; the full one is built when the eye first
// comes within `near` metres and shown from there on inwards. small: the simple one only (phones, light mode).
// turns: it moves, so the shade worked out once for a building is left out. glass: { tint, warm } of rooms, { clear, dense } of what one sees through
// bounce: the light pale surfaces throw into each other's hollows, 0..1. also(): more geometry that throws shadows on it, in the page's coordinates
export function raise(draw, { matrix = null, uNight, small = false, near = 220, also = null, up = 0, bounce = 0, glass = {}, turns = false, px = 3072, name = 'building' }) {
	const make = fine => { const G = builder(fine, matrix); draw(G); return meshes(G) }
	const group = new THREE.Group(), far = make(false), mats = [solidMaterial(uNight, null), glassMaterial(uNight, null, glass), clearMaterial(glass)]; group.name = name
	far.forEach(m => { const k = m.userData.k; m.material = mats[k]; m.castShadow = k < 2; m.receiveShadow = true; m.name = name + '-far'; group.add(m) })
	if (small) return group
	const box = new THREE.Box3().setFromObject(far[0]), eye = new THREE.Vector3(); let full = null
	const build = () => {
		full = make(true); const shade = turns ? null : closeShade(full.filter(m => m.userData.k < 2), { also: also ? also() : [], px, up }), near = [solidMaterial(uNight, shade, bounce), glassMaterial(uNight, shade, glass), clearMaterial(glass)], base = far[0].geometry.attributes.aTBase?.array[0]
		full.forEach(m => {
			m.material = near[m.userData.k]; m.material.defines = { ...m.material.defines, ...far[0].material.defines }; m.name = name + '-near'; m.castShadow = m.userData.k === 0; m.receiveShadow = turns; m.visible = false
			if (base !== undefined) m.geometry.setAttribute('aTBase', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count).fill(base), 1))
			if (base !== undefined && far[0].geometry.boundingSphere) { m.geometry.boundingSphere = far[0].geometry.boundingSphere.clone(); m.geometry.boundingSphere.radius += 4 } // the terrain's lift is in it, else a building on a hill is culled
			m.customDepthMaterial = far[0].customDepthMaterial; m.customDistanceMaterial = far[0].customDistanceMaterial; group.add(m)
		})
		group.userData.triangles = full.reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0)
	}
	group.userData.update = (cam, zoom = 1) => { // called every frame (landmarks.mjs)
		const y = far[0].geometry.attributes.aTBase?.array[0] ?? 0; eye.copy(cam); eye.y -= y; const d = box.distanceToPoint(eye) * zoom
		if (!full) { if (d < near * 1.15) build(); return }
		const close = d < (full[0].visible ? near * 1.1 : near); if (close === full[0].visible) return
		for (const m of full) m.visible = close; for (const m of far) m.visible = !close
	}
	return group
}

// The parts a stone front in relief is put together from, first made for Nizami 50: frames, pediments, scrolled brackets,
// columns, iron balconies, window frames, coolers; and what makes them look like stone, iron and glass. A front is built
// on a flat strip (reliefKitCore.mjs) twice, fine and coarse, and bent round its corners at the end. The city's shadow map
// is far too coarse for a sill (1.8 m a pixel): the shader finds the sun's shadows, the hollows and the dirt from the
// strip's own relief.
import * as THREE from './three.mjs?v=1'
import { SKIN, Z0, ZR, Y0, YR, relief } from './reliefKitCore.mjs?v=2'
import { ask } from './farCells.mjs?v=1'

export const STONE = 0xd6bc94, TRIMS = 0xdfc9a5, BASE = 0xa9967a, IRON = 0x17181a, PVC = 0xe9e8e3, WOOD = 0x8a4a22, GREY = 0x3b3c40
export const WALL = 0, CARVED = 1, PAINTED = 2, GLOWING = 2.5, METAL = 3, LEAF = 4 // what a surface is made of

export function builder(strip, fine = true) { // triangles on a strip: position, normal, colour, what it is made of; fine: as seen from near by
	const pos = [], nor = [], col = [], kind = [], c = new THREE.Color(), v = new THREE.Vector3(), stack = []
	let m = null, nm = null, k = WALL, rgb = [1, 1, 1]
	const G = {
		pos, nor, col, kind, fine,
		as(kd, hex, light = 1) { hex = G.tint?.[hex] ?? hex; k = kd; c.set(hex); rgb = [c.r * light, c.g * light, c.b * light]; return G },
		at(mat, f) { stack.push([m, nm]); m = m ? m.clone().multiply(mat) : mat; nm = new THREE.Matrix3().getNormalMatrix(m); f(); [m, nm] = stack.pop() },
		tri(a, b, d, na, nb = na, nd = na) {
			for (const [p, n] of [[a, na], [b, nb], [d, nd]]) { v.set(...p); if (m) v.applyMatrix4(m); pos.push(v.x, v.y, v.z); v.set(...n); if (nm) v.applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(...rgb); kind.push(k) }
		},
		quad(a, b, d, e, na, nb = na, nd = na, ne = na) { // turned so that it faces its normal
			const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], x = (u[1] * w[2] - u[2] * w[1]) * na[0] + (u[2] * w[0] - u[0] * w[2]) * na[1] + (u[0] * w[1] - u[1] * w[0]) * na[2]
			if (x >= 0) { G.tri(a, b, d, na, nb, nd); G.tri(a, d, e, na, nd, ne) } else { G.tri(a, d, b, na, nd, nb); G.tri(a, e, d, na, ne, nd) }
		},
		geo(g) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i += 3) { const q = j => [P.getX(i + j), P.getY(i + j), P.getZ(i + j)], n = j => [N.getX(i + j), N.getY(i + j), N.getZ(i + j)]; G.tri(q(0), q(1), q(2), n(0), n(1), n(2)) } },
		// where a long thing must be cut so that it can follow the round corner
		cuts(x0, x1) { const X = [x0]; if (!m) for (const [a0, a1] of strip.ARCS) { const n0 = Math.max(x0, a0), n1 = Math.min(x1, a1); if (n1 > n0) { const n = Math.ceil((n1 - n0) / (fine ? 0.16 : 0.45)); for (let i = 0; i <= n; i++) { const x = n0 + (n1 - n0) * i / n; if (x > X.at(-1) + 1e-4 && x < x1 - 1e-4) X.push(x) } } } X.push(x1); return X },
		box(x0, x1, y0, y1, z0, z1) {
			const X = G.cuts(x0, x1)
			for (let i = 1; i < X.length; i++) { const a = X[i - 1], b = X[i]; G.quad([a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1], [0, 0, 1]); G.quad([a, y1, z0], [b, y1, z0], [b, y1, z1], [a, y1, z1], [0, 1, 0]); G.quad([a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1], [0, -1, 0]) }
			G.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); G.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0])
		},
		// a moulding along the wall: P its section from the bottom up, [out, up]; its ends turn back to the wall
		mould(x0, x1, y, P, back = true, z = SKIN) {
			const X = G.cuts(x0, x1), N = normals(P)
			for (let j = 1; j < P.length; j++) {
				const [a, b] = [P[j - 1], P[j]], [na, nb] = N[j - 1], A = [0, na[1], na[0]], B = [0, nb[1], nb[0]], e = back ? 1 : 0
				for (let i = 1; i < X.length; i++) { const l = X[i - 1], r = X[i], L = i === 1 ? e : 0, Q = i === X.length - 1 ? e : 0; G.quad([l - L * a[0], y + a[1], z + a[0]], [r + Q * a[0], y + a[1], z + a[0]], [r + Q * b[0], y + b[1], z + b[0]], [l - L * b[0], y + b[1], z + b[0]], A, A, B, B) }
				if (back) for (const [x, s] of [[x0, -1], [x1, 1]]) G.quad([x + s * a[0], y + a[1], z - 0.02], [x + s * a[0], y + a[1], z + a[0]], [x + s * b[0], y + b[1], z + b[0]], [x + s * b[0], y + b[1], z - 0.02], [s * na[0], na[1], 0], undefined, [s * nb[0], nb[1], 0], [s * nb[0], nb[1], 0])
			}
		},
		// a frame round an opening, P: [away from it, out]; open: none along the bottom
		frame(x0, x1, y0, y1, P, open = true, z = SKIN) {
			const N = normals(P)
			for (let j = 1; j < P.length; j++) {
				const [a, za] = P[j - 1], [b, zb] = P[j], [na, nb] = N[j - 1], X = G.cuts(x0, x1)
				const f = (p, q, r, s, u) => G.quad(p, q, r, s, [u[0] * na[0], u[1] * na[0], na[1]], undefined, [u[0] * nb[0], u[1] * nb[0], nb[1]], [u[0] * nb[0], u[1] * nb[0], nb[1]])
				const lo = o => open ? y0 : y0 - o
				for (const [x, s] of [[x0, -1], [x1, 1]]) f([x + s * a, lo(a), z + za], [x + s * a, y1 + a, z + za], [x + s * b, y1 + b, z + zb], [x + s * b, lo(b), z + zb], [s, 0])
				for (const [y, s] of open ? [[y1, 1]] : [[y1, 1], [y0, -1]]) for (let i = 1; i < X.length; i++) { const l = X[i - 1], r = X[i], L = i === 1 ? 1 : 0, Q = i === X.length - 1 ? 1 : 0; f([l - L * a, y + s * a, z + za], [r + Q * a, y + s * a, z + za], [r + Q * b, y + s * b, z + zb], [l - L * b, y + s * b, z + zb], [0, s]) }
			}
		},
	}
	return G
}
// a section's normals, rounded over where it bends gently: for each piece, at its two ends
function normals(P) {
	const n = P.slice(1).map((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L] })
	const mix = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < 0.75) return a; const L = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / L, (a[1] + b[1]) / L] }
	return n.map((v, i) => [mix(v, n[i - 1]), mix(v, n[i + 1])])
}
export const curve = (x0, y0, x1, y1, s, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return s > 0 ? [x0 + (x1 - x0) * Math.sin(a), y0 + (y1 - y0) * (1 - Math.cos(a))] : [x0 + (x1 - x0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)] })
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
export const tube = (P, r, n = 12, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, k)
export const COURSE = [[0, 0], [0.03, 0.02], ...curve(0.03, 0.03, 0.12, 0.13, -1), [0.12, 0.16], [0.17, 0.16], [0.17, 0.25], [0.14, 0.28], [0, 0.32]]
export const SURROUND = [[0, 0], [0, 0.05], [0.07, 0.05], [0.075, 0.075], [0.15, 0.075], ...curve(0.16, 0.08, 0.2, 0.12, 1, 3), [0.23, 0.12], [0.23, 0]].reverse()

export function scroll(G, x, y, w, h, d) { // a bracket: a big volute above, a small one below, a leaf down its face; y its top
	G.at(T(x, y, SKIN), () => {
		const S = [], n = G.fine ? 15 : 5; for (let i = 0; i <= n; i++) { const u = i / n; S.push([d * (0.16 + 0.84 * Math.pow(1 - u, 1.25) * (0.86 + 0.14 * Math.cos(u * 5))) + (u > 0.8 ? 0.05 * Math.sin((u - 0.8) / 0.2 * Math.PI) : 0), -h * u]) }
		G.as(CARVED, TRIMS); G.box(-w / 2 - 0.03, w / 2 + 0.03, -0.08, 0, 0, d + 0.04)
		for (let i = 1; i < S.length; i++) { const [a, b] = [S[i - 1], S[i]], l = Math.hypot(b[1] - a[1], b[0] - a[0]), n = [0, (b[0] - a[0]) / l, -(b[1] - a[1]) / l]; for (const [p, q, e] of [[-0.5, -0.3, 0], [-0.3, 0.3, 0.03], [0.3, 0.5, 0]]) G.quad([p * w, a[1], a[0] - e], [q * w, a[1], a[0] - e], [q * w, b[1], b[0] - e], [p * w, b[1], b[0] - e], n); for (const s of [-1, 1]) { G.quad([s * w / 2, a[1], 0], [s * w / 2, a[1], a[0]], [s * w / 2, b[1], b[0]], [s * w / 2, b[1], 0], [s, 0, 0]); G.quad([s * 0.3 * w, a[1], a[0] - 0.03], [s * 0.3 * w, a[1], a[0]], [s * 0.3 * w, b[1], b[0]], [s * 0.3 * w, b[1], b[0] - 0.03], [-s, 0, 0]) } }
		if (!G.fine) return
		for (const s of [-1, 1]) for (const [r, cy, cz] of [[Math.min(0.42 * d, 0.2 * h), -0.08 - Math.min(0.42 * d, 0.2 * h), d * 0.62], [0.13 * h * 0.8, -h * 0.87, d * 0.17]]) { G.geo(new THREE.TorusGeometry(r * 0.78, r * 0.16, 4, 11).rotateY(Math.PI / 2).translate(s * w / 2, cy, cz)); G.geo(new THREE.SphereGeometry(r * 0.32, 6, 4).translate(s * w / 2, cy, cz)) }
		for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.13, q = S[Math.round(u * n)]; for (const s of [-1, 0, 1]) G.geo(new THREE.SphereGeometry(1, 6, 3, 0, Math.PI).scale(w * 0.13, h * 0.075, 0.035).rotateZ(s * -0.5).translate(s * w * 0.17, q[1] - Math.abs(s) * 0.02, q[0] + 0.005)) }
	})
}
// bands round an arched opening, each standing further out; P: [away from it, away from it, out], ...; foot: where they start
export function bands(G, h, foot, P) {
	const r = (h.x1 - h.x0) / 2, c = (h.x0 + h.x1) / 2, y = h.y1 - h.rise, n = G.fine ? 22 : 10
	const ring = d => { const out = foot === null ? [] : [[c - r - d, foot, -1, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), q = [Math.cos(a), Math.sin(a) * r / h.rise], L = Math.hypot(...q), rise = h.rise + d; out.push([c + Math.cos(a) * (r + d), y + Math.sin(a) * rise, q[0] / L, q[1] / L]) } if (foot !== null) out.push([c + r + d, foot, 1, 0]); return out }
	let back = SKIN - 0.02
	for (const [d0, d1, out] of P) {
		const a = ring(d0), b = ring(d1), z = SKIN + out
		for (let i = 1; i < a.length; i++) {
			const [p, q, s, t] = [a[i - 1], a[i], b[i], b[i - 1]]
			G.quad([p[0], p[1], z], [q[0], q[1], z], [s[0], s[1], z], [t[0], t[1], z], [0, 0, 1])
			G.quad([p[0], p[1], back], [q[0], q[1], back], [q[0], q[1], z], [p[0], p[1], z], [-p[2], -p[3], 0], undefined, [-q[2], -q[3], 0], [-q[2], -q[3], 0].map((v, k) => k < 2 ? -[p[2], p[3]][k] : 0))
			G.quad([t[0], t[1], SKIN - 0.02], [s[0], s[1], SKIN - 0.02], [s[0], s[1], z], [t[0], t[1], z], [t[2], t[3], 0])
		}
		back = z
	}
}
// a moulding round a block that stands d m out of the wall: P as for G.mould, but at the sides it stands out as far as it
// does in front of the block, and reaches back to the wall
export function round(G, x0, x1, y, P, d, back = SKIN - 0.02) {
	for (let j = 1; j < P.length; j++) {
		const [a, b] = [P[j - 1], P[j]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], sa = Math.max(0, a[0] - d), sb = Math.max(0, b[0] - d)
		G.quad([x0 - sa, y + a[1], SKIN + a[0]], [x1 + sa, y + a[1], SKIN + a[0]], [x1 + sb, y + b[1], SKIN + b[0]], [x0 - sb, y + b[1], SKIN + b[0]], [0, n[1], n[0]])
		for (const [x, s] of [[x0, -1], [x1, 1]]) G.quad([x + s * sa, y + a[1], back], [x + s * sa, y + a[1], SKIN + a[0]], [x + s * sb, y + b[1], SKIN + b[0]], [x + s * sb, y + b[1], back], [s * n[0], n[1], 0])
	}
}
export function pediment(G, x, y, w, rise, d = 0.3) { // a triangle over a window, with relief in its field; y its foot
	const h = w / 2, a = Math.atan2(rise, h), L = Math.hypot(h, rise), P = [[0, 0], [0.05, 0.02], [0.06, 0.06], ...curve(0.07, 0.07, d - 0.06, 0.12, -1, 4), [d, 0.13], [d, 0.19], [0, 0.21]]
	G.as(CARVED, TRIMS); G.mould(x - h, x + h, y, [[0, 0], [0.05, 0], [0.07, 0.04], [d - 0.08, 0.07], [d, 0.09], [d, 0.15], [0, 0.16]])
	G.at(T(x, y + 0.15, 0), () => {
		G.tri([-h, 0, SKIN + 0.05], [h, 0, SKIN + 0.05], [0, rise, SKIN + 0.05], [0, 0, 1])
		for (const s of [-1, 1]) G.at(T(s * (h + d * 0.8), -0.1, 0).multiply(new THREE.Matrix4().makeRotationZ(s * -a)), () => { const l = L + d * 0.8; s < 0 ? G.mould(0, l + 0.01, 0, P, false) : G.mould(-l - 0.01, 0, 0, P, false); const e = s < 0 ? 0 : 0; for (let j = 1; j < P.length; j++) G.quad([e, P[j - 1][1], SKIN], [e, P[j - 1][1], SKIN + P[j - 1][0]], [e, P[j][1], SKIN + P[j][0]], [e, P[j][1], SKIN], [s, 0, 0]) })
		G.geo(new THREE.SphereGeometry(0.1, 10, 7).scale(1, 1.2, 0.6).translate(0, rise * 0.4, SKIN + 0.07))
		for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.geo(new THREE.SphereGeometry(0.07 - i * 0.012, 7, 5).scale(1.7, 0.8, 0.5).rotateZ(s * 0.35).translate(s * (0.17 + i * 0.14), rise * (0.3 - i * 0.06), SKIN + 0.06))
	})
}
export function balusters(G, x0, x1, y, z, side = true) { // an iron rail: bars with scrolls and rings between them; back to the wall at its ends
	G.as(METAL, IRON); const H = 0.98, rails = [[0.06, 0.013], [0.2, 0.01], [H - 0.16, 0.01], [H, 0.024]]
	for (const [a, r] of G.fine ? rails : [rails[0], rails[3]]) { G.box(x0, x1, y + a - r, y + a + r, z - r * 1.3, z + r * 1.3); if (side) for (const x of [x0, x1]) G.box(x - r, x + r, y + a - r, y + a + r, SKIN - 0.02, z) }
	const n = Math.max(2, Math.round((x1 - x0) / (G.fine ? 0.125 : 0.25))), k = G.fine ? 1 : 1.7
	const post = (x, z, r) => { for (const [a, b, c, d, n] of [[-r, r, r, r, [0, 0, 1]], [r, r, r, -r, [1, 0, 0]], [r, -r, -r, -r, [0, 0, -1]], [-r, -r, -r, r, [-1, 0, 0]]]) G.quad([x + a, y, z + c], [x + b, y, z + d], [x + b, y + H, z + d], [x + a, y + H, z + c], n) }
	const ring = (x, y, r, from = 0, turn = Math.PI * 2) => G.geo(new THREE.TorusGeometry(r, 0.007, 3, Math.round(9 * turn / Math.PI / 2), turn).rotateZ(from).translate(x, y, z))
	for (let i = 0; i <= n; i++) {
		const x = x0 + (x1 - x0) * i / n; post(x, z, i % n ? 0.0075 * k : 0.018)
		if (i < n && G.fine) { const c = x + (x1 - x0) / n / 2; ring(c, y + 0.13, 0.047); ring(c, y + H - 0.08, 0.047); if (i % 2) for (const s of [-1, 1]) ring(c + s * 0.012, y + 0.51 + s * 0.1, 0.05, s * 0.8, Math.PI * 1.5) }
	}
	if (side) for (const x of [x0, x1]) for (let k = 1, m = Math.round((z - SKIN) / (G.fine ? 0.125 : 0.25)); k < m; k++) post(x, SKIN + (z - SKIN) * k / m, 0.0075)
}
export function plants(G, x0, x1, y, z, seed) { // boxes of green hung on the rail
	const rnd = i => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v) }
	for (let x = x0, j = 0; x < x1 - 0.5; x += 0.72, j++) {
		if (rnd(j) < 0.3) continue
		G.as(PAINTED, rnd(j + 9) < 0.5 ? 0x7c4a34 : 0x5b5f58); G.box(x, x + 0.6, y, y + 0.17, z, z + 0.18)
		for (let i = 0; i < 46; i += G.fine ? 1 : 3) { const a = rnd(i + j * 60), b = rnd(i * 3 + j * 60 + 1), c = rnd(i * 5 + j * 60 + 2), r = (0.055 + 0.05 * c) * (G.fine ? 1 : 1.6), drop = c > 0.55 ? -0.3 * a : 0.16 * a; G.as(LEAF, i % 11 === 0 ? [0xb23a48, 0xd9d2c4, 0xc7603a][j % 3] : [0x3d5a2a, 0x4e6b32, 0x2f4a24, 0x63803d][i % 4], 0.75 + 0.5 * a); G.at(T(x + 0.6 * b, y + 0.17 + drop, z + 0.09 + (c > 0.55 ? 0.1 : 0.16 * (a - 0.5))).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a * 6, b * 6, c * 6))), () => { G.tri([-r, 0, 0], [r, 0, 0], [0, r * 1.5, 0.02], [0, 0.6, 0.8]); G.tri([-r, 0, 0], [0, -r * 1.3, 0.02], [r, 0, 0], [0, 0.6, 0.8]) }) }
	}
}
// n leaves of size r about where(a, b, c) puts them, each number 0..1
export function foliage(G, n, seed, where, r) {
	const rnd = i => { const v = Math.sin(seed * 57.3 + i * 78.233) * 43758.5453; return v - Math.floor(v) }, k = G.fine ? 1 : 4
	for (let i = 0; i < n; i += k) { const a = rnd(i * 3), b = rnd(i * 3 + 1), c = rnd(i * 3 + 2), s = r * (0.7 + 0.7 * b) * (k > 1 ? 1.9 : 1); G.as(LEAF, [0x44602c, 0x587536, 0x34501f, 0x6f8a42, 0x4a6a2a][i % 5], 0.7 + 0.6 * a); G.at(T(...where(a, b, c)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a * 5 - 1, b * 6, c * 6))), () => { G.tri([-s, 0, 0], [s, 0, 0], [0, s * 1.5, 0.02], [0, 0.6, 0.8]); G.tri([-s, 0, 0], [0, s * 1.5, 0.02], [s, 0, 0], [0, 0.6, 0.8]); G.tri([-s, 0, 0], [0, -s, 0.02], [s, 0, 0], [0, 0.6, 0.8]) }) }
}
// brackets: false where there is no wall under it to carry them (over a shop's glass): short stones close under the slab
export function balcony(G, x, y, w, d, seed, brackets = true) { // y: its floor
	G.as(CARVED, TRIMS); round(G, x - w / 2 + 0.16, x + w / 2 - 0.16, y - 0.3, [[0, 0], [d - 0.36, 0], [d - 0.34, 0.05], ...curve(d - 0.33, 0.06, d - 0.2, 0.17, -1, 4), [d - 0.16, 0.18], [d - 0.16, 0.28], [d - 0.18, 0.3], [0, 0.3]], d - 0.32) // no wider than its rail
	if (brackets) for (const s of [-1, 1]) scroll(G, x + s * (w / 2 - 0.42), y - 0.3, 0.3, 1.15, d - 0.4)
	else { const n = Math.max(3, Math.round((w - 0.5) / 0.55)); G.as(CARVED, TRIMS); for (let i = 0; i < n; i++) { const c = x + (i / (n - 1) - 0.5) * (w - 0.6); G.box(c - 0.08, c + 0.08, y - 0.36, y - 0.3, SKIN - 0.02, SKIN + d - 0.42); G.box(c - 0.065, c + 0.065, y - 0.43, y - 0.36, SKIN - 0.02, SKIN + (d - 0.42) * 0.6) } }
	balusters(G, x - w / 2 + 0.07, x + w / 2 - 0.07, y, SKIN + d - 0.23)
	if (seed % 3 !== 2) plants(G, x - w / 2 + 0.2, x + w / 2 - 0.1, y + 0.72, SKIN + d - 0.21, seed)
}
export function cooler(G, x, y, seed) { // an air conditioner's outdoor unit on its brackets
	const w = 0.84, h = 0.58, z = SKIN + 0.14, d = 0.3
	G.as(PAINTED, [0xd9d7cf, 0xcfcabb, 0xe2e1dc][seed % 3]); G.box(x - w / 2, x + w / 2, y, y + h, z, z + d); G.box(x - w / 2 - 0.012, x + w / 2 + 0.012, y + h, y + h + 0.025, z - 0.01, z + d + 0.015)
	G.as(PAINTED, 0x24262a); G.geo(new THREE.CircleGeometry(0.235, 26).translate(x - 0.12, y + h / 2, z + d + 0.004))
	if (!G.fine) return
	G.as(PAINTED, 0xb9b7b0); for (const r of [0.06, 0.115, 0.17, 0.235]) G.geo(new THREE.TorusGeometry(r, 0.0055, 4, 26).translate(x - 0.12, y + h / 2, z + d + 0.014)); for (let i = 0; i < 5; i++) G.geo(new THREE.BoxGeometry(0.17, 0.07, 0.004).rotateX(0.4).translate(0.11, 0, 0).rotateZ(i * 1.257).translate(x - 0.12, y + h / 2, z + d + 0.007))
	for (let i = 0; i < 9; i++) G.box(x + 0.2, x + 0.38, y + 0.08 + i * 0.05, y + 0.095 + i * 0.05, z + d, z + d + 0.006)
	G.as(METAL, 0x55534e); for (const s of [-0.3, 0.3]) { G.box(x + s - 0.02, x + s + 0.02, y - 0.04, y, SKIN, z + d + 0.02); G.geo(tube([[x + s, y - 0.02, z + d - 0.04], [x + s, y - 0.32, SKIN]], 0.012, 1, 4)) }
	G.as(PAINTED, 0xcac5b8); G.geo(tube([[x + w / 2, y + 0.12, z + 0.1], [x + w / 2 + 0.09, y + 0.08, z + 0.02], [x + w / 2 + 0.11, y - 0.3, SKIN + 0.03], [x + w / 2 + 0.1, y - 1.1, SKIN + 0.025]], 0.02, 10, 6))
}
export function column(G, x, y0, y1, r) { // on its pedestal, fluted, under a leafed capital
	G.as(CARVED, TRIMS); const z = SKIN + 0.12, cap = 0.75, foot = y0 + 1.25
	G.box(x - r - 0.13, x + r + 0.13, y0, foot - 0.12, 0, z + r + 0.1); G.mould(x - r - 0.13, x + r + 0.13, foot - 0.14, [[0, 0], [0.04, 0.02], [0.09, 0.07], [0.09, 0.12], [0, 0.14]], true, z + r + 0.1)
	const turn = (P, n = 26) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n)
	G.at(T(x, 0, z), () => {
		G.geo(turn([[r + 0.09, foot], [r + 0.11, foot + 0.04], [r + 0.09, foot + 0.09], [r + 0.03, foot + 0.12], [r + 0.05, foot + 0.16], [r + 0.02, foot + 0.2], [r, foot + 0.22]]))
		const g = new THREE.CylinderGeometry(1, 1, 1, 80, 6, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), s = r * (1 - 0.13 * u * u) - 0.022 * Math.pow(Math.abs(Math.sin(a * 10)), 0.7); p.setXYZ(i, Math.cos(a) * s, foot + 0.22 + u * (y1 - cap - foot - 0.22), Math.sin(a) * s) } g.computeVertexNormals(); G.geo(g)
		const c = y1 - cap; G.geo(turn([[r * 0.88, c - 0.03], [r * 0.96, c], [r * 0.88, c + 0.04], [r * 0.86, c + 0.3], [r * 1.0, c + 0.5], [r * 1.25, c + 0.62]]))
		for (const [row, h, out, n] of [[0, 0.3, 0.1, 9], [0.02, 0.52, 0.15, 9]]) for (let i = 0; i < n; i++) { const a = (i + (h > 0.4 ? 0.5 : 0)) / n * Math.PI * 2; for (let k = 0; k < 5; k++) { const q = u => [Math.sin(u * 1.5) ** 6 * out + r * 0.9 + 0.015, c + 0.03 + row + h * Math.sin(Math.min(u, 1) * 1.75)], [z0, h0] = q(k / 5), [z1, h1] = q((k + 1) / 5), w0 = 0.085 * Math.sqrt(1 - k / 5.5), w1 = 0.085 * Math.sqrt(1 - (k + 1) / 5.5), R = (u, zz, yy) => [Math.cos(a) * u + Math.sin(a) * zz, yy, Math.cos(a) * zz - Math.sin(a) * u], nn = [Math.sin(a), 0.2, Math.cos(a)]; for (const s of [-1, 1]) G.quad(R(0, z0 + 0.02, h0), R(s * w0, z0, h0), R(s * w1, z1, h1), R(0, z1 + 0.02, h1), [nn[0] + s * 0.5 * Math.cos(a), nn[1], nn[2] - s * 0.5 * Math.sin(a)]) } }
		for (const s of [-1, 1]) { G.geo(new THREE.TorusGeometry(0.075, 0.025, 6, 14).rotateY(s * 0.7).translate(s * r * 1.15, c + 0.55, r * 1.0)); G.geo(new THREE.SphereGeometry(0.04, 7, 5).translate(s * r * 1.15, c + 0.55, r * 1.03)) }
		G.box(-r - 0.14, r + 0.14, c + 0.63, c + cap, -z, r + 0.12)
	})
}
export function pilaster(G, x, y0, y1, w) {
	G.as(CARVED, TRIMS); G.box(x - w / 2 - 0.06, x + w / 2 + 0.06, y0, y0 + 0.95, SKIN - 0.02, SKIN + 0.17); G.mould(x - w / 2 - 0.06, x + w / 2 + 0.06, y0 + 0.93, [[0, 0], [0.04, 0.02], [0.08, 0.06], [0.08, 0.1], [0, 0.12]], true, SKIN + 0.17); G.box(x - w / 2 - 0.05, x + w / 2 + 0.05, y0 + 1.05, y0 + 1.22, SKIN - 0.02, SKIN + 0.15)
	G.box(x - w / 2, x + w / 2, y0 + 1.22, y1 - 0.5, SKIN - 0.02, SKIN + 0.07); for (let i = 0; i <= 5; i++) { const c = x - w / 2 + 0.035 + (w - 0.07) * i / 5; G.box(c - 0.02, c + 0.02, y0 + 1.4, y1 - 0.65, SKIN + 0.07, SKIN + 0.105) }
	G.mould(x - w / 2, x + w / 2, y1 - 0.5, [[0.09, 0], [0.1, 0.03], [0.08, 0.06], [0.08, 0.3], [0.2, 0.42], [0.2, 0.5], [0, 0.5]]); for (let i = 0; i < 4; i++) G.geo(new THREE.SphereGeometry(1, 7, 6).scale(0.055, 0.15, 0.05).translate(x + (i - 1.5) * w / 4, y1 - 0.29, SKIN + 0.11)); for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(0.06, 0.022, 5, 12).translate(x + s * w * 0.48, y1 - 0.14, SKIN + 0.2))
}
export function joinery(G, panes, o, seed) { // a window's frame and sashes, set back in the wall; its panes go to the glass
	const { x0, x1, y0, y1, kind } = o, wood = kind === 'wood', z = 0.1, f = 0.06, W = x1 - x0, tr = o.f === 3 || y1 - y0 < 2 ? null : y1 - (wood ? 0.72 : 0.58), split = W < 1 ? [(x0 + x1) / 2] : wood ? [(x0 + x1) / 2] : [x0 + W * (seed % 2 ? 0.36 : 0.64)]
	const B = (a, b, c, d, e = z, g = z + 0.075) => G.box(a, b, c, d, e, g); G.as(PAINTED, wood ? WOOD : PVC, wood ? 0.8 + 0.4 * ((seed * 0.37) % 1) : 1)
	B(x0, x0 + f, y0, y1); B(x1 - f, x1, y0, y1); B(x0 + f, x1 - f, y0, y0 + f); B(x0 + f, x1 - f, y1 - f, y1); if (tr) B(x0 + f, x1 - f, tr - 0.045, tr + 0.045, z, z + 0.095)
	const top = tr ? tr - 0.045 : y1 - f, X = [x0 + f, ...split, x1 - f], foot = o.door ? y0 + 0.75 : y0 + f
	for (let i = 1; i < X.length; i++) {
		const a = X[i - 1] + (i > 1 ? 0.012 : 0), b = X[i] - (i < X.length - 1 ? 0.012 : 0), s = 0.05
		B(a, a + s, y0 + f, top, z + 0.01, z + 0.095); B(b - s, b, y0 + f, top, z + 0.01, z + 0.095); B(a + s, b - s, y0 + f, y0 + f + s, z + 0.01, z + 0.095); B(a + s, b - s, top - s, top, z + 0.01, z + 0.095)
		if (o.door) { B(a + s, b - s, foot - 0.09, foot, z + 0.01, z + 0.095); B(a + s, b - s, y0 + f + s, foot - 0.09, z + 0.02, z + 0.05); if (wood) B(a + s + 0.05, b - s - 0.05, y0 + f + s + 0.06, foot - 0.15, z + 0.05, z + 0.075) }
		if (wood) for (const y of [foot + (top - foot) / 3, foot + (top - foot) * 2 / 3]) B(a + s, b - s, y - 0.013, y + 0.013, z + 0.02, z + 0.08)
		panes.push([a + s, b - s, foot, top - s, z + 0.045, seed + i * 0.13, x0, x1, y0, y1])
	}
	if (tr) { panes.push([x0 + f, x1 - f, tr + 0.045, y1 - f, z + 0.045, seed + 0.5, x0, x1, y0, y1]); if (wood) for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6, c = (x0 + x1) / 2; G.geo(tube([[c, tr + 0.05, z + 0.06], [c + Math.cos(a) * W * 0.44, tr + 0.05 + Math.sin(a) * 0.55, z + 0.06]], 0.011, 1, 4)) } }
}

// the stone's fine grain, once, tiling over 1.6 m: how it tilts the light (rg), how pale it is (b), its pits (a)
let grainTex = null
export function grain() {
	if (grainTex) return grainTex
	const n = 512, h = new Float32Array(n * n), tone = new Float32Array(n * n), H = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v) }
	const add = (to, cells, amp, s) => { const L = Float32Array.from({ length: cells * cells }, (_, i) => H(i % cells, Math.floor(i / cells), s)); for (let y = 0; y < n; y++) { const fy = y / n * cells, j = Math.floor(fy), v = fy - j, sv = v * v * (3 - 2 * v), r0 = j * cells, r1 = (j + 1) % cells * cells; for (let x = 0; x < n; x++) { const fx = x / n * cells, i = Math.floor(fx), u = fx - i, su = u * u * (3 - 2 * u), i1 = (i + 1) % cells, a = L[r0 + i] + (L[r0 + i1] - L[r0 + i]) * su, b = L[r1 + i] + (L[r1 + i1] - L[r1 + i]) * su; to[y * n + x] += amp * (a + (b - a) * sv) } } }
	add(h, 256, 0.5, 1); add(h, 96, 0.9, 2); add(h, 32, 0.8, 3); add(tone, 6, 0.5, 4); add(tone, 19, 0.3, 5); add(tone, 128, 0.2, 6)
	const pit = new Float32Array(n * n); for (let i = 0; i < 1500; i++) { const cx = H(i, 1, 9) * n, cy = H(i, 2, 9) * n, rx = 1.2 + 3.5 * H(i, 3, 9) ** 3, ry = rx * (0.4 + 0.5 * H(i, 4, 9)); for (let y = Math.floor(-ry - 1); y <= ry + 1; y++) for (let x = Math.floor(-rx - 1); x <= rx + 1; x++) { const d = 1 - Math.hypot(x / rx, y / ry); if (d > 0) { const k = (Math.floor(cy + y) + n) % n * n + (Math.floor(cx + x) + n) % n; pit[k] = Math.max(pit[k], Math.min(1, d * 1.6)) } } }
	const D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, q = (a, b) => { const i = (b + n) % n * n + (a + n) % n; return h[i] - 2.2 * pit[i] }; D.set([128 + 60 * (q(x - 1, y) - q(x + 1, y)), 128 + 60 * (q(x, y - 1) - q(x, y + 1)), 255 * tone[k], 255 * pit[k]].map(v => Math.max(0, Math.min(255, v))), k * 4) }
	const t = grainTex = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
	return t
}
const num = v => v.toFixed(5)
const RELIEF = `uniform sampler2D hRelief; uniform float hLong, hTall; varying vec3 hP; varying vec2 hT;
	vec4 hAt(vec2 p) { vec4 t = textureLod(hRelief, vec2(p.x / hLong, (p.y - ${num(Y0)}) / hTall), 0.0); t.rgb = t.rgb * ${num(ZR)} + ${num(Z0)}; return t; }
	float hHollow(vec3 p) {
	#ifdef HDEEP
		if (p.z < -0.5) return p.y > HDEEP ? 1.0 : 0.62; // set back behind the front: the strip's relief says nothing there
	#endif
		vec4 t = hAt(p.xy); return (1.0 - 0.5 * clamp((t.g - p.z) / 0.12, 0.0, 1.0)) * (1.0 - 0.6 * clamp((t.b - p.z) / 0.55, 0.0, 1.0)); }
	// the sun over the strip: 0 where the relief stands between it and p. A bracket or a sill counts as solid back to the wall
	float hSun(vec3 p, vec3 l) {
	#ifdef HDEEP
		if (p.z < -0.5) return p.y > HDEEP ? 1.0 : l.z < 0.05 ? 0.0 : 1.0 - smoothstep(4.3, 4.7, p.y + l.y / l.z * (1.0 - p.z)); // under a porch: what comes in below its beam
	#endif
		if (l.z < 0.02) return 0.0;
		float len = min((1.75 - p.z) / l.z, 3.2), lit = 1.0, j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
		for (int i = 0; i < 44; i++) { float s = (float(i) + 0.5 + 0.5 * j) / 44.0; s = 0.03 + len * s * (0.3 + 0.7 * s); vec3 q = p + l * s; float over = textureLod(hRelief, vec2(q.x / hLong, (q.y - ${num(Y0)}) / hTall), 0.0).r * ${num(ZR)} + ${num(Z0)} - q.z; lit = min(lit, 1.0 - smoothstep(0.015, 0.05 + 0.03 * s, over)); if (lit < 0.01) break; }
		return lit;
	}`
const SUNLIT = `#include <lights_fragment_begin>
	#if NUM_DIR_LIGHTS > 0
	{ vec3 w = (vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz; float s = hSun(hP, vec3(dot(w.xz, hT), w.y, dot(w.xz, vec2(-hT.y, hT.x)))); reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s; }
	#endif`
const VERT = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec2 aT; varying vec3 hP; varying vec2 hT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhP = aP; hT = aT;') }

export function stoneMaterial(uRelief, long, uFlood, wash, deep, tall = YR) { // tall: metres the relief's picture is high
	const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }); if (deep) m.defines = { ...m.defines, HDEEP: deep.toFixed(2) }
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { hRelief: uRelief, hLong: { value: long }, hTall: { value: tall }, hGrain: { value: grain() }, uFlood, hWash: { value: new THREE.Vector3(...wash) } }); VERT(sh)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float hK; varying vec3 hN; attribute vec3 aN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhK = aK * 10.0; hN = aN;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			uniform sampler2D hGrain; uniform float uFlood; uniform vec3 hWash; varying float hK; varying vec3 hN; ${RELIEF}
			float hHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
			vec4 hG = vec4(0.5); float hShade = 1.0, hJ = 0.0; vec2 hTilt = vec2(0.0);`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{
				vec3 N = abs(hN); vec2 q = N.z > 0.6 ? hP.xy : N.x > N.y ? hP.zy : hP.xz; float stone = step(hK, 1.5);
				hG = texture2D(hGrain, q / 1.6); float big = texture2D(hGrain, hP.xy / 13.0 + 0.37).b, mid = texture2D(hGrain, hP.xy / 4.3).b;
				if (hK < 0.5) { // sawn blocks with thin joints, each its own shade
					float c = hP.y < 4.4 ? 0.55 : 0.41, row = floor(hP.y / c), len = 0.95, u = hP.x / len + 0.5 * mod(row, 2.0) + 0.22 * hHash(vec2(row, 3.0)), id = floor(u);
					vec2 d = vec2(min(fract(u), 1.0 - fract(u)) * len, min(fract(hP.y / c), 1.0 - fract(hP.y / c)) * c), fw = vec2(fwidth(hP.x), fwidth(hP.y)) + 1e-4;
					vec2 j = (1.0 - smoothstep(vec2(0.004), vec2(0.004) + max(fw, 0.004), d)) * clamp(0.008 / fw, 0.0, 1.0); hJ = max(j.x, j.y) * step(0.6, N.z);
					float h = hHash(vec2(id, row)), g = hHash(vec2(row, id + 7.0));
					diffuseColor.rgb *= (0.9 + 0.17 * h) * mix(vec3(1.0), g > 0.5 ? vec3(1.03, 0.985, 0.93) : vec3(1.02, 0.98, 0.985), 0.8);
					diffuseColor.rgb *= 1.0 - 0.38 * hJ;
					hTilt += (vec2(h, g) - 0.5) * 0.035; // no two laid quite true
				}
				diffuseColor.rgb *= mix(1.0, (0.8 + 0.4 * hG.b) * (1.0 - 0.22 * hG.a) * (0.82 + 0.36 * big) * (0.9 + 0.2 * mid), stone);
				vec4 r = hAt(hP.xy); float wet = r.a * clamp(1.0 - (r.r - hP.z) * 4.0, 0.0, 1.0);
				float grime = clamp(wet * (0.35 + 0.9 * mid), 0.0, 1.0) * mix(0.35, 0.62, stone) + 0.4 * smoothstep(0.7, 0.0, hP.y) * (0.5 + mid) * stone + 0.3 * step(0.7, hN.y) * stone * step(4.0, hP.y);
				diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.36, 0.33, 0.3), clamp(grime, 0.0, 0.85));
				hShade = hN.z < -0.5 ? 0.75 : hHollow(hP); hTilt += (hG.rg - 0.5) * 2.0 * stone * 0.55;
			}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = hK < 1.5 ? 0.86 + 0.12 * hG.b : hK < 2.5 ? 0.48 : hK < 3.5 ? 0.42 : 0.75;')
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			if (abs(hN.y) < 0.8) { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), T = normalize(cross(up, normal)); normal = normalize(normal + T * hTilt.x + cross(normal, T) * hTilt.y); }`)
			.replace('#include <lights_fragment_begin>', SUNLIT)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			reflectedLight.indirectDiffuse *= hShade; reflectedLight.indirectSpecular *= hShade * hShade;`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{ float u = hP.y < 4.7 ? 0.2 + 0.65 * max(0.0, hP.y / 4.7) : 1.0 - fract((hP.y - 4.7) / 4.05); /* lamps over the shops, and at each storey's foot */ if (hWash.z > 0.0) u = (hP.y < hWash.x ? max(0.0, 1.0 - (hWash.x - hP.y) / 3.6) : hP.y < hWash.y ? 0.3 : max(0.0, 1.0 - (hP.y - hWash.y) / hWash.z)) * (0.4 + 0.75 * smoothstep(0.33, 0.5, hP.z)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.36) * uFlood * hShade * (0.08 + 0.62 * u * u * (0.55 + 0.45 * hN.z - 0.35 * hN.y)); if (abs(hK - 2.5) < 0.1) totalEmissiveRadiance += diffuseColor.rgb * 2.2 * uFlood; }`)
	}
	m.customProgramCacheKey = () => 'relief-stone' + (deep || '')
	return m
}
export function glassMaterial(uRelief, long, uNight, uOn, deep, mirror, tall = YR) {
	const m = new THREE.MeshStandardMaterial({ color: mirror || 0x0b0d0f, metalness: mirror ? 0.85 : 0, roughness: 0.04, envMapIntensity: mirror ? 1.5 : 1.1 }); if (deep || mirror) m.defines = { ...m.defines, ...(deep && { HDEEP: deep.toFixed(2) }), ...(mirror && { HMIRROR: 1 }) }
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { hRelief: uRelief, hLong: { value: long }, hTall: { value: tall }, uNight, uOn }); VERT(sh)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; attribute float aS; varying vec4 hW; varying float hS; varying vec3 hV;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhW = aW; hS = aS; hV = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			uniform float uNight, uOn; varying vec4 hW; varying float hS; varying vec3 hV; ${RELIEF} vec3 hRoom = vec3(0.0); float hShade = 1.0;`)
			.replace('#include <color_fragment>', `#include <color_fragment>
			{ // the room behind: a curtain or a blind close to the glass, walls and a ceiling further in
				vec3 V = normalize(hV), v = vec3(dot(V.xz, hT), V.y, -dot(V.xz, vec2(-hT.y, hT.x))); v.z = max(v.z, 0.05); v.x = v.x < 0.0 ? min(v.x, -1e-3) : max(v.x, 1e-3); v.y = v.y < 0.0 ? min(v.y, -1e-3) : max(v.y, 1e-3); float r = fract(hS * 0.7548), r2 = fract(hS * 3.17), w = hW.y - hW.x, h = hW.w - hW.z;
				vec2 p = vec2((hP.x - hW.x) / w, (hP.y - hW.z) / h), c = p + v.xy / v.z * 0.14 / vec2(w, h), b = hP.xy + v.xy / v.z * 3.2;
				float tz = min(3.2 / v.z, min(((v.x > 0.0 ? hW.y + 1.0 : hW.x - 1.0) - hP.x) / v.x, ((v.y > 0.0 ? hW.w + 0.5 : hW.z - 1.0) - hP.y) / v.y));
				vec3 wall = mix(vec3(0.42, 0.36, 0.28), vec3(0.36, 0.38, 0.36), r2) * (1.0 - 0.22 * tz * v.z); if (v.y > 0.0 && hP.y + v.y * tz > hW.w + 0.49) wall = vec3(0.55);
				float drape = r < 0.45 ? smoothstep(0.0, 0.03, abs(c.x - 0.5) - 0.12 - 0.25 * r2) : r < 0.62 ? step(0.45 + 0.4 * r2, c.y) : r < 0.75 ? 0.85 : 0.0, fold = 0.78 + 0.22 * sin(c.x * w * 58.0 + 3.0 * sin(c.x * 9.0 + hS));
				vec3 cloth = (r < 0.45 || r >= 0.62 ? mix(vec3(0.72, 0.68, 0.6), vec3(0.6, 0.5, 0.38), r2) * fold : vec3(0.68, 0.66, 0.6) * (0.9 + 0.1 * step(0.15, fract(c.y * 40.0))));
				float on = step(fract(hS * 5.31), uOn) * uNight; hShade = hHollow(hP);
				hRoom = mix(wall * (0.1 + 0.9 * on), cloth * (0.3 + 0.55 * on), drape) * mix(vec3(1.0), vec3(1.0, 0.76, 0.48), on); hRoom *= mix(hShade, 1.0, on);
				#ifdef HMIRROR
				hRoom *= mix(0.12, 0.7, on);
				#endif
			}`)
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			normal = normalize(normal + 0.018 * vec3(sin(hP.x * 5.0 + hS * 9.0), sin(hP.y * 4.0 + hS * 5.0), 0.0) + 0.03 * vec3(fract(hS * 7.7) - 0.5, fract(hS * 9.1) - 0.5, 0.0)); // old panes, none quite flat`)
			.replace('#include <lights_fragment_begin>', SUNLIT)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			{ // the houses across stand in the reflection up to their roofs, the sky over them
				vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz; float el = R.y / max(length(R.xz), 1e-3), roof = 0.75 - hP.y * 0.05 + 0.05 * sin(hP.x * 0.5 + R.x * 3.0), sky = smoothstep(roof - 0.03, roof + 0.03, el);
				vec3 across = vec3(0.34, 0.29, 0.22) * (0.75 + 0.5 * step(0.35, fract(R.x * 5.0 + hP.x * 0.12)) * step(0.3, fract(el * 4.0))) * (ambientLightColor + 0.35 * (1.0 - uNight));
				reflectedLight.indirectSpecular = mix(across * (0.05 + 0.95 * pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 5.0)) * 3.0, reflectedLight.indirectSpecular, sky) * hShade;
			}`)
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hRoom;')
	}
	m.customProgramCacheKey = () => 'relief-glass' + (deep || '') + (mirror ? 'm' : '')
	return m
}

export function sill(G, x, y, w) { G.as(CARVED, TRIMS); G.mould(x - w / 2 - 0.22, x + w / 2 + 0.22, y - 0.13, [[0, 0], [0.04, 0], [0.08, 0.05], [0.17, 0.06], [0.17, 0.11], [0.15, 0.13], [-SKIN + 0.12, 0.14]]); for (const s of [-1, 1]) { G.box(x + s * (w / 2 + 0.05) - 0.08, x + s * (w / 2 + 0.05) + 0.08, y - 0.4, y - 0.13, SKIN - 0.02, SKIN + 0.1); G.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8, 1, false).rotateZ(Math.PI / 2).translate(x + s * (w / 2 + 0.05), y - 0.38, SKIN + 0.06)) } }

// A front in relief, three times: as seen from across the street, made with the page; from there again, as seen from over
// the roofs, where what is smaller than a hand's breadth or two can't be told (thinShape.mjs); and from near by, eight times as much. That
// one is made when somebody comes close, off the main thread (reliefWorker.mjs), and dropped when he is well away: all of
// Nizami at once took 6 s of the start and 350 MB.
// paint(G, panes, on): draws it on a builder; G.fine: from near by. It puts the glass of the storeys on panes, [x0, x1, y0,
// y1, z, seed, and its window's x0, x1, y0, y1, and, where it stands askew, z at its right side]. on(f): f the first time
// (what puts up shop windows and lettering, once and for all) and nothing the other, so both must ask for the same.
// name, args: what the worker needs to make the same front, with y; at: metres east and north -> [x, z]; y: the paving's height.
// tint: other colours for the kit's own. panes: these in place of painted ones.
// wash: where lights shine on single piers and not on whole storeys: [below this height down it, from this one up, over so many metres].
// deep: some of it is set back more than half a metre, open to the sky above this height and under a porch below it;
// mirror: the colour of coated glass
// -> { group, materials, update(night 0..1, hour), far(eye, zoom: above 1 for a wide lens, below for a long one) }
const AFAR = [190, 200], THIN = [0.2, 0.2, 0.12] // m: thin beyond here (the gap as below); corners this close along, up and out of the wall are one
const NEAR = [62, 55], MAKE = 95, DROP = 140 // m: shown from near by up to here (the gap keeps it from switching to and fro), made, dropped
const none = () => {}, isIron = k => k === METAL || k === LEAF, isStone = k => !isIron(k)
let nearOnly = false
export function near(build) { nearOnly = true; try { return build() } finally { nearOnly = false } } // for the worker: a front's build function gives nearParts()

// the corners that `use` wants, bent round the strip: { attribute: [array, numbers a corner, normalised] }
export function place(strip, at, y, G, use) {
	let n = 0; for (const k of G.kind) if (use(k)) n++
	const pos = new Float32Array(n * 3), aP = new Float32Array(n * 3), normal = new Int8Array(n * 4), aN = new Int8Array(n * 4), aT = new Int16Array(n * 2), color = new Uint8Array(n * 4), aK = new Uint8Array(n * 4), B = v => Math.round(v * 127)
	const O = at([0, 0]), ex = at([1, 0])[0] - O[0], ez = at([0, 1])[1] - O[1]; let last = NaN, b = null
	for (let i = 0, c = 0; i < G.kind.length; i++) {
		if (!use(G.kind[i])) continue
		const x = G.pos[i * 3], h = G.pos[i * 3 + 1], z = G.pos[i * 3 + 2], nx = G.nor[i * 3], ny = G.nor[i * 3 + 1], nz = G.nor[i * 3 + 2], p = c * 3, q = c * 4; c++
		if (x !== last) { b = strip.bend(x); last = x }
		pos[p] = O[0] + (b.p[0] + b.n[0] * z) * ex; pos[p + 1] = y + h; pos[p + 2] = O[1] + (b.p[1] + b.n[1] * z) * ez; aP[p] = x; aP[p + 1] = h; aP[p + 2] = z
		normal[q] = B(b.t[0] * nx + b.n[0] * nz); normal[q + 1] = B(ny); normal[q + 2] = B(-(b.t[1] * nx + b.n[1] * nz)); normal[q + 3] = 127
		aN[q] = B(nx); aN[q + 1] = B(ny); aN[q + 2] = B(nz); aN[q + 3] = 127; aT[p / 3 * 2] = Math.round(b.t[0] * 32767); aT[p / 3 * 2 + 1] = Math.round(-b.t[1] * 32767)
		for (let j = 0; j < 3; j++) color[q + j] = Math.min(255, Math.round(G.col[i * 3 + j] * 255)); color[q + 3] = 255; aK[q] = Math.round(G.kind[i] / 10 * 255); aK[q + 3] = 255
	}
	return { position: [pos, 3], normal: [normal, 4, true], aP: [aP, 3], aN: [aN, 4, true], aT: [aT, 2, true], color: [color, 4, true], aK: [aK, 4, true] }
}
export const geometry = o => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(o)) g.setAttribute(k, new THREE.BufferAttribute(...a)); return g }
export const picture = R => { const t = new THREE.DataTexture(R.data, R.w, R.h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t }
const reliefOf = (strip, G, px) => relief(strip.END, G.pos, i => G.kind[i * 3] < GLOWING, px)
// all of the front as seen from near by, nothing in it but arrays
function nearParts(strip, { paint, tint, at, y }) {
	const G = builder(strip), panes = []; G.tint = tint; paint(G, panes, () => none)
	return { relief: reliefOf(strip, G), stone: place(strip, at, y, G, isStone), iron: place(strip, at, y, G, isIron), triangles: G.kind.length / 3, glass: panes.length }
}

// the worker's queue, one front at a time, the nearest first; without a worker the page makes them itself
const wanted = new Set(); let worker = null, busy = null
function next() {
	if (busy || !wanted.size) return
	const job = busy = [...wanted].sort((a, b) => a.d - b.d)[0]; wanted.delete(job)
	const done = parts => { busy = null; job.got(parts); next() }, here = why => { if (why) console.warn('reliefWorker', why); worker = false; done(nearParts(job.strip, job.o)) }
	if (worker === null) try { worker = new Worker(new URL('./reliefWorker.mjs?v=5', import.meta.url), { type: 'module' }) } catch (e) { return here(e) }
	if (!worker) return void setTimeout(here, 0)
	const O = job.o.at([0, 0]); worker.onmessage = e => e.data.error ? here(e.data.error) : done(e.data); worker.onerror = e => { e.preventDefault(); worker.terminate(); here(e.message || 'did not start') }
	worker.postMessage({ name: job.name, args: job.o.args, y: job.o.y, O, ex: job.o.at([1, 0])[0] - O[0], ez: job.o.at([0, 1])[1] - O[1] })
}

// the glass of the panes as place() gives it, with each one's window and seed
export function glassParts(strip, at, y, panes) {
	const cuts = builder(strip).cuts, P = { pos: [], nor: [], col: [], kind: [] }, W = [], Q = []
	for (const [x0, x1, y0, y1, z, s, a, b, c, d, e = z] of panes) { const X = cuts(x0, x1), l = Math.hypot(e - z, x1 - x0); for (let i = 1; i < X.length; i++) for (const [x, v] of [[X[i - 1], y0], [X[i], y0], [X[i], y1], [X[i - 1], y0], [X[i], y1], [X[i - 1], y1]]) { P.pos.push(x, v, z + (e - z) * (x - x0) / (x1 - x0)); P.nor.push((z - e) / l, 0, (x1 - x0) / l); P.col.push(1, 1, 1); P.kind.push(0); W.push(a, b, c, d); Q.push(s) } }
	const { position, normal, aP, aT } = place(strip, at, y, P, () => true)
	return { position, normal, aP, aT, aW: [new Float32Array(W), 4], aS: [new Float32Array(Q), 1] }
}

export function front(name, strip, o) {
	if (nearOnly) return nearParts(strip, o)
	const { paint, tint, at, y, wash = [0, 0, 0], deep = 0, mirror = 0 } = o, G = builder(strip, false), painted = []; G.tint = tint; paint(G, painted, f => f)
	const panes = o.panes || painted, rough = picture(reliefOf(strip, G, 0.07)), uRelief = { value: rough }, uFlood = { value: 0 }, uNight = { value: 0 }, uOn = { value: 0.5 }, group = new THREE.Group(); group.name = name
	const mat = stoneMaterial(uRelief, strip.END, uFlood, wash, deep), solid = (what, g) => { const m = new THREE.Mesh(g, mat); m.name = what; m.receiveShadow = true; group.add(m); return m }
	const empty = () => geometry(place(strip, at, y, { kind: [] }, isStone)), body = solid('stone-near', empty()), iron = solid('iron-near', empty()), farBody = solid('stone-far', geometry(place(strip, at, y, G, () => true))), away = solid('stone-away', empty()); body.visible = iron.visible = away.visible = false
	let thin = false; ask(farBody.geometry, { on: 'aP', cell: THIN, apart: 'color', spare: 0.02, bars: [METAL, LEAF].map(k => Math.round(k / 10 * 255)) }, ([o]) => { away.geometry = o.away; thin = true })
	const glass = new THREE.Mesh(geometry(glassParts(strip, at, y, panes)), glassMaterial(uRelief, strip.END, uNight, uOn, deep, mirror)); glass.receiveShadow = true; group.add(glass)
	const marks = Array.from({ length: Math.ceil(strip.END / 4) + 1 }, (_, i) => at(strip.bend(Math.min(strip.END, i * 4)).p)) // along the front, to tell how far off the eye is
	group.userData = { triangles: 0, glass: painted.length, afar: G.kind.length / 3 }
	const swap = (parts, t) => { for (const [m, a] of [[body, parts?.stone], [iron, parts?.iron]]) { m.geometry.dispose(); m.geometry = a ? geometry(a) : empty() } if (uRelief.value !== rough) uRelief.value.dispose(); uRelief.value = t; group.userData.triangles = parts?.triangles || 0 }
	let state = 'none' // the one from near by: none, asked, here
	const job = { name, strip, o, d: 0, got(parts) { if (job.d > DROP) { state = 'none'; return } state = 'here'; swap(parts, picture(parts.relief)) } }
	return {
		group, materials: [mat, glass.material],
		update(night, hour) { uFlood.value = night; uNight.value = night; uOn.value = hour < 1 ? 0.3 : hour < 6 ? 0.06 : hour < 8 ? 0.3 : 0.6 },
		far(eye, zoom = 1) {
			const d = job.d = Math.min(...marks.map(q => Math.hypot(q[0] - eye.x, y + 6 - eye.y, q[1] - eye.z))) * zoom
			if (state === 'none' && d < MAKE) { state = 'asked'; wanted.add(job); next() } else if (d > DROP && state === 'asked' && wanted.delete(job)) state = 'none'; else if (d > DROP && state === 'here') { state = 'none'; swap(null, rough) }
			const close = state === 'here' && d < NEAR[body.visible ? 0 : 1]; body.visible = iron.visible = close; away.visible = thin && !close && d > AFAR[away.visible ? 0 : 1]; farBody.visible = !close && !away.visible
		},
	}
}

// the wall itself, from the pavement up to `top`: a grid with the openings left out, their sides, and the stone and the
// moulding over the arched ones. hole: { x0, x1, y0, y1, arch, rise: an arch flatter than half a circle, back: how far in
// its sides go, open: seen from behind too, kind: 'real' leaves it wholly to someone else }
export function pierce(G, strip, holes, top) {
	const uniq = a => a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 1e-4), X = uniq([0, strip.END, ...strip.ARCS.flatMap(a => G.cuts(...a)), ...holes.flatMap(h => [h.x0, h.x1])]), Y = uniq([-0.6, 0.55, top, ...holes.flatMap(h => [h.y0, h.y1])])
	for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const cx = (X[i] + X[i - 1]) / 2, cy = (Y[j] + Y[j - 1]) / 2; if (holes.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue; G.as(WALL, cy < 0.55 ? BASE : STONE); G.quad([X[i - 1], Y[j - 1], SKIN], [X[i], Y[j - 1], SKIN], [X[i], Y[j], SKIN], [X[i - 1], Y[j], SKIN], [0, 0, 1]) }
	for (const h of holes) { // the sides of the openings, and the stone over the arched ones
		if (h.kind === 'real') continue; G.as(CARVED, STONE); const { x0, x1, y0 } = h, r = (x1 - x0) / 2, rise = h.rise ?? r, y1 = h.arch ? h.y1 - rise : h.y1, c = (x0 + x1) / 2, B = h.back ?? 0
		G.quad([x0, y0, B], [x0, y0, SKIN], [x0, y1, SKIN], [x0, y1, B], [1, 0, 0]); G.quad([x1, y0, B], [x1, y0, SKIN], [x1, y1, SKIN], [x1, y1, B], [-1, 0, 0]); const C = G.cuts(x0, x1); for (let i = 1; i < C.length; i++) { G.quad([C[i - 1], y0, 0], [C[i], y0, 0], [C[i], y0, SKIN], [C[i - 1], y0, SKIN], [0, 1, 0]); if (!h.arch) G.quad([C[i - 1], y1, 0], [C[i], y1, 0], [C[i], y1, SKIN], [C[i - 1], y1, SKIN], [0, -1, 0]) }
		if (h.arch) for (let i = 0; i < 18; i++) { const p = k => { const a = Math.PI * (1 - k / 18), u = Math.cos(a) / r, v = Math.sin(a) / rise, l = Math.hypot(u, v); return [c + Math.cos(a) * r, y1 + Math.sin(a) * rise, [-u / l, -v / l, 0]] }, [ax, ay, na] = p(i), [bx, by, nb] = p(i + 1); G.quad([ax, ay, B], [bx, by, B], [bx, by, SKIN], [ax, ay, SKIN], na, nb, nb, na); G.as(WALL, STONE); G.quad([ax, ay, SKIN], [bx, by, SKIN], [bx, h.y1, SKIN], [ax, h.y1, SKIN], [0, 0, 1]); G.as(CARVED, TRIMS); for (const [u, v, z0, z1] of [[0, 0.17, 0.06, 0.06], [0.17, 0.25, 0.06, 0.1], [0.25, 0.25, 0.1, 0]]) { const q = (k, d, z) => { const a = Math.PI * (1 - k / 18); return [c + Math.cos(a) * (r + d), y1 + Math.sin(a) * (rise + d), SKIN + z] }; const mid = Math.PI * (1 - (i + 0.5) / 18); G.quad(q(i, u, z0), q(i + 1, u, z0), q(i + 1, v, z1), q(i, v, z1), u === v ? [Math.cos(mid), Math.sin(mid), 0] : [0, 0, 1]) } }
	}
}

export const SHOP = { w: 3.5, top: 3.98, glass: 3.05 } // a shop window's place in the wall
export const shopHole = (x, w = SHOP.w) => ({ x0: x - w / 2, x1: x + w / 2, y0: -0.6, y1: SHOP.top, kind: 'shop' })
// b: nizamiCore.mjs' shop; shop, sign: what draws its glass and lettering (nizami.mjs)
export function shopFront(G, b, x, shop, sign, w = SHOP.w) {
	const h = w / 2, top = SHOP.glass, a = x - h, e = x + h, dw = b.door ? 1.15 : 0, m = e - dw
	G.as(CARVED, TRIMS); G.frame(a, e, -0.6, SHOP.top, [[0.12, 0], [0.12, 0.04], [0.02, 0.055], [0, 0.03], [0, 0]])
	shop(a, m, b.door ? 0.1 : 0.45, top, b.kind); if (dw) shop(m, e, 0.06, top, b.kind)
	G.as(METAL, GREY); const f = (x0, x1, y0, y1) => { for (const [p, q, r, s] of [[x0, x1, y0, y0 + 0.06], [x0, x1, y1 - 0.06, y1], [x0, x0 + 0.05, y0 + 0.06, y1 - 0.06], [x1 - 0.05, x1, y0 + 0.06, y1 - 0.06]]) G.box(p, q, r, s, 0.05, 0.13) }
	f(a, m, b.door ? 0.1 : 0.45, top); if (dw) { f(m, e, 0.04, 2.35); f(m, e, 2.35, top); G.as(PAINTED, 0xc8c8c4); G.box(m + 0.13, m + 0.16, 0.8, 1.5, 0.15, 0.18) }
	G.as(CARVED, BASE); G.box(a, m, -0.6, b.door ? 0.1 : 0.45, 0, 0.2); if (dw) G.box(m, e, -0.6, 0.04, 0, SKIN + 0.1)
	G.as(PAINTED, GREY); G.box(a, e, top, SHOP.top, 0, 0.17); sign(x - h * 0.92, x + h * 0.92, top + 0.1, SHOP.top - 0.1, 0.185, b)
	if (G.fine) for (const s of G.as(METAL, IRON) && [-0.9, 0, 0.9]) { G.geo(tube([[x + s, SHOP.top + 0.12, SKIN], [x + s, SHOP.top + 0.2, SKIN + 0.2], [x + s, SHOP.top + 0.13, SKIN + 0.34]], 0.012, 6, 5)); G.geo(new THREE.CylinderGeometry(0.03, 0.065, 0.12, 10).rotateX(0.7).translate(x + s, SHOP.top + 0.08, SKIN + 0.37)) }
}

export const barredHole = x => ({ x0: x - 0.65, x1: x + 0.65, y0: 1, y1: 3.1, kind: 'barred' })
export function barred(G, panes, h) { // a window behind iron bars
	const c = (h.x0 + h.x1) / 2
	G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, h.y0, h.y1, SURROUND); sill(G, c, h.y0, 1.3); panes.push([h.x0, h.x1, h.y0, h.y1, 0.06, c, h.x0, h.x1, h.y0, h.y1]); G.as(METAL, IRON); for (let i = 1; i < 9; i++) { const x = h.x0 + 1.3 * i / 9; G.box(x - 0.009, x + 0.009, h.y0, h.y1, 0.2, 0.218) } for (const y of [1.3, 2.05, 2.8]) G.box(h.x0, h.x1, y - 0.012, y + 0.012, 0.195, 0.224)
}
export const doorHole = x => ({ x0: x - 1.15, x1: x + 1.15, y0: -0.6, y1: 3.75, kind: 'portal', arch: 1 })
export function doorway(G, panes, h) { // panelled leaves under a fanlight, columns and a great keystone by them
	const c = (h.x0 + h.x1) / 2
	G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 0, 2.62, 0.02, 0.07); for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 0.75], [0.9, 1.7], [1.85, 2.45]]) { G.as(PAINTED, 0x4a2b1a); G.frame(c + s * 0.56 - 0.36, c + s * 0.56 + 0.36, y0, y1, [[0.06, 0], [0.05, 0.03], [0, 0.03], [-0.03, 0]], false, 0.07); G.box(c + s * 0.56 - 0.24, c + s * 0.56 + 0.24, y0 + 0.12, y1 - 0.12, 0.07, 0.1) } G.as(METAL, 0x9a7a3a); G.box(c + 0.06, c + 0.09, 1.05, 1.4, 0.1, 0.15); G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 2.6, 2.74, 0.02, 0.14); panes.push([h.x0, h.x1, 2.74, h.y1, 0.05, c, h.x0, h.x1, 0, h.y1]); for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; G.as(METAL, IRON); G.geo(tube([[c, 2.75, 0.08], [c + Math.cos(a) * 1.13, 2.62 + Math.sin(a) * 1.1, 0.08]], 0.012, 1, 4)) }
	doorStone(G, h)
}
export function doorStone(G, h) {
	const c = (h.x0 + h.x1) / 2
	scroll(G, c, h.y1 + 0.42, 0.3, 0.75, 0.3); G.as(CARVED, TRIMS); for (const s of [-1, 1]) { G.box(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 0.5, 2.5, SKIN - 0.02, SKIN + 0.08); G.mould(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 2.48, [[0.08, 0], [0.12, 0.04], [0.15, 0.1], [0.15, 0.16], [0, 0.18]]) } G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0.03, 0, SKIN + 0.28)
}

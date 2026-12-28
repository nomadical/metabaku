// Draws Nizami 50 (layout and sources: nizami50Core.mjs) in relief: frames, pediments, scrolled brackets, a round corner
// with fluted columns, iron balconies, window frames one can see the depth of, and what has been hung on it since.
// Everything is built on the flat strip and bent round the corner at the end. The city's shadow map is far too coarse
// for a sill (1.8 m a pixel): the shader finds the sun's shadows, the hollows and the dirt from the strip's own relief.
import * as THREE from 'three'
import * as K from './nizami50Core.mjs?v=1'

const STONE = 0xd6bc94, TRIMS = 0xdfc9a5, BASE = 0xa9967a, IRON = 0x17181a, PVC = 0xe9e8e3, WOOD = 0x8a4a22, GREY = 0x3b3c40
const WALL = 0, CARVED = 1, PAINTED = 2, METAL = 3, LEAF = 4 // what a surface is made of

function builder() { // triangles on the strip: position, normal, colour, what it is made of
	const pos = [], nor = [], col = [], kind = [], c = new THREE.Color(), v = new THREE.Vector3(), stack = []
	let m = null, nm = null, k = WALL, rgb = [1, 1, 1]
	const G = {
		pos, nor, col, kind,
		as(kd, hex, light = 1) { k = kd; c.set(hex); rgb = [c.r * light, c.g * light, c.b * light]; return G },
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
		cuts(x0, x1) { const X = [x0]; if (!m) { const n0 = Math.max(x0, K.ARC0), n1 = Math.min(x1, K.ARC1); if (n1 > n0) { const n = Math.ceil((n1 - n0) / 0.16); for (let i = 0; i <= n; i++) { const x = n0 + (n1 - n0) * i / n; if (x > X.at(-1) + 1e-4 && x < x1 - 1e-4) X.push(x) } } } X.push(x1); return X },
		box(x0, x1, y0, y1, z0, z1) {
			const X = G.cuts(x0, x1)
			for (let i = 1; i < X.length; i++) { const a = X[i - 1], b = X[i]; G.quad([a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1], [0, 0, 1]); G.quad([a, y1, z0], [b, y1, z0], [b, y1, z1], [a, y1, z1], [0, 1, 0]); G.quad([a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1], [0, -1, 0]) }
			G.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); G.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0])
		},
		// a moulding along the wall: P its section from the bottom up, [out, up]; its ends turn back to the wall
		mould(x0, x1, y, P, back = true, z = K.SKIN) {
			const X = G.cuts(x0, x1), N = normals(P)
			for (let j = 1; j < P.length; j++) {
				const [a, b] = [P[j - 1], P[j]], [na, nb] = N[j - 1], A = [0, na[1], na[0]], B = [0, nb[1], nb[0]], e = back ? 1 : 0
				for (let i = 1; i < X.length; i++) { const l = X[i - 1], r = X[i], L = i === 1 ? e : 0, Q = i === X.length - 1 ? e : 0; G.quad([l - L * a[0], y + a[1], z + a[0]], [r + Q * a[0], y + a[1], z + a[0]], [r + Q * b[0], y + b[1], z + b[0]], [l - L * b[0], y + b[1], z + b[0]], A, A, B, B) }
				if (back) for (const [x, s] of [[x0, -1], [x1, 1]]) G.quad([x + s * a[0], y + a[1], z - 0.02], [x + s * a[0], y + a[1], z + a[0]], [x + s * b[0], y + b[1], z + b[0]], [x + s * b[0], y + b[1], z - 0.02], [s * na[0], na[1], 0], undefined, [s * nb[0], nb[1], 0], [s * nb[0], nb[1], 0])
			}
		},
		// a frame round an opening, P: [away from it, out]; open: none along the bottom
		frame(x0, x1, y0, y1, P, open = true, z = K.SKIN) {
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
const curve = (x0, y0, x1, y1, s, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return s > 0 ? [x0 + (x1 - x0) * Math.sin(a), y0 + (y1 - y0) * (1 - Math.cos(a))] : [x0 + (x1 - x0) * (1 - Math.cos(a)), y0 + (y1 - y0) * Math.sin(a)] })
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
const tube = (P, r, n = 12, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, k)
const COURSE = [[0, 0], [0.03, 0.02], ...curve(0.03, 0.03, 0.12, 0.13, -1), [0.12, 0.16], [0.17, 0.16], [0.17, 0.25], [0.14, 0.28], [0, 0.32]]
const SURROUND = [[0, 0], [0, 0.05], [0.07, 0.05], [0.075, 0.075], [0.15, 0.075], ...curve(0.16, 0.08, 0.2, 0.12, 1, 3), [0.23, 0.12], [0.23, 0]].reverse()

function scroll(G, x, y, w, h, d) { // a bracket: a big volute above, a small one below, a leaf down its face; y its top
	G.at(T(x, y, K.SKIN), () => {
		const S = []; for (let i = 0; i <= 22; i++) { const u = i / 22; S.push([d * (0.16 + 0.84 * Math.pow(1 - u, 1.25) * (0.86 + 0.14 * Math.cos(u * 5))) + (u > 0.8 ? 0.05 * Math.sin((u - 0.8) / 0.2 * Math.PI) : 0), -h * u]) }
		G.as(CARVED, TRIMS); G.box(-w / 2 - 0.03, w / 2 + 0.03, -0.08, 0, 0, d + 0.04)
		for (let i = 1; i < S.length; i++) { const [a, b] = [S[i - 1], S[i]], l = Math.hypot(b[1] - a[1], b[0] - a[0]), n = [0, (b[0] - a[0]) / l, -(b[1] - a[1]) / l]; for (const [p, q, e] of [[-0.5, -0.3, 0], [-0.3, 0.3, 0.03], [0.3, 0.5, 0]]) G.quad([p * w, a[1], a[0] - e], [q * w, a[1], a[0] - e], [q * w, b[1], b[0] - e], [p * w, b[1], b[0] - e], n); for (const s of [-1, 1]) { G.quad([s * w / 2, a[1], 0], [s * w / 2, a[1], a[0]], [s * w / 2, b[1], b[0]], [s * w / 2, b[1], 0], [s, 0, 0]); G.quad([s * 0.3 * w, a[1], a[0] - 0.03], [s * 0.3 * w, a[1], a[0]], [s * 0.3 * w, b[1], b[0]], [s * 0.3 * w, b[1], b[0] - 0.03], [-s, 0, 0]) } }
		for (const s of [-1, 1]) for (const [r, cy, cz] of [[Math.min(0.42 * d, 0.2 * h), -0.08 - Math.min(0.42 * d, 0.2 * h), d * 0.62], [0.13 * h * 0.8, -h * 0.87, d * 0.17]]) { G.geo(new THREE.TorusGeometry(r * 0.78, r * 0.16, 5, 14).rotateY(Math.PI / 2).translate(s * w / 2, cy, cz)); G.geo(new THREE.SphereGeometry(r * 0.32, 8, 6).translate(s * w / 2, cy, cz)) }
		for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.13, q = S[Math.round(u * 22)]; for (const s of [-1, 0, 1]) G.geo(new THREE.SphereGeometry(1, 7, 5).scale(w * 0.13, h * 0.075, 0.035).rotateZ(s * -0.5).translate(s * w * 0.17, q[1] - Math.abs(s) * 0.02, q[0] + 0.005)) }
	})
}
function pediment(G, x, y, w, rise, d = 0.3) { // a triangle over a window, with relief in its field; y its foot
	const h = w / 2, a = Math.atan2(rise, h), L = Math.hypot(h, rise), P = [[0, 0], [0.05, 0.02], [0.06, 0.06], ...curve(0.07, 0.07, d - 0.06, 0.12, -1, 4), [d, 0.13], [d, 0.19], [0, 0.21]]
	G.as(CARVED, TRIMS); G.mould(x - h, x + h, y, [[0, 0], [0.05, 0], [0.07, 0.04], [d - 0.08, 0.07], [d, 0.09], [d, 0.15], [0, 0.16]])
	G.at(T(x, y + 0.15, 0), () => {
		G.tri([-h, 0, K.SKIN + 0.05], [h, 0, K.SKIN + 0.05], [0, rise, K.SKIN + 0.05], [0, 0, 1])
		for (const s of [-1, 1]) G.at(T(s * (h + d * 0.8), -0.1, 0).multiply(new THREE.Matrix4().makeRotationZ(s * -a)), () => { const l = L + d * 0.8; s < 0 ? G.mould(0, l + 0.01, 0, P, false) : G.mould(-l - 0.01, 0, 0, P, false); const e = s < 0 ? 0 : 0; for (let j = 1; j < P.length; j++) G.quad([e, P[j - 1][1], K.SKIN], [e, P[j - 1][1], K.SKIN + P[j - 1][0]], [e, P[j][1], K.SKIN + P[j][0]], [e, P[j][1], K.SKIN], [s, 0, 0]) })
		G.geo(new THREE.SphereGeometry(0.1, 10, 7).scale(1, 1.2, 0.6).translate(0, rise * 0.4, K.SKIN + 0.07))
		for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.geo(new THREE.SphereGeometry(0.07 - i * 0.012, 7, 5).scale(1.7, 0.8, 0.5).rotateZ(s * 0.35).translate(s * (0.17 + i * 0.14), rise * (0.3 - i * 0.06), K.SKIN + 0.06))
	})
}
function balusters(G, x0, x1, y, z, side = true) { // an iron rail: bars with scrolls and rings between them; back to the wall at its ends
	G.as(METAL, IRON); const H = 0.98
	for (const [a, r] of [[0.06, 0.013], [0.2, 0.01], [H - 0.16, 0.01], [H, 0.024]]) { G.box(x0, x1, y + a - r, y + a + r, z - r * 1.3, z + r * 1.3); if (side) for (const x of [x0, x1]) G.box(x - r, x + r, y + a - r, y + a + r, K.SKIN - 0.02, z) }
	const n = Math.max(2, Math.round((x1 - x0) / 0.125)), post = (x, z, r) => G.box(x - r, x + r, y, y + H, z - r, z + r)
	for (let i = 0; i <= n; i++) {
		const x = x0 + (x1 - x0) * i / n; post(x, z, i % n ? 0.0075 : 0.018)
		if (i < n) { const c = x + (x1 - x0) / n / 2; G.geo(new THREE.TorusGeometry(0.047, 0.0065, 4, 10).translate(c, y + 0.13, z)); G.geo(new THREE.TorusGeometry(0.047, 0.0065, 4, 10).translate(c, y + H - 0.08, z)); if (i % 2) for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(0.05, 0.0065, 4, 10, Math.PI * 1.5).rotateZ(s * 0.8).translate(c + s * 0.012, y + 0.51 + s * 0.1, z)) }
	}
	if (side) for (const x of [x0, x1]) for (let k = 1, m = Math.round((z - K.SKIN) / 0.125); k < m; k++) post(x, K.SKIN + (z - K.SKIN) * k / m, 0.0075)
}
function plants(G, x0, x1, y, z, seed) { // boxes of green hung on the rail
	const rnd = i => { const v = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return v - Math.floor(v) }
	for (let x = x0, j = 0; x < x1 - 0.5; x += 0.72, j++) {
		if (rnd(j) < 0.3) continue
		G.as(PAINTED, rnd(j + 9) < 0.5 ? 0x7c4a34 : 0x5b5f58); G.box(x, x + 0.6, y, y + 0.17, z, z + 0.18)
		for (let i = 0; i < 46; i++) { const a = rnd(i + j * 60), b = rnd(i * 3 + j * 60 + 1), c = rnd(i * 5 + j * 60 + 2), r = 0.055 + 0.05 * c, drop = c > 0.55 ? -0.3 * a : 0.16 * a; G.as(LEAF, i % 11 === 0 ? [0xb23a48, 0xd9d2c4, 0xc7603a][j % 3] : [0x3d5a2a, 0x4e6b32, 0x2f4a24, 0x63803d][i % 4], 0.75 + 0.5 * a); G.at(T(x + 0.6 * b, y + 0.17 + drop, z + 0.09 + (c > 0.55 ? 0.1 : 0.16 * (a - 0.5))).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a * 6, b * 6, c * 6))), () => { G.tri([-r, 0, 0], [r, 0, 0], [0, r * 1.5, 0.02], [0, 0.6, 0.8]); G.tri([-r, 0, 0], [0, -r * 1.3, 0.02], [r, 0, 0], [0, 0.6, 0.8]) }) }
	}
}
function balcony(G, x, y, w, d, seed, brackets = true) { // y: its floor
	G.as(CARVED, TRIMS); G.mould(x - w / 2 + 0.16, x + w / 2 - 0.16, y - 0.3, [[0, 0], [d - 0.36, 0], [d - 0.34, 0.05], ...curve(d - 0.33, 0.06, d - 0.2, 0.17, -1, 4), [d - 0.16, 0.18], [d - 0.16, 0.28], [d - 0.18, 0.3], [0, 0.3]])
	if (brackets) for (const s of [-1, 1]) scroll(G, x + s * (w / 2 - 0.42), y - 0.3, 0.3, 1.15, d - 0.4)
	balusters(G, x - w / 2 + 0.07, x + w / 2 - 0.07, y, K.SKIN + d - 0.23)
	if (seed % 3 !== 2) plants(G, x - w / 2 + 0.2, x + w / 2 - 0.1, y + 0.72, K.SKIN + d - 0.21, seed)
}
function cooler(G, x, y, seed) { // an air conditioner's outdoor unit on its brackets
	const w = 0.84, h = 0.58, z = K.SKIN + 0.14, d = 0.3
	G.as(PAINTED, [0xd9d7cf, 0xcfcabb, 0xe2e1dc][seed % 3]); G.box(x - w / 2, x + w / 2, y, y + h, z, z + d); G.box(x - w / 2 - 0.012, x + w / 2 + 0.012, y + h, y + h + 0.025, z - 0.01, z + d + 0.015)
	G.as(PAINTED, 0x24262a); G.geo(new THREE.CircleGeometry(0.235, 26).translate(x - 0.12, y + h / 2, z + d + 0.004))
	G.as(PAINTED, 0xb9b7b0); for (const r of [0.06, 0.115, 0.17, 0.235]) G.geo(new THREE.TorusGeometry(r, 0.0055, 4, 26).translate(x - 0.12, y + h / 2, z + d + 0.014)); for (let i = 0; i < 5; i++) G.geo(new THREE.BoxGeometry(0.17, 0.07, 0.004).rotateX(0.4).translate(0.11, 0, 0).rotateZ(i * 1.257).translate(x - 0.12, y + h / 2, z + d + 0.007))
	for (let i = 0; i < 9; i++) G.box(x + 0.2, x + 0.38, y + 0.08 + i * 0.05, y + 0.095 + i * 0.05, z + d, z + d + 0.006)
	G.as(METAL, 0x55534e); for (const s of [-0.3, 0.3]) { G.box(x + s - 0.02, x + s + 0.02, y - 0.04, y, K.SKIN, z + d + 0.02); G.geo(tube([[x + s, y - 0.02, z + d - 0.04], [x + s, y - 0.32, K.SKIN]], 0.012, 1, 4)) }
	G.as(PAINTED, 0xcac5b8); G.geo(tube([[x + w / 2, y + 0.12, z + 0.1], [x + w / 2 + 0.09, y + 0.08, z + 0.02], [x + w / 2 + 0.11, y - 0.3, K.SKIN + 0.03], [x + w / 2 + 0.1, y - 1.1, K.SKIN + 0.025]], 0.02, 10, 6))
}
function column(G, x, y0, y1, r) { // on its pedestal, fluted, under a leafed capital
	G.as(CARVED, TRIMS); const z = K.SKIN + 0.12, cap = 0.75, foot = y0 + 1.25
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
function pilaster(G, x, y0, y1, w) {
	G.as(CARVED, TRIMS); G.box(x - w / 2 - 0.06, x + w / 2 + 0.06, y0, y0 + 0.95, K.SKIN - 0.02, K.SKIN + 0.17); G.mould(x - w / 2 - 0.06, x + w / 2 + 0.06, y0 + 0.93, [[0, 0], [0.04, 0.02], [0.08, 0.06], [0.08, 0.1], [0, 0.12]], true, K.SKIN + 0.17); G.box(x - w / 2 - 0.05, x + w / 2 + 0.05, y0 + 1.05, y0 + 1.22, K.SKIN - 0.02, K.SKIN + 0.15)
	G.box(x - w / 2, x + w / 2, y0 + 1.22, y1 - 0.5, K.SKIN - 0.02, K.SKIN + 0.07); for (let i = 0; i <= 5; i++) { const c = x - w / 2 + 0.035 + (w - 0.07) * i / 5; G.box(c - 0.02, c + 0.02, y0 + 1.4, y1 - 0.65, K.SKIN + 0.07, K.SKIN + 0.105) }
	G.mould(x - w / 2, x + w / 2, y1 - 0.5, [[0.09, 0], [0.1, 0.03], [0.08, 0.06], [0.08, 0.3], [0.2, 0.42], [0.2, 0.5], [0, 0.5]]); for (let i = 0; i < 4; i++) G.geo(new THREE.SphereGeometry(1, 7, 6).scale(0.055, 0.15, 0.05).translate(x + (i - 1.5) * w / 4, y1 - 0.29, K.SKIN + 0.11)); for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(0.06, 0.022, 5, 12).translate(x + s * w * 0.48, y1 - 0.14, K.SKIN + 0.2))
}
function joinery(G, panes, o, seed) { // a window's frame and sashes, set back in the wall; its panes go to the glass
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
const RELIEF = `uniform sampler2D hRelief; varying vec3 hP; varying vec2 hT;
	vec4 hAt(vec2 p) { vec4 t = textureLod(hRelief, vec2(p.x / ${num(K.END)}, (p.y - ${num(K.Y0)}) / ${num(K.YR)}), 0.0); t.rgb = t.rgb * ${num(K.ZR)} + ${num(K.Z0)}; return t; }
	float hHollow(vec3 p) { vec4 t = hAt(p.xy); return (1.0 - 0.5 * clamp((t.g - p.z) / 0.12, 0.0, 1.0)) * (1.0 - 0.6 * clamp((t.b - p.z) / 0.55, 0.0, 1.0)); }
	// the sun over the strip: 0 where the relief stands between it and p. A bracket or a sill counts as solid back to the wall
	float hSun(vec3 p, vec3 l) {
		if (l.z < 0.02) return 0.0;
		float len = min((1.75 - p.z) / l.z, 3.2), lit = 1.0, j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
		for (int i = 0; i < 44; i++) { float s = (float(i) + 0.5 + 0.5 * j) / 44.0; s = 0.03 + len * s * (0.3 + 0.7 * s); vec3 q = p + l * s; float over = textureLod(hRelief, vec2(q.x / ${num(K.END)}, (q.y - ${num(K.Y0)}) / ${num(K.YR)}), 0.0).r * ${num(K.ZR)} + ${num(K.Z0)} - q.z; lit = min(lit, 1.0 - smoothstep(0.015, 0.05 + 0.03 * s, over)); if (lit < 0.01) break; }
		return lit;
	}`
const SUNLIT = `#include <lights_fragment_begin>
	#if NUM_DIR_LIGHTS > 0
	{ vec3 w = (vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz; float s = hSun(hP, vec3(dot(w.xz, hT), w.y, dot(w.xz, vec2(-hT.y, hT.x)))); reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s; }
	#endif`
const VERT = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec2 aT; varying vec3 hP; varying vec2 hT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhP = aP; hT = aT;') }

function stoneMaterial(tex, uFlood) {
	const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 })
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { hRelief: { value: tex }, hGrain: { value: grain() }, uFlood }); VERT(sh)
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float hK; varying vec3 hN; attribute vec3 aN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhK = aK * 10.0; hN = aN;')
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
			uniform sampler2D hGrain; uniform float uFlood; varying float hK; varying vec3 hN; ${RELIEF}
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
				hShade = hHollow(hP); hTilt += (hG.rg - 0.5) * 2.0 * stone * 0.55;
			}`)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = hK < 1.5 ? 0.86 + 0.12 * hG.b : hK < 2.5 ? 0.48 : hK < 3.5 ? 0.42 : 0.75;')
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			if (abs(hN.y) < 0.8) { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), T = normalize(cross(up, normal)); normal = normalize(normal + T * hTilt.x + cross(normal, T) * hTilt.y); }`)
			.replace('#include <lights_fragment_begin>', SUNLIT)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			reflectedLight.indirectDiffuse *= hShade; reflectedLight.indirectSpecular *= hShade * hShade;`)
			.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{ float u = 1.0 - fract((hP.y - 4.7) / 4.05); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.36) * uFlood * hShade * (0.08 + 0.62 * u * u * (0.55 + 0.45 * hN.z - 0.35 * hN.y)); }`)
	}
	m.customProgramCacheKey = () => 'nizami50-stone'
	return m
}
function glassMaterial(tex, uNight, uOn) {
	const m = new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.04, envMapIntensity: 1.1 })
	m.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, { hRelief: { value: tex }, uNight, uOn }); VERT(sh)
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
	m.customProgramCacheKey = () => 'nizami50-glass'
	return m
}

// at: metres round the square's ORIGIN -> [x, z]; y: the paving's height; shop: what draws a shop window's glass and
// lettering on the first, straight wall (nizami.mjs). -> { group, update, far }
export function buildNizami50({ at, y, shop, sign, bays }) {
	const t0 = performance.now()
	const G = builder(), panes = [], O = K.openings(), [, F1, F2, F3, FC] = K.FLOORS, S = K.SKIN
	// ---- the wall itself: a grid with the openings left out ----
	const holes = O.map(o => ({ ...o })), shops = [], real = []
	bays.forEach((b, i) => { const x = (i + 0.5) * K.BAY; if (b.t === 'real') { real.push(i); return } if (b.t === 'shop') { shops.push([b, x]); holes.push({ x0: x - K.SHOP.w / 2, x1: x + K.SHOP.w / 2, y0: -0.6, y1: K.SHOP.top, kind: 'shop' }) } else if (b.t === 'portal') holes.push({ x0: x - 1.15, x1: x + 1.15, y0: -0.6, y1: 3.75, kind: 'portal', arch: 1 }); else holes.push({ x0: x - 0.65, x1: x + 0.65, y0: 1, y1: 3.1, kind: 'barred' }) })
	for (const b of K.BAYS) if (b.west) holes.push(b.axis ? { x0: b.x - 1.15, x1: b.x + 1.15, y0: -0.6, y1: 3.75, kind: 'portal', arch: 1 } : { x0: b.x - 0.65, x1: b.x + 0.65, y0: 1, y1: 3.1, kind: 'barred' })
	if (real.length) holes.push({ x0: real[0] * K.BAY, x1: (real.at(-1) + 1) * K.BAY, y0: -0.6, y1: F1 - 0.02, kind: 'real' })
	const uniq = a => a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 1e-4), X = uniq([0, K.END, ...G.cuts(K.ARC0, K.ARC1), ...holes.flatMap(h => [h.x0, h.x1])]), Y = uniq([-0.6, 0.55, FC + 1.3, ...holes.flatMap(h => [h.y0, h.y1])])
	for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const cx = (X[i] + X[i - 1]) / 2, cy = (Y[j] + Y[j - 1]) / 2; if (holes.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue; G.as(WALL, cy < 0.55 ? BASE : STONE); G.quad([X[i - 1], Y[j - 1], S], [X[i], Y[j - 1], S], [X[i], Y[j], S], [X[i - 1], Y[j], S], [0, 0, 1]) }
	for (const h of holes) { // the sides of the openings, and the stone over the arched ones
		if (h.kind === 'real') continue; G.as(CARVED, STONE); const { x0, x1, y0 } = h, r = (x1 - x0) / 2, y1 = h.arch ? h.y1 - r : h.y1, c = (x0 + x1) / 2
		G.quad([x0, y0, 0], [x0, y0, S], [x0, y1, S], [x0, y1, 0], [1, 0, 0]); G.quad([x1, y0, 0], [x1, y0, S], [x1, y1, S], [x1, y1, 0], [-1, 0, 0]); const C = G.cuts(x0, x1); for (let i = 1; i < C.length; i++) { G.quad([C[i - 1], y0, 0], [C[i], y0, 0], [C[i], y0, S], [C[i - 1], y0, S], [0, 1, 0]); if (!h.arch) G.quad([C[i - 1], y1, 0], [C[i], y1, 0], [C[i], y1, S], [C[i - 1], y1, S], [0, -1, 0]) }
		if (h.arch) for (let i = 0; i < 18; i++) { const p = k => { const a = Math.PI * (1 - k / 18); return [c + Math.cos(a) * r, y1 + Math.sin(a) * r, [-Math.cos(a), -Math.sin(a), 0]] }, [ax, ay, na] = p(i), [bx, by, nb] = p(i + 1); G.quad([ax, ay, 0], [bx, by, 0], [bx, by, S], [ax, ay, S], na, nb, nb, na); G.as(WALL, STONE); G.quad([ax, ay, S], [bx, by, S], [bx, h.y1, S], [ax, h.y1, S], [0, 0, 1]); G.as(CARVED, TRIMS); for (const [u, v, z0, z1] of [[0, 0.17, 0.06, 0.06], [0.17, 0.25, 0.06, 0.1], [0.25, 0.25, 0.1, 0]]) { const q = (k, d, z) => { const a = Math.PI * (1 - k / 18); return [c + Math.cos(a) * (r + d), y1 + Math.sin(a) * (r + d), S + z] }; const mid = Math.PI * (1 - (i + 0.5) / 18); G.quad(q(i, u, z0), q(i + 1, u, z0), q(i + 1, v, z1), q(i, v, z1), u === v ? [Math.cos(mid), Math.sin(mid), 0] : [0, 0, 1]) } }
	}
	// ---- the ground floor ----
	for (const [b, x] of shops) {
		const h = K.SHOP.w / 2, top = K.SHOP.glass, a = x - h, e = x + h, dw = b.door ? 1.15 : 0, m = e - dw
		G.as(CARVED, TRIMS); G.frame(a, e, -0.6, K.SHOP.top, [[0.12, 0], [0.12, 0.04], [0.02, 0.055], [0, 0.03], [0, 0]])
		shop(a, m, b.door ? 0.1 : 0.45, top, b.kind); if (dw) shop(m, e, 0.06, top, b.kind)
		G.as(METAL, GREY); const f = (x0, x1, y0, y1) => { for (const [p, q, r, s] of [[x0, x1, y0, y0 + 0.06], [x0, x1, y1 - 0.06, y1], [x0, x0 + 0.05, y0 + 0.06, y1 - 0.06], [x1 - 0.05, x1, y0 + 0.06, y1 - 0.06]]) G.box(p, q, r, s, 0.05, 0.13) }
		f(a, m, b.door ? 0.1 : 0.45, top); if (dw) { f(m, e, 0.04, 2.35); f(m, e, 2.35, top); G.as(PAINTED, 0xc8c8c4); G.box(m + 0.13, m + 0.16, 0.8, 1.5, 0.15, 0.18) }
		G.as(CARVED, BASE); G.box(a, m, -0.6, b.door ? 0.1 : 0.45, 0, 0.2); if (dw) G.box(m, e, -0.6, 0.04, 0, S + 0.1)
		G.as(PAINTED, GREY); G.box(a, e, top, K.SHOP.top, 0, 0.17); sign(x - h * 0.92, x + h * 0.92, top + 0.1, K.SHOP.top - 0.1, 0.185, b)
		G.as(METAL, IRON); for (const s of [-0.9, 0, 0.9]) { G.geo(tube([[x + s, K.SHOP.top + 0.12, S], [x + s, K.SHOP.top + 0.2, S + 0.2], [x + s, K.SHOP.top + 0.13, S + 0.34]], 0.012, 6, 5)); G.geo(new THREE.CylinderGeometry(0.03, 0.065, 0.12, 10).rotateX(0.7).translate(x + s, K.SHOP.top + 0.08, S + 0.37)) }
	}
	for (const h of holes) {
		const c = (h.x0 + h.x1) / 2
		if (h.kind === 'barred') { G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, h.y0, h.y1, SURROUND); sill(c, h.y0, 1.3); panes.push([h.x0, h.x1, h.y0, h.y1, 0.06, c, h.x0, h.x1, h.y0, h.y1]); G.as(METAL, IRON); for (let i = 1; i < 9; i++) { const x = h.x0 + 1.3 * i / 9; G.box(x - 0.009, x + 0.009, h.y0, h.y1, 0.2, 0.218) } for (const y of [1.3, 2.05, 2.8]) G.box(h.x0, h.x1, y - 0.012, y + 0.012, 0.195, 0.224) }
		if (h.kind === 'portal') { // panelled leaves under a fanlight, columns and a great keystone by them
			G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 0, 2.62, 0.02, 0.07); for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 0.75], [0.9, 1.7], [1.85, 2.45]]) { G.as(PAINTED, 0x4a2b1a); G.frame(c + s * 0.56 - 0.36, c + s * 0.56 + 0.36, y0, y1, [[0.06, 0], [0.05, 0.03], [0, 0.03], [-0.03, 0]], false, 0.07); G.box(c + s * 0.56 - 0.24, c + s * 0.56 + 0.24, y0 + 0.12, y1 - 0.12, 0.07, 0.1) } G.as(METAL, 0x9a7a3a); G.box(c + 0.06, c + 0.09, 1.05, 1.4, 0.1, 0.15); G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 2.6, 2.74, 0.02, 0.14); panes.push([h.x0, h.x1, 2.74, h.y1, 0.05, c, h.x0, h.x1, 0, h.y1]); for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; G.as(METAL, IRON); G.geo(tube([[c, 2.75, 0.08], [c + Math.cos(a) * 1.13, 2.62 + Math.sin(a) * 1.1, 0.08]], 0.012, 1, 4)) }
			scroll(G, c, h.y1 + 0.42, 0.3, 0.75, 0.3); G.as(CARVED, TRIMS); for (const s of [-1, 1]) { G.box(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 0.5, 2.5, S - 0.02, S + 0.08); G.mould(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 2.48, [[0.08, 0], [0.12, 0.04], [0.15, 0.1], [0.15, 0.16], [0, 0.18]]) } G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0.0, 0, S + 0.28)
		}
		if (h.kind === 'door') { panes.push([h.x0, h.x1, 0.05, h.y1, 0.06, 1.126, h.x0, h.x1, 0, h.y1]); G.as(METAL, GREY); for (const x of [c - 0.5, c + 0.5]) G.box(x - 0.03, x + 0.03, 0, 2.6, 0.05, 0.13); G.box(h.x0, h.x1, 2.35, 2.95, 0.05, 0.15); G.box(h.x0, h.x1, 0, 0.08, 0.05, 0.13); scroll(G, c, h.y1 + 0.42, 0.3, 0.7, 0.28); G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0, 0, S + 0.2) }
	}
	G.as(CARVED, BASE); { const gaps = holes.filter(h => h.y0 < 0.3).map(h => [h.x0 - 0.13, h.x1 + 0.13]).sort((a, b) => a[0] - b[0]); let x = 0; for (const [a, b] of [...gaps, [K.END, K.END]]) { if (a - x > 0.1) G.mould(x, a, -0.6, [[0.07, 0], [0.07, 1.08], [0.04, 1.13], [0, 1.15]], false); x = b } }
	G.as(CARVED, TRIMS); G.mould(0, K.END, F1 - 0.12, [[0, 0], [0.03, 0.01], [0.07, 0.06], [0.1, 0.07], [0.1, 0.14], [0, 0.17]], false); G.mould(0, K.END, F2 - 0.2, COURSE, false); G.mould(0, K.END, F3 - 0.14, [[0, 0], [0.05, 0.03], [0.08, 0.08], [0.08, 0.13], [0, 0.15]], false)
	function sill(x, y, w) { G.as(CARVED, TRIMS); G.mould(x - w / 2 - 0.22, x + w / 2 + 0.22, y - 0.13, [[0, 0], [0.04, 0], [0.08, 0.05], [0.17, 0.06], [0.17, 0.11], [0.15, 0.13], [-S + 0.12, 0.14]]); for (const s of [-1, 1]) { G.box(x + s * (w / 2 + 0.05) - 0.08, x + s * (w / 2 + 0.05) + 0.08, y - 0.4, y - 0.13, S - 0.02, S + 0.1); G.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8, 1, false).rotateZ(Math.PI / 2).translate(x + s * (w / 2 + 0.05), y - 0.38, S + 0.06)) } }
	// ---- the storeys ----
	O.forEach((o, i) => {
		if (o.kind === 'door') return
		const c = (o.x0 + o.x1) / 2, w = o.x1 - o.x0; joinery(G, panes, o, i + 1)
		if (o.drum) { G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, [[0.14, 0], [0.14, 0.05], [0.03, 0.06], [0, 0.03], [0, 0]]); return }
		G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, SURROUND)
		if (!o.door) sill(c, o.y0, w)
		if (o.f === 1 && !o.door) { G.as(CARVED, TRIMS); G.box(c - 0.55, c + 0.55, o.y0 - 0.55, o.y0 - 0.2, S - 0.02, S + 0.035) }
		if (o.f === 1 && o.door) scroll(G, c, o.y1 + 0.52, 0.24, 0.5, 0.2)
		if (o.f === 2) { G.as(CARVED, TRIMS); G.box(c - w / 2 - 0.2, c + w / 2 + 0.2, o.y1 + 0.23, o.y1 + 0.42, S - 0.02, S + 0.06); for (const s of [-1, 1]) scroll(G, c + s * (w / 2 + 0.33), o.y1 + 0.42, 0.15, 0.5, 0.2); pediment(G, c, o.y1 + 0.42, w + 0.75, o.b.axis === 2 ? 0.6 : 0.46); if (!o.b.axis) balusters(G, o.x0 - 0.12, o.x1 + 0.12, F2 + 0.13, S + 0.16) }
	})
	for (const b of K.BAYS) {
		if (b.axis) { const big = b.axis === 2; balcony(G, b.x, F1 + 0.18, big ? 3.5 : 2.6, 1.15, b.i, true); balcony(G, b.x, F2 + 0.16, big ? 3.9 : 2.6, 1.05, b.i + 1, true); balcony(G, b.x, F3 + 0.15, 2.3, 0.95, b.i + 2, true); if (big) for (const s of [-1, 1]) pilaster(G, b.x + s * 1.62, F2 + 0.16, FC, 0.46) }
		else { if (b.ac < 3) cooler(G, b.x - 1.45, F1 + 1.2 + 0.2 * b.ac, b.i); if (b.ac % 2) cooler(G, b.x + 1.45, F3 + 0.9, b.i + 1); if (b.ac === 4) cooler(G, b.x - 1.45, F2 + 1.9, b.i + 2) }
	}
	// ---- the round corner ----
	for (const s of [-1, 1]) { column(G, K.MID + s * 2.3, F2 + 0.12, FC, 0.27); scroll(G, K.MID + s * 1.95, F2 - 0.2, 0.34, 0.9, 0.42); for (const x of [0.58, 1.76]) { G.as(CARVED, TRIMS); G.box(K.MID + s * x - 0.09, K.MID + s * x + 0.09, 5.3, 7.9, S - 0.02, S + 0.13) } }
	for (const [y, w, d] of [[5.12, 3.9, 0.5], [F2 + 0.16, 4.1, 0.6], [F3 + 0.15, 3.7, 0.55]]) { const x0 = K.MID - w / 2, x1 = K.MID + w / 2; G.as(CARVED, TRIMS); G.mould(x0 + 0.1, x1 - 0.1, y - 0.24, [[0, 0], [d - 0.3, 0.02], ...curve(d - 0.28, 0.04, d - 0.14, 0.13, -1, 4), [d - 0.1, 0.14], [d - 0.1, 0.23], [0, 0.24]]); balusters(G, x0, x1, y, S + d - 0.14); plants(G, x0 + 0.2, x1 - 0.1, y + 0.7, S + d - 0.12, y) }
	G.as(CARVED, TRIMS); G.mould(K.MID - 2, K.MID + 2, 7.95, [[0, 0], [0.12, 0.02], [0.14, 0.08], [0.22, 0.14], [0.22, 0.2], [0, 0.22]])
	// ---- cornice and parapet ----
	G.as(CARVED, TRIMS); G.mould(0, K.END, FC, [[0, 0], [0.05, 0], [0.05, 0.14], [0.08, 0.14], [0.08, 0.28], [0.12, 0.33], [0.04, 0.35], [0.04, 0.62], ...curve(0.06, 0.64, 0.16, 0.72, -1, 3), [0.16, 0.9], [0.6, 0.93], [0.62, 0.95], [0.62, 1.08], ...curve(0.63, 1.1, 0.76, 1.22, 1, 4), [0.76, 1.27], [0, 1.36]], false)
	for (let x = 0.1; x < K.END - 0.1; x += 0.2) G.box(x, x + 0.115, FC + 0.735, FC + 0.89, S + 0.15, S + 0.27); for (let x = 0.3; x < K.END; x += 0.8) { G.box(x - 0.1, x + 0.1, FC + 0.79, FC + 0.92, S + 0.27, S + 0.55); G.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8).rotateZ(Math.PI / 2).translate(x, FC + 0.8, S + 0.5)) }
	G.as(WALL, STONE); G.box(0, K.END, FC + 1.3, K.TOP - 0.18, -0.25, S - 0.05); G.as(CARVED, TRIMS); G.mould(0, K.END, K.TOP - 0.2, [[0, 0], [0.05, 0.03], [0.09, 0.08], [0.09, 0.16], [-0.55, 0.2]], false, S - 0.05); for (const b of K.BAYS) G.box(b.x - b.w / 2 - 0.25, b.x - b.w / 2 + 0.25, FC + 1.34, K.TOP - 0.2, S - 0.06, S + 0.03)
	// ---- pipes, cables, lamps ----
	for (const x of [K.BAY * 5 + 0.25, K.BAY * 10, K.BAY * 12 + 0.6, K.ARC1 + 0.5, K.BAY * 3 - 0.2]) { G.as(PAINTED, 0xb9ab8f); for (const [y0, y1] of [[0.35, F1 - 0.3], [F1 + 0.35, F2 - 0.45], [F2 + 0.35, FC - 0.3]]) G.geo(new THREE.CylinderGeometry(0.055, 0.055, y1 - y0, 10).translate(x, (y0 + y1) / 2, S + 0.1)); for (const [y0, y1, z] of [[F1 - 0.3, F1 + 0.35, 0.2], [F2 - 0.45, F2 + 0.35, 0.28]]) G.geo(tube([[x, y0, S + 0.1], [x, y0 + 0.12, S + 0.11], [x, (y0 + y1) / 2, S + z], [x, y1 - 0.12, S + 0.11], [x, y1, S + 0.1]], 0.055, 10, 9)); G.geo(tube([[x, 0.4, S + 0.1], [x, 0.22, S + 0.12], [x, 0.12, S + 0.28]], 0.055, 6, 9)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.3, 10).translate(x, FC - 0.2, S + 0.13)); G.as(METAL, 0x6d6656); for (const y of [1.2, 3, 5.4, 7.2, 9.6, 11.6, 14]) G.geo(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 10).translate(x, y, S + 0.1)) }
	G.as(METAL, 0x2a2927); for (const [x0, x1, y, sag] of [[K.BAY * 7.1, K.BAY * 10.9, F2 - 0.3, 0.12], [K.BAY * 7.1, K.BAY * 10.9, F2 - 0.36, 0.2], [K.BAY * 0.7, K.BAY * 5, F2 - 0.3, 0.16], [K.BAY * 7.2, K.BAY * 9.9, F3 - 0.22, 0.1]]) { const n = 12, P = []; for (let i = 0; i <= n; i++) P.push([x0 + (x1 - x0) * i / n, y - sag * Math.abs(Math.sin(i / n * Math.PI * 3)), S + 0.03]); G.geo(tube(P, 0.009, 60, 4)) }
	for (const b of K.BAYS) if (!b.axis && b.i % 2 && b.ac !== 1) G.geo(tube([[b.x + 1.9, F3, S + 0.02], [b.x + 1.86, F2 + 2, S + 0.025], [b.x + 1.92, F1 + 1.5, S + 0.02], [b.x + 1.9, F1 + 0.2, S + 0.02]], 0.008, 16, 4))
	// ---- bent round the corner ----
	// a byte a number, four to a corner: -1..1 or 0..1
	const small = (a, s, signed) => { const n = a.length / s, B = signed ? new Int8Array(n * 4) : new Uint8Array(n * 4), k = signed ? 127 : 255; for (let i = 0; i < n; i++) { B[i * 4 + 3] = k; for (let j = 0; j < s; j++) B[i * 4 + j] = Math.round(a[i * s + j] * k); } return new THREE.BufferAttribute(B, 4, true) }
	const place = (P, N, extra) => {
		const n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), T = new Float32Array(n * 2)
		for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], b = K.bend(x), q = at([b.p[0] + b.n[0] * z, b.p[1] + b.n[1] * z]), nx = N[i * 3], nz = N[i * 3 + 2]; pos.set([q[0], y + P[i * 3 + 1], q[1]], i * 3); nor.set([b.t[0] * nx + b.n[0] * nz, N[i * 3 + 1], -(b.t[1] * nx + b.n[1] * nz)], i * 3); T.set([b.t[0], -b.t[1]], i * 2) }
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', small(nor, 3, 1)); g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aT', new THREE.BufferAttribute(Int16Array.from(T, v => Math.round(v * 32767)), 2, true)); for (const [k, a] of Object.entries(extra)) g.setAttribute(k, a); return g
	}
	const R = K.relief(G.pos, i => G.kind[i * 3] < METAL), tex = new THREE.DataTexture(R.data, R.w, R.h); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true
	const uFlood = { value: 0 }, uNight = { value: 0 }, uOn = { value: 0.5 }, group = new THREE.Group(); group.name = 'nizami-50'
	const pick = f => { const o = { pos: [], nor: [], col: [], kind: [] }; for (let i = 0; i < G.kind.length; i++) if (f(G.kind[i])) { o.kind.push(G.kind[i]); for (let j = 0; j < 3; j++) { o.pos.push(G.pos[i * 3 + j]); o.nor.push(G.nor[i * 3 + j]); o.col.push(G.col[i * 3 + j]) } } return o }
	const mat = stoneMaterial(tex, uFlood), solid = f => { const o = pick(f), m = new THREE.Mesh(place(o.pos, o.nor, { color: small(o.col, 3, 0), aK: small(o.kind.map(k => k / 10), 1, 0), aN: small(o.nor, 3, 1) }), mat); m.receiveShadow = true; group.add(m); return m }
	const body = solid(k => k < METAL), fine = solid(k => k === METAL || k === LEAF); body.name = 'nizami-50-stone'; fine.name = 'nizami-50-iron'
	const P = [], N = [], W = [], Q = []; for (const [x0, x1, y0, y1, z, s, a, b, c, d] of panes) { const X = G.cuts(x0, x1); for (let i = 1; i < X.length; i++) for (const [x, v] of [[X[i - 1], y0], [X[i], y0], [X[i], y1], [X[i - 1], y0], [X[i], y1], [X[i - 1], y1]]) { P.push(x, v, z); N.push(0, 0, 1); W.push(a, b, c, d); Q.push(s) } }
	const glass = new THREE.Mesh(place(P, N, { aW: new THREE.Float32BufferAttribute(W, 4), aS: new THREE.Float32BufferAttribute(Q, 1) }), glassMaterial(tex, uNight, uOn)); glass.receiveShadow = true; group.add(glass)
	group.userData = { triangles: (G.kind.length + P.length / 3) / 3, ms: Math.round(performance.now() - t0) }
	return {
		group, materials: [mat, glass.material],
		update(night, hour) { uFlood.value = night; uNight.value = night; uOn.value = hour < 1 ? 0.3 : hour < 6 ? 0.06 : hour < 8 ? 0.3 : 0.6 },
		far(d) { fine.visible = d < 350 },
	}
}

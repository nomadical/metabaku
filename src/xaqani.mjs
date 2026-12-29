// Draws the Xaqani shopping centre (layout and sources: xaqaniCore.mjs) with the parts of reliefKit.mjs: white arches on
// fluted columns, bands of panels with stone diamonds, blue glass, the shell over the porch on Rəsul Rza and the great
// entrance on Xaqani with the curved glass set back over it.
import * as THREE from 'three'
import * as K from './xaqaniCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, pierce, bands, round, cooler, foliage, STONE, TRIMS, BASE, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'

const S = SKIN, Y = K.Y, PALE = 0xb7babb, WHITE = 0xe6dfd4, CREAM = 0xd2c7b1, LEDGE = 0xcbbda2, NAVY = 0x1c2c49, INK = 0x17181c, BLUE = 0x93a7c0, MARBLE = 0xcfc4b8
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), rnd = (a, b = 0) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// shop(wall, x0, x1, y0, y1, z, kind), sign(wall, x0, x1, y0, y1, z, name, look): the shops' glass and
// their lettering, x along the wall (nizami.mjs); the big letters are solid and made here. -> reliefKit.mjs' finish()
export function buildXaqani({ at, y, shop, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = [], none = () => {}
	near.tint = far.tint = { [STONE]: PALE, [TRIMS]: WHITE, [BASE]: 0x9aa3aa }
	draw(near, panes, shop, sign); draw(far, [], none, none)
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5, 5, 20], deep: 12, mirror: BLUE }); house.group.name = 'xaqani'; return house
}

// ---- parts ----
// a sheet between two rows of points; out: which way it faces
export function sheet(G, P, Q, out) {
	for (let i = 1; i < P.length; i++) {
		const [a, b, c, d] = [P[i - 1], P[i], Q[i], Q[i - 1]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n); if (L < 1e-9) continue
		const o = typeof out === 'function' ? out(a) : out, s = (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1) / L; G.quad(a, b, c, d, n.map(v => v * s))
	}
}
export const lathe = (P, n) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n)
// a round fluted column, its foot and its capital; z its middle
function pillar(G, x, z, r, y0, y1, hex = PALE) {
	const k = r / 0.25, foot = y0 + 0.24 * k, neck = y1 - 0.4 * k
	G.at(T(x, 0, z), () => {
		G.as(CARVED, hex)
		if (G.fine) {
			const n = 72, ring = (q, y) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, f = q - 0.13 * r * Math.pow(Math.abs(Math.sin(a * 9)), 0.8); return [Math.sin(a) * f, y, Math.cos(a) * f] })
			sheet(G, ring(r, foot), ring(r * 0.9, neck), p => [p[0], 0, p[2]])
		} else G.geo(new THREE.CylinderGeometry(r * 0.86, r * 0.95, neck - foot, 8, 1, true).translate(0, (neck + foot) / 2, 0))
		const n = G.fine ? 26 : 8, u = v => v * k; G.as(CARVED, hex, 1.04)
		G.geo(lathe([[r + u(0.07), y0], [r + u(0.09), y0 + u(0.05)], [r + u(0.07), y0 + u(0.1)], [r + u(0.02), y0 + u(0.13)], [r + u(0.04), y0 + u(0.18)], [r, foot]], n))
		G.as(CARVED, WHITE); G.geo(lathe([[r * 0.7, neck], [r * 0.96, neck + u(0.02)], [r * 0.96, neck + u(0.06)], [r * 0.9, neck + u(0.08)], [r * 0.92, neck + u(0.14)], [r + u(0.03), neck + u(0.22)], [r + u(0.07), neck + u(0.26)], [r + u(0.07), y1 - u(0.1)]], n))
		const a = r + u(0.08); G.box(-a, a, y1 - u(0.1), y1, -a, a)
	})
}
// a quarter of a ball between x = c - R and c + R: hollow (side -1, going in from z) or standing out (side 1)
function shell(G, c, y, z, R, H, D, side, across, up, paint, wave = null) {
	const P = (i, j) => { const f = Math.PI * i / across, t = Math.PI / 2 * j / up, w = wave ? wave(f, t) : 1; return [c - R * Math.cos(f) * Math.cos(t) * w, y + H * Math.sin(t), z + side * D * Math.sin(f) * Math.cos(t) * w] }
	for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) { paint(i, j); sheet(G, [P(i, j), P(i + 1, j)], [P(i, j + 1), P(i + 1, j + 1)], p => side > 0 ? [p[0] - c, p[1] - y + 0.01, p[2] - z + 0.01] : [c - p[0], y - p[1] - 0.01, z - p[2] + 0.01]) }
	return P
}
// the scalloped half-dome over an entrance: petals with a rib between two, a row of stone points along its foot
function conch(G, c, y, z, R, H, D, petals) {
	const k = G.fine ? 6 : 2, P = shell(G, c, y, z, R, H, D, -1, petals * k, G.fine ? 12 : 4, () => G.as(CARVED, WHITE), (f, t) => 1 + 0.07 * Math.abs(Math.sin(f * petals)) * Math.cos(t) ** 0.5)
	G.as(PAINTED, 0x8f9ba3); if (G.fine) for (let i = 1; i < petals; i++) G.geo(tube(Array.from({ length: 7 }, (_, j) => { const p = P(i * k, j * 1.9); return [p[0], p[1], p[2] + 0.015] }), 0.022, 12, 4))
	G.as(CARVED, 0xa9b1b5); G.geo(new THREE.SphereGeometry(R * 0.16, 14, 6).scale(1, 0.35, 0.8).translate(c, y + H * 0.975, z - D * 0.12))
}
const archway = (c, y, R, H, n, z) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [c - Math.cos(a) * R, y + Math.sin(a) * H, z] })
// a wall over a round arch, up to y1
function over(G, x0, x1, c, y, R, H, y1, z, back) {
	const n = G.fine ? 24 : 8, P = archway(c, y, R, H, n, z), E = P.map(p => [p[0], y1, z]); sheet(G, P, E, [0, 0, 1]); sheet(G, P, P.map(p => [p[0], p[1], back]), p => [c - p[0], y - p[1], 0])
	for (const [a, b] of [[x0, c - R], [c + R, x1]]) if (b - a > 1e-3) { G.quad([a, y, z], [b, y, z], [b, y1, z], [a, y1, z], [0, 0, 1]); G.quad([a, y, z], [b, y, z], [b, y, back], [a, y, back], [0, -1, 0]) }
}
function pyramid(G, x, y, w, h, z, d) { for (const [p, q] of [[[-1, 0], [0, 1]], [[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]]]) { const a = [x + p[0] * w / 2, y + p[1] * h / 2, z], b = [x + q[0] * w / 2, y + q[1] * h / 2, z], n = [(p[0] + q[0]) / w, (p[1] + q[1]) / h, 0.5 / d], L = Math.hypot(...n); const m = n.map(v => v / L); sheet(G, [a, b], [[x, y, z + d], [x, y, z + d]], m) } }
// a solid letter with slab feet, size m high; x its middle, y its foot; strokes in a square one high: lines, or arcs of an ellipse
const arc = (x, y, rx, ry, a0, a1) => Array.from({ length: 11 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 10) * Math.PI / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] })
const GLYPHS = {
	T: [0.76, [[0, 0.91], [0.76, 0.91]], [[0.38, 0], [0.38, 0.95]]], I: [0.34, [[0.17, 0], [0.17, 1]]], C: [0.76, arc(0.42, 0.5, 0.33, 0.41, 48, 312)], A: [0.86, [[0.08, 0], [0.43, 0.97]], [[0.78, 0], [0.43, 0.97]], [[0.2, 0.3], [0.66, 0.3]]],
	R: [0.8, [[0.14, 0], [0.14, 1]], [[0.14, 0.91], [0.4, 0.91], ...arc(0.4, 0.7, 0.24, 0.21, 80, -80), [0.4, 0.49], [0.14, 0.49]], [[0.38, 0.49], [0.7, 0.04]]], Ə: [0.8, arc(0.4, 0.5, 0.32, 0.41, 140, -180), [[0.08, 0.47], [0.7, 0.47]]], M: [1, [[0.14, 0], [0.14, 1]], [[0.86, 0], [0.86, 1]], [[0.14, 0.95], [0.5, 0.25], [0.86, 0.95]]],
	H: [0.9, [[0.14, 0], [0.14, 1]], [[0.76, 0], [0.76, 1]], [[0.14, 0.5], [0.76, 0.5]]], G: [0.82, arc(0.42, 0.5, 0.33, 0.41, 48, 330), [[0.46, 0.44], [0.8, 0.44]], [[0.7, 0.06], [0.7, 0.44]]], L: [0.72, [[0.14, 0], [0.14, 1]], [[0.14, 0.09], [0.68, 0.09]]],
	K: [0.84, [[0.14, 0], [0.14, 1]], [[0.16, 0.42], [0.72, 0.96]], [[0.34, 0.58], [0.74, 0.03]]], Z: [0.76, [[0.04, 0.91], [0.68, 0.91], [0.08, 0.09], [0.74, 0.09]]], X: [0.84, [[0.1, 0.02], [0.74, 0.98]], [[0.74, 0.02], [0.1, 0.98]]], Q: [0.86, arc(0.42, 0.5, 0.34, 0.41, 0, 360), [[0.46, 0.26], [0.8, -0.06]]], N: [0.9, [[0.14, 0], [0.14, 1]], [[0.76, 0], [0.76, 1]], [[0.14, 0.95], [0.76, 0.05]]],
}
const plain = q => ({ İ: 'I', Ç: 'C' })[q] || q, WIDE = q => GLYPHS[plain(q)][0]
function letter(G, x, y, z, turn, size, q, hex, feet = 1, kind = PAINTED) {
	const [w, ...lines] = GLYPHS[plain(q)], b = 0.095, bar = (p, e, h, d = 0.16) => { const L = Math.hypot(e[0] - p[0], e[1] - p[1]); G.geo(new THREE.BoxGeometry(L + (h < b ? 0 : h * 0.7), 2 * h, d).rotateZ(Math.atan2(e[1] - p[1], e[0] - p[0])).translate((p[0] + e[0]) / 2 - w / 2, (p[1] + e[1]) / 2, d / 2)) }
	G.at(T(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(turn)).multiply(new THREE.Matrix4().makeScale(size, size, size)), () => {
		G.as(kind, hex); for (const l of lines) { for (let i = 1; i < l.length; i++) bar(l[i - 1], l[i], b); if (feet && l.length === 2 && Math.abs(l[0][1]) < 0.03) for (const p of l) if (p[1] < 0.03 || (p[1] > 0.98 && l[0][0] === l[1][0])) bar([p[0] - 0.17, p[1] < 0.03 ? 0.05 : 0.95], [p[0] + 0.17, p[1] < 0.03 ? 0.05 : 0.95], 0.05, 0.155) }
		if (q === 'İ') G.geo(new THREE.BoxGeometry(0.19, 0.17, 0.16).translate(0, 1.2, 0.08)); if (q === 'Ç') bar([w / 2 + 0.02, -0.02], [w / 2 - 0.02, -0.24], 0.055)
	})
}
function hexagon(G, x, y, r, z) { G.as(PAINTED, 0x31517f); G.geo(new THREE.CircleGeometry(r, 6).translate(x, y, z + 0.02)); G.as(CARVED, WHITE); G.geo(new THREE.TorusGeometry(r * 1.12, r * 0.17, 4, 6).translate(x, y, z + 0.02)) }
// glass in a dark blue grid; rows: how many panes one above the other
function glazing(G, panes, x0, x1, y0, y1, rows, seed, z = 0.12, w = 0.98) {
	const n = Math.max(1, Math.round((x1 - x0) / w)), X = i => x0 + (x1 - x0) * i / n, V = j => y0 + (y1 - y0) * j / rows
	for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const r = Math.floor(i / 4), a = X(r * 4), b = X(Math.min(n, r * 4 + 4)); panes.push([X(i), X(i + 1), V(j), V(j + 1), z, seed + r * 1.37 + (j / 2 | 0) * 0.71, a, b, V(j - j % 2), V(Math.min(rows, j - j % 2 + 2))]) }
	G.as(METAL, NAVY); for (let i = 0; i <= n; i++) if (G.fine || i % 3 === 0) G.box(X(i) - 0.03, X(i) + 0.03, y0, y1, z, z + 0.07); for (let j = 0; j <= rows; j++) G.box(x0, x1, V(j) - 0.03, V(j) + 0.03, z, z + 0.075)
	if (G.fine) for (let i = 0; i < n; i++) if (rnd(seed + i, 3) < 0.13) { const y = V(rows - 1) + 0.1; G.frame(X(i) + 0.09, X(i + 1) - 0.09, y, V(rows) - 0.1, [[0.05, 0], [0.05, 0.05], [0, 0.05], [0, 0]], false, z + 0.03) } // a sash that opens
}
// a band of panels between two rows of windows: a ledge below and above, stone diamonds along it
function panels(G, x0, x1, y0, y1, seed) {
	const n = Math.max(1, Math.round((x1 - x0) / 1.08)), w = (x1 - x0) / n, yc = y0 + (y1 - y0) * 0.6, z = S + 0.3
	G.as(CARVED, CREAM, 0.6); G.box(x0, x1, y0, y1, 0, z - 0.02)
	for (let i = 0; i <= n; i++) { const a = Math.max(x0, x0 + (i - 0.5) * w), b = Math.min(x1, x0 + (i + 0.5) * w); for (const [p, q] of [[y0 + 0.16, yc - 0.012], [yc + 0.012, y1 - 0.14]]) { G.as(CARVED, CREAM, 0.94 + 0.1 * rnd(seed + i, p)); G.box(a + 0.012, b - 0.012, p, q, z - 0.05, z) } }
	for (let i = 0; i < n; i++) { G.as(CARVED, CREAM, 0.92); pyramid(G, x0 + (i + 0.5) * w, yc, w * 0.98, 0.78, z, 0.24) }
	G.as(CARVED, LEDGE); G.mould(x0, x1, y0 - 0.02, [[0.28, 0], [0.4, 0.01], [0.4, 0.12], [0.3, 0.18]]); G.mould(x0, x1, y1 - 0.16, [[0.3, 0], [0.36, 0.03], [0.4, 0.06], [0.4, 0.15], [0.1, 0.19]])
}
const CROWN = [[0, 0], [0.12, 0.02], [0.12, 0.34], [0.2, 0.4], [0.2, 0.62], ...curve(0.22, 0.64, 0.42, 0.86, -1, 3), [0.42, 1.04], [0.58, 1.12], [0.58, 1.4], [-0.3, 1.5]]

function draw(G, panes, shop, sign) {
	const { on } = K, W = { ...G, as: (k, hex, l) => G.as(k === WALL ? CARVED : k, hex, l) }, P = K.PORCH, H = K.GATE, p0 = P.x - P.half, p1 = P.x + P.half, g = d => on(2, d)
	const holes = K.arches.map(a => ({ x0: a.x - K.HALF, x1: a.x + K.HALF, y0: -0.6, y1: Y.crown, arch: 1, rise: K.HALF, a })), low = [[0, p0], [p1, g(H.x0)], [g(H.x1), K.END]]
	pierce(W, K.STRIP, [...holes, { x0: p0, x1: p1, y0: -0.6, y1: 4.75, kind: 'real' }, { x0: g(H.x0), x1: g(H.x1), y0: -0.6, y1: 4.75, kind: 'real' }], 4.75)
	// ---- the arches ----
	for (const h of holes) {
		const { a } = h, x = a.x, d = x - on(a.wall, 0), e = K.HALF
		G.as(CARVED, WHITE); bands(G, h, 2.62, [[0, 0.17, 0.1], [0.17, 0.36, 0.17], [0.36, 0.5, 0.24]])
		sheet(G, [[x - 0.15, 3.86, S + 0.34], [x + 0.15, 3.86, S + 0.34]], [[x - 0.23, 4.62, S + 0.38], [x + 0.23, 4.62, S + 0.38]], [0, 0, 1]); for (const s of [-1, 1]) sheet(G, [[x + s * 0.15, 3.86, S], [x + s * 0.15, 3.86, S + 0.34]], [[x + s * 0.23, 4.62, S], [x + s * 0.23, 4.62, S + 0.38]], [s, 0, 0]); sheet(G, [[x - 0.15, 3.86, S], [x + 0.15, 3.86, S]], [[x - 0.15, 3.86, S + 0.34], [x + 0.15, 3.86, S + 0.34]], [0, -1, 0])
		G.as(CARVED, WHITE); for (const s of [-1, 1]) G.box(x + s * (e - 0.07) - 0.07, x + s * (e - 0.07) + 0.07, 0, 2.66, 0.1, S + 0.03) // white jambs
		const foot = a.door ? 0.06 : 0.36, m = 0.62
		if (a.door) { shop(a.wall, d - e, d - m, 0.3, 3.7, 0.06, a.kind); shop(a.wall, d - m, d + m, foot, 3.7, 0.06, a.kind); shop(a.wall, d + m, d + e, 0.3, 3.7, 0.06, a.kind) } else shop(a.wall, d - e, d + e, foot, 3.9, 0.06, a.kind)
		G.as(CARVED, MARBLE); G.box(x - e, x + e, -0.6, a.door ? 0.05 : 0.36, 0, a.door ? S + 0.45 : S + 0.02)
		G.as(METAL, a.look === 'navy' || a.awning ? NAVY : INK); for (const q of a.door ? [-m, 0, m] : [-0.44, 0.44]) G.box(x + q - 0.03, x + q + 0.03, foot, q || !a.door ? 3.8 : 2.6, 0.07, 0.15); G.box(x - e, x + e, 2.56, 2.64, 0.07, 0.16)
		if (a.door) { G.as(PAINTED, 0xc4c4c0); for (const s of [-1, 1]) G.box(x + s * 0.09 - 0.014, x + s * 0.09 + 0.014, 0.8, 1.6, 0.16, 0.2) }
		if (a.name) sign(a.wall, d - 1.1, d + 1.1, a.look === 'erno' ? 2.62 : 2.7, a.look === 'erno' ? 3.03 : 3.1, S - 0.04, a.name, a.look)
		if (a.awning) { // cream cloth over a bent frame, a scalloped edge hanging from it
			const n = G.fine ? 28 : 8, q = shell(G, x, 2.72, S - 0.02, 1.27, 1.12, 0.92, 1, n, G.fine ? 8 : 3, (i, j) => G.as(PAINTED, 0xe8dcb4, 0.97 + 0.05 * (j % 2))), R = Array.from({ length: n + 1 }, (_, i) => q(i, 0))
			G.as(PAINTED, 0xe3d5a8); for (const s of [1, -1]) sheet(G, R, R.map((p, i) => [p[0], p[1] - 0.15 - 0.05 * Math.abs(Math.sin(i / n * Math.PI * 9)), p[2]]), p => [s * (p[0] - x), 0, s * (p[2] - S + 0.03)])
			if (G.fine) { G.as(METAL, 0x5b4a2c); for (const t of [2, 5]) G.geo(tube(Array.from({ length: 13 }, (_, i) => { const p = q(i * n / 12, t); return [p[0], p[1] + 0.008, p[2] + 0.008] }), 0.011, 24, 4)) }
		}
	}
	G.as(CARVED, MARBLE); for (const [a, b] of [[on(1, 0.05), g(H.x0)], [g(H.x1), K.END]]) G.mould(a, b, -2, [[0.56, 0], [0.56, 1.9], [0.6, 1.92], [0.6, 2], [0, 2.004]]) // the pavement falls away here: a marble base carries the columns
	G.box(g(H.x0), g(H.x1), -2, -0.55, 0, S + 0.1); G.box(g(H.x) - 3.2, g(H.x) + 3.2, -2, 0.02, 0, S + 1.5)
	for (const x of K.columns) pillar(G, x, S + 0.24, 0.24, 0, Y.spring)
	for (const [x, y, s] of [[on(0, 4.07), 2.82, 1], [on(0, 7.69), 2.82, 2], [on(0, 27.04), 0.12, 0], [on(2, 4.41), 0.12, 1]]) G.at(T(0, 0, y > 1 ? 0.12 : 0.5), () => cooler(G, x, y, s))
	// ---- the moulding over them, the frieze with the big names, the ledge ----
	for (const [i, [a, b]] of low.entries()) {
		const end = i > 0
		G.as(CARVED, WHITE); G.mould(a, b, Y.course, [[0, 0], [0.07, 0.02], [0.07, 0.1], [0.14, 0.14], [0.14, 0.21], ...curve(0.16, 0.22, 0.26, 0.32, -1, 3), [0.26, 0.38], [0, 0.42]], end)
		G.as(CARVED, PALE); G.box(a, b, 4.7, Y.ledge + 0.04, 0, S + 0.05); G.as(CARVED, LEDGE); G.mould(a, b, Y.ledge, [[0.05, 0], [0.12, 0.02], [0.2, 0.08], [0.2, 0.2], [-0.2, 0.27]], end)
	}
	sign(0, 4.2, 7.9, 5.12, 5.82, S + 0.13, 'Büyükfırat', 'board'); sign(0, 20.4, 24.6, 5.15, 5.95, S + 0.09, 'Kafeden', 'orange'); for (const [w, m] of [[0, 31], [1, K.LONG[1] / 2], [2, 5]]) { let x = on(w, m) - 1.62; for (const q of 'ÇİNİCİ') { const l = WIDE(q) * 0.66; letter(G, x + l / 2, 5.36, S + 0.05, 0, 0.66, q, 0x202226, 0); x += l + 0.16 } }
	// ---- the storeys above: windows and panels, stepping back round the porch ----
	const c = on(0, P.x), R = [c + 1.5, c + 1.5, c + 1.5]
	K.Y.glass.forEach(([y0, y1], f) => {
		const [l, r] = K.STEPS[Math.min(2, f)], full = f === 3
		glazing(G, panes, 0.05, full ? g(H.x0) : c + l, y0, y1, 1, f * 7.3 + 0.2); if (!full) glazing(G, panes, c + r, g(H.x0), y0, y1, 1, f * 7.3 + 3.1); glazing(G, panes, g(H.x1), K.END - 0.05, y0, y1, 1, f * 7.3 + 5.7)
	})
	K.Y.bands.forEach(([y0, y1], f) => { const [l, r] = K.STEPS[f]; for (const [k, [a, b]] of [[0, c + l], [c + r, g(H.x0)], [g(H.x1), K.END]].entries()) { let cut = [a]; for (const [q] of K.STRIP.ARCS) if (q > a && q < b) cut.push(q + 0.12); cut.push(b); for (let i = 1; i < cut.length; i++) panels(G, cut[i - 1], cut[i], y0, y1, f * 31 + k * 11 + i) } })
	K.STEPS.forEach(([l, r], f) => { const y0 = f ? Y.bands[f - 1][1] : Y.glass[0][0], y1 = Y.bands[f][1]; if (f === 2) return; if (!f) { glazing(G, panes, c + l, c - 2.72, y0, y1, 3, 41.3); glazing(G, panes, c + 2.72, c + r, y0, y1, 3, 43.9) } else glazing(G, panes, c + l, c + r, y0, y1, 3, 45.1 + f) })
	glazing(G, panes, c - 1.5, c + 1.5, 13.5, 16.7, 3, 48.7)
	// ---- the cornice, the roof's edge, the ends ----
	for (const [a, b] of [[0, g(H.x0)], [g(H.x1), K.END]]) { G.as(CARVED, LEDGE); G.mould(a, b, Y.cornice, CROWN, a > 0); G.as(CARVED, CREAM); G.box(a, b, Y.cornice - 0.02, Y.top - 0.05, -0.5, S) }
	G.box(p0 - 0.2, p1 + 0.2, 18.8, Y.top - 0.2, -P.deep - 0.1, 0); for (const [x, s] of [[0, -1], [K.END, 1]]) { G.as(CARVED, PALE); G.quad([x, -0.6, -0.1], [x, -0.6, S], [x, Y.top, S], [x, Y.top, -0.1], [s, 0, 0]) }
	porch(G, shop, sign); gate(G, panes, shop, sign)
}

// the porch on Rəsul Rza: two great columns, over them a layered horseshoe that runs up into a pier, a shell within
function porch(G, shop, sign) {
	const c = K.on(0, K.PORCH.x), d = K.PORCH.x, w = K.PORCH.half, B = -K.PORCH.deep, Z = S + 0.78, n = G.fine ? 40 : 12, y = 5.02
	G.as(CARVED, MARBLE); G.box(c - w - 0.1, c + w + 0.1, -0.6, 0.16, B, S + 0.95); G.box(c - w + 0.5, c + w - 0.5, -0.6, 0.06, S + 0.95, S + 1.3)
	for (const s of [-1, 1]) pillar(G, c + s * 3.22, S + 0.42, 0.34, 0.16, 4.42, WHITE); for (const x of [-0.75, 1.75]) pillar(G, c + x, B + 0.5, 0.2, 0.16, 4.42, WHITE)
	// the shops at its back
	shop(0, d - w + 0.15, d - 0.95, 0.5, 2.9, B + 0.12, 'clothes'); shop(0, d - 0.55, d + 0.6, 0.2, 2.9, B + 0.12, 'clothes'); shop(0, d + 0.6, d + 1.55, 0.2, 2.9, B + 0.12, 'clothes'); shop(0, d + 1.95, d + w - 0.15, 0.2, 3.66, B + 0.12, 'houseware')
	G.as(CARVED, WHITE); for (const [a, b] of [[-w, -w + 0.16], [-0.95, -0.55], [1.55, 1.95], [w - 0.16, w]]) G.box(c + a, c + b, 0, 4.5, B, B + 0.2); for (const s of [-1, 1]) G.box(c + s * (w - 0.07) - 0.07, c + s * (w - 0.07) + 0.07, 0, 4.5, B, S)
	G.as(PAINTED, INK); G.box(c - w + 0.16, c - 0.95, 2.9, 4.5, B, B + 0.24); G.box(c - 0.55, c + 1.55, 2.9, 4.5, B, B + 0.24); G.box(c - w + 0.16, c - 0.95, 0.16, 0.5, B, B + 0.2); G.box(c + 1.95, c + w - 0.16, 3.66, 4.5, B, B + 0.16)
	G.as(METAL, INK); for (const x of [-0.52, 0.03, 0.6, 1.52, 2.0, 2.7, 3.4]) G.box(c + x - 0.035, c + x + 0.035, 0.16, 2.9, B + 0.12, B + 0.22); G.box(c + 1.95, c + w - 0.15, 2.4, 2.48, B + 0.12, B + 0.2)
	sign(0, d - w + 0.3, d - 1.05, 3.3, 3.85, B + 0.26, 'Damat Tween', 'bare'); sign(0, d - 0.45, d + 1.45, 3.3, 3.85, B + 0.26, 'Damat Tween', 'bare')
	// the beam, following the shell's round foot
	const R = 2.42, D = 2.1, half = (r, yy, z0 = S) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [c - Math.cos(a) * r, yy, z0 - Math.sin(a) * D * r / R] }), all = Math.PI
	G.as(CARVED, WHITE); { const I = half(R, 4.42), O = I.map((p, i) => [p[0], 4.42, B]); sheet(G, I, O, [0, -1, 0]); for (const s of [-1, 1]) { G.quad([c + s * R, 4.42, B], [c + s * 4.3, 4.42, B], [c + s * 4.3, 4.42, Z], [c + s * R, 4.42, Z], [0, -1, 0]) } }
	const foot = [[0.1, 0], [0.1, 0.12], [0.04, 0.16], [0.04, 0.26], [-0.03, 0.32], [-0.03, 0.42], [0.06, 0.48], [0.06, 0.6]]
	for (let j = 1; j < foot.length; j++) sheet(G, half(R - foot[j - 1][0], 4.42 + foot[j - 1][1], S + 0.05), half(R - foot[j][0], 4.42 + foot[j][1], S + 0.05), p => [c - p[0], 0, S + 0.05 - p[2] + 0.01])
	for (const s of [-1, 1]) { const a = s < 0 ? c - 4.3 : c + R - 0.06, b = s < 0 ? c - R + 0.06 : c + 4.3; round(G, a, b, 4.42, [[0.6, 0], [0.7, 0.02], [0.7, 0.14], [0.8, 0.2], [0.8, 0.3], ...curve(0.82, 0.32, 0.98, 0.46, -1, 3), [0.98, 0.56], [0.7, 0.62]], 0.6, S - 0.02); G.box(a, b, 4.42, 5.02, 0, S + 0.6) }
	// a row of stone points round the foot of the shell, then the shell
	const pts = G.fine ? 9 : 5; for (let i = 0; i < pts; i++) { const a = all * (i + 0.5) / pts, r = R - 0.06, q = [c - Math.cos(a) * r, 5.3, S - Math.sin(a) * D * r / R]; G.as(CARVED, 0x9aa6ad); G.at(T(...q).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 - a)), () => { G.box(-0.4, 0.4, -0.3, 0.3, -0.06, 0); G.as(CARVED, WHITE); const w4 = 0.29; for (const [p, e, m] of [[[-1, -1], [1, -1], [0, -1, 1]], [[1, -1], [1, 1], [1, 0, 1]], [[1, 1], [-1, 1], [0, 1, 1]], [[-1, 1], [-1, -1], [-1, 0, 1]]]) { const L = Math.hypot(...m); sheet(G, [[p[0] * w4, p[1] * 0.24, 0], [e[0] * w4, e[1] * 0.24, 0]], [[0, 0, 0.17], [0, 0, 0.17]], m.map(v => v / L)) } }) }
	conch(G, c, 5.6, S, R + 0.04, 4.35, D * 0.94, 11)
	// the horseshoe: inner steps, a broad face for the letters, outer steps, all from the beam up to the pier
	const inn = (o, z) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, t = Math.sin(a); return [c - Math.cos(a) * (R + o), y + (4.05 + o) * t + 0.42 * t ** 12, z] })
	const out = (o, z) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, s = i * 2 < n ? -1 : 1, k = Math.abs(Math.cos(a)); return [c + s * (1.2 + (2.9 + o) * k), y + (6 + o) * Math.sin(a), z] })
	const steps = (f, L) => { for (let j = 1; j < L.length; j++) { const [o0, z0] = L[j - 1], [o1, z1] = L[j]; sheet(G, f(o0, z0), f(o1, z1), o0 === o1 ? p => f === inn ? [c - p[0], y - p[1], 0] : [p[0] - c, p[1] - y, 0] : [0, 0, 1]) } }
	G.as(CARVED, WHITE); steps(inn, [[-0.02, -0.2], [-0.02, S + 0.3], [0.16, S + 0.3], [0.16, S + 0.46], [0.32, S + 0.46], [0.32, S + 0.62], [0.48, S + 0.62], [0.48, Z]]); sheet(G, inn(0.48, Z), out(-0.3, Z), [0, 0, 1])
	steps(out, [[-0.3, Z], [-0.3, Z - 0.18], [-0.1, Z - 0.18], [-0.1, Z - 0.38], [0.1, Z - 0.38], [0.1, Z - 0.58], [0.3, Z - 0.58], [0.3, 0.1]])
	{ // the pier with its slot for the name, stepped at the sides, under a toothed crown
		const y0 = 9.7, y1 = 14.35; for (const s of [-1, 1]) { const a = s < 0 ? -0.98 : 0.36, b = s < 0 ? -0.36 : 0.98; G.box(c + a, c + b, y0, y1, 0.1, Z + 0.06); G.box(c + s * 1.09 - 0.11, c + s * 1.09 + 0.11, y0 + 0.6, y1, 0.1, Z - 0.14); G.box(c + s * 1.29 - 0.1, c + s * 1.29 + 0.1, y0 + 0.9, y1, 0.1, Z - 0.34) }
		G.box(c - 0.36, c + 0.36, y0 + 0.2, y1, 0.1, Z - 0.1); round(G, c - 1.35, c + 1.35, y1 - 0.02, [[0.78, 0], [0.86, 0.03], [0.86, 0.14], [0.93, 0.18], [0.93, 0.44], [1.02, 0.5], [1.02, 0.62], [-0.2, 0.66]], 0.78, 0)
		for (let i = 0; i < 13; i++) G.box(c - 1.28 + i * 0.2, c - 1.17 + i * 0.2, y1 + 0.2, y1 + 0.36, S + 0.9, S + 1.0)
	}
	{ // the glass box on it
		G.as(PAINTED, 0x24405f); G.box(c - 1.3, c + 1.3, 15.05, 17.45, 0.2, S + 0.72); G.as(METAL, INK); for (let i = 0; i <= 5; i++) G.box(c - 1.33 + i * 0.52, c - 1.27 + i * 0.52, 15.0, 17.5, S + 0.7, S + 0.78); for (const v of [15.0, 15.9, 16.75, 17.45]) G.box(c - 1.36, c + 1.36, v, v + 0.07, 0.2, S + 0.79)
	}
	// TİCARƏT to the left, MƏRKƏZİ to the right, XAQANİ down the pier: letters cut out of plate
	{ const line = Array.from({ length: 61 }, (_, i) => { const a = Math.PI / 2 * i / 60; return [3.32 * Math.cos(a), y + 0.1 + 4.95 * Math.sin(a)] }), run = [0]; for (let i = 1; i < 61; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
		for (const [word, s, from, to] of [['TİCARƏT', -1, 0.3, 5.35], ['MƏRKƏZİ', 1, 5.45, 0.35]]) { // evenly along the arch, whatever each letter's width
			const size = 0.66, W = [...word].map(q => WIDE(q) * size), gap = (Math.abs(to - from) - W.reduce((a, b) => a + b)) / 6; let t = from; const e = Math.sign(to - from)
			;[...word].forEach((q, i) => { t += e * W[i] / 2; const k = Math.min(59, run.findIndex(v => v > t) - 1), [p, n] = [line[k], line[k + 1]], f = (t - run[k]) / (run[k + 1] - run[k]), x = p[0] + (n[0] - p[0]) * f, v = p[1] + (n[1] - p[1]) * f, turn = Math.atan2(n[1] - p[1], p[0] - n[0]); letter(G, c + s * x, v, Z, -s * turn, size, q, 0xa53426); t += e * (W[i] / 2 + gap) })
		} }
	;[...'XAQANİ'].forEach((ch, i) => letter(G, c, 13.72 - i * 0.525, Z - 0.1, 0, 0.42, ch, 0xd99a16))
	for (const s of [-1, 1]) { const x = c + s * 2.5; G.as(PAINTED, 0x2c2f31); G.geo(new THREE.CylinderGeometry(0.27, 0.2, 0.42, 16).translate(x, 0.21, S + 1.55)); foliage(G, 420, 3 + s, (p, q, r) => { const a = q * 6.283, v = 0.42 * Math.sqrt(r) * (1 - 0.5 * p); return [x + Math.cos(a) * v, 0.42 + p * 0.75, S + 1.55 + Math.sin(a) * v] }, 0.06) }
}

// the great entrance on Xaqani: a tall block with its own shell between two columns, a wing with an arched window and four
// slim columns at each side, and over them the curved glass set far back
function gate(G, panes, shop, sign) {
	const H = K.GATE, g = d => K.on(2, d), x0 = g(H.x0), x1 = g(H.x1), c = g(H.x), d = H.x, h = H.half, Z = S + 0.95, n = G.fine ? 28 : 8, B = -H.deep
	for (const s of [-1, 1]) { // the wings
		const a = s < 0 ? x0 : c + h, b = s < 0 ? c - h : x1, m = (a + b) / 2, l = a - K.on(2, 0), r = b - K.on(2, 0)
		G.as(CARVED, WHITE); G.box(a, b, -0.6, 0.5, 0, S + 0.1); G.box(a, a + 0.42, 0.5, 4.65, 0, S); G.box(b - 0.42, b, 0.5, 4.65, 0, S); for (let i = 0; i < 14; i++) pyramid(G, a + (b - a) * (i + 0.5) / 14, 0.25, (b - a) / 14 * 0.92, 0.34, S + 0.1, 0.07)
		shop(2, l + 0.42, (l + r) / 2 - 0.03, 0.5, 3.7, 0.08, 'clothes'); shop(2, (l + r) / 2 + 0.03, r - 0.42, 0.5, 3.7, 0.08, 'clothes')
		G.as(METAL, INK); G.box(m - 0.035, m + 0.035, 0.5, 3.7, 0.08, 0.16); G.as(PAINTED, INK); G.box(a + 0.42, b - 0.42, 3.7, 4.65, 0, 0.16); sign(2, (l + r) / 2 - 1.6, (l + r) / 2 + 1.6, 3.85, 4.5, 0.18, s < 0 ? 'Brands' : 'Podium', 'bare')
		G.as(CARVED, WHITE); G.box(a, b, 4.62, 5.6, 0, S); G.mould(a, b, 4.62, [[0, 0], [0.08, 0.02], [0.08, 0.1], [0.14, 0.16], [0.14, 0.24], [0, 0.28]], false); G.mould(a, b, 5.4, [[0, 0], [0.1, 0.04], [0.2, 0.1], [0.2, 0.2], [-0.25, 0.24]], false)
		glazing(G, panes, a, b, 5.62, 10, 4, 61 + s, 0.05, 0.94); glazing(G, panes, m - 0.95, m + 0.95, 10, 11, 1, 66 + s, 0.05, 0.94)
		G.as(CARVED, WHITE); over(G, a, b, m, 10, 0.95, 0.95, 12.35, S, 0.05); G.mould(a, b, 9.98, [[0, 0], [0.06, 0.02], [0.06, 0.14], [0, 0.18]], false, S - 0.04)
		for (const e of [-2.05, -1.25, 1.25, 2.05]) pillar(G, m + e, S - 0.02, 0.17, 5.62, 10, WHITE); for (const e of [-2.3, 2.3]) hexagon(G, m + e, 11.3, 0.36, S)
		G.as(CARVED, WHITE); G.mould(a, b, 12.3, [[0, 0], [0.08, 0.03], [0.08, 0.16], ...curve(0.1, 0.18, 0.3, 0.36, -1, 3), [0.3, 0.52], [-0.2, 0.6]], false); G.box(a, b, 12.3, 12.85, B, S)
		if (G.fine) for (const [e, y] of [[-2.95, 5.75], [-2.95, 6.55], [2.95, 5.75], [2.95, 6.55], [2.95, 7.35]]) cooler(G, m + e, y, Math.abs(e * 3 + y) | 0)
	}
	// the block: sides, the niche of the doors, the wall round the shell, the frieze of little arches, the cornice
	const R = 1.95, deep = -1.1, y = 8.35, top = 12.1
	G.as(CARVED, WHITE); for (const s of [-1, 1]) { const a = s < 0 ? c - h : c + 2.62, b = s < 0 ? c - 2.62 : c + h; G.box(a, b, -0.6, y, 0, Z); G.box(s < 0 ? c - 2.62 : c + R, s < 0 ? c - R : c + 2.62, -0.6, y, deep, 0.1); G.quad([c + s * h, y, 0], [c + s * h, y, Z], [c + s * h, 14, Z], [c + s * h, 14, 0], [s, 0, 0]); for (let v = 0.9; v < y; v += 0.52) { G.as(CARVED, 0xb9b2a6); G.box(a + 0.002, b - 0.002, v, v + 0.022, Z, Z + 0.004); G.as(CARVED, WHITE) } }
	over(G, c - h, c + h, c, y, R, R, top, Z, 0); G.quad([c - 2.62, y, deep], [c + 2.62, y, deep], [c + 2.62, y, Z], [c - 2.62, y, Z], [0, -1, 0])
	{ const h0 = { x0: c - R, x1: c + R, y1: y + R, rise: R }; G.at(T(0, 0, Z - S), () => bands(G, h0, null, [[0, 0.16, 0.05], [0.16, 0.34, 0.12]])) }
	conch(G, c, y + 0.05, Z - 0.1, R - 0.03, R - 0.05, 1.5, 13)
	G.as(CARVED, WHITE); G.box(c - R, c + R, 5.3, y, deep, deep + 0.12); G.box(c - R, c + R, 3.75, 4.0, deep, deep + 0.2); for (const s of [-1, 1]) round(G, c + s * 2.3 - 0.62, c + s * 2.3 + 0.62, 7.75, [[1.05, 0], [1.12, 0.03], [1.12, 0.14], [1.2, 0.2], [1.2, 0.34], ...curve(1.22, 0.36, 1.36, 0.5, -1, 3), [1.36, 0.6], [0.9, 0.64]], 1.05, 0)
	for (const s of [-1, 1]) { const q = c + s * 2.3; G.box(q - 0.6, q + 0.6, 7.75, y, 0, S + 1.05); pillar(G, q, S + 0.62, 0.32, 1.05, 7.75, WHITE); G.as(CARVED, WHITE); G.geo(new THREE.CylinderGeometry(0.78, 0.82, 1.35, G.fine ? 28 : 10).translate(q, 0.375, S + 0.62)); G.geo(new THREE.CylinderGeometry(0.88, 0.84, 0.13, G.fine ? 28 : 10).translate(q, 0.99, S + 0.62)) }
	G.as(PAINTED, 0x1b2f4d); G.geo(new THREE.CircleGeometry(0.72, G.fine ? 36 : 14).translate(c, 6.6, deep + 0.14)); G.as(CARVED, WHITE); G.geo(new THREE.TorusGeometry(0.8, 0.1, 6, G.fine ? 36 : 14).translate(c, 6.6, deep + 0.14))
	for (const [a, b] of [[-R, -1.05], [-1.05, 0], [0, 1.05], [1.05, R]]) shop(2, d + a, d + b, 0.5, 3.7, deep + 0.1, 'houseware')
	G.as(PAINTED, 0x3c4a4c); G.box(c - R, c + R, 4.0, 5.3, deep, deep + 0.14); G.as(METAL, 0x8f9496); for (const x of [-R + 0.04, -1.05, 0, 1.05, R - 0.04]) G.box(c + x - 0.035, c + x + 0.035, 0.45, 3.75, deep + 0.1, deep + 0.18); G.box(c - R, c + R, 2.7, 2.8, deep + 0.1, deep + 0.19)
	for (const [word, y, size, hex] of [['KHAGANI', 4.68, 0.5, 0xe0a51c], ['MALL', 4.08, 0.46, 0xa8283a]]) { const W = [...word].map(q => WIDE(q) * size), gap = 0.07; let x = c - (W.reduce((a, b) => a + b) + gap * (W.length - 1)) / 2; [...word].forEach((q, i) => { letter(G, x + W[i] / 2, y, deep + 0.15, 0, size, q, hex, 1, GLOWING); x += W[i] + gap }) }
	for (const s of [-1, 1]) hexagon(G, c + s * 2.95, 11.1, 0.42, Z)
	G.as(CARVED, WHITE); { const m = 9, w = 2 * h / m; G.box(c - h, c + h, top, 13.5, 0, Z); for (let i = 0; i <= m; i++) { const q = c - h + i * w; if (i < m) over(G, q, q + w, q + w / 2, 13.0, w / 2 - 0.13, w / 2 - 0.13, 13.5, Z + 0.34, Z); G.at(T(q, 0, 0), () => { for (const [y0, y1, z] of [[12.35, 12.6, 0.14], [12.55, 12.82, 0.24], [12.78, 13.02, 0.34]]) G.box(-0.13, 0.13, y0, y1, Z - 0.02, Z + z) }) } }
	G.box(c - h - 0.05, c + h + 0.05, 13.48, 14.2, B, Z + 0.34); round(G, c - h, c + h, 13.46, [[Z - S + 0.34, 0], [Z - S + 0.42, 0.04], [Z - S + 0.42, 0.2], [Z - S + 0.56, 0.32], [Z - S + 0.56, 0.42], [Z - S + 0.7, 0.54], [Z - S + 0.7, 0.72], [0, 0.78]], Z - S + 0.34, B)
	G.as(CARVED, MARBLE); G.box(c - 2.62, c + 2.62, -0.6, 0.45, deep, S + 0.7); for (const [i, v] of [0.3, 0.15].entries()) G.box(c - 1.5 - i * 0.12, c + 1.5 + i * 0.12, -0.6, v, S + 0.7, S + 1.1 + i * 0.4) // steps
	// ---- the curved glass over it all ----
	const N = G.fine ? 24 : 12, D = B + 0.35, V = [12.8, 14.1, 15.4, 16.7, 18], P = (i, v, o = 0) => { const a = Math.PI * i / N; return [c - Math.cos(a) * (x1 - x0) / 2 * (1 - o * 0.06), v, D * Math.sin(a) + o] }, row = (v, o = 0) => Array.from({ length: N + 1 }, (_, i) => P(i, v, o))
	for (let j = 1; j < V.length; j++) for (let i = 0; i < N; i++) { const a = P(i, 0), b = P(i + 1, 0), r = Math.floor(i / 3) * 3; panes.push([a[0], b[0], V[j - 1], V[j], a[2], 71 + r * 0.53 + j * 1.9, P(r, 0)[0], P(r + 3, 0)[0], V[j - 1], V[j], b[2]]) }
	G.as(METAL, NAVY); for (let i = 1; i < N; i++) { const a = P(i, 0); G.box(a[0] - 0.03, a[0] + 0.03, V[0], 18, a[2], a[2] + 0.07) } for (const v of V) sheet(G, row(v - 0.03, 0.06), row(v + 0.03, 0.06), [0, 0, 1])
	G.as(CARVED, LEDGE); for (let j = 1; j < CROWN.length; j++) sheet(G, row(Y.cornice + CROWN[j - 1][1], CROWN[j - 1][0]), row(Y.cornice + CROWN[j][1], CROWN[j][0]), p => CROWN[j][1] - CROWN[j - 1][1] > 0.15 || CROWN[j][0] > CROWN[j - 1][0] ? [0, CROWN[j][0] > CROWN[j - 1][0] ? -0.2 : 0, 1] : [0, 1, 0])
	G.as(CARVED, CREAM, 0.8); sheet(G, row(Y.top - 0.05), row(0).map(p => [p[0], Y.top - 0.05, B - 0.3]), [0, 1, 0])
	;[...'XAQANİ'].forEach((ch, i) => letter(G, c - 2 + i * 0.8, 19.55, D + 0.3, 0, 0.8, ch, 0xd99a16, 1, GLOWING))
}

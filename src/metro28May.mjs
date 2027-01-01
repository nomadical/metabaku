// Draws the 28 May metro station's entrance hall and the beds on the square before it (measures and sources: metro28MayCore.mjs) with buildKit.mjs.
// Guesses: the north and east walls, what stands on the roof, the hall inside, how the shell is lit at night.
import * as THREE from 'three'
import { raise, foliage, CUT, CLAD, LEAF, METAL, PAVED, PLASTER, ROOF, TURF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import { line } from './letters.mjs?v=5'
import * as K from './metro28MayCore.mjs?v=1'

const SHELL = 0xc0a48a, PALE = 0xd6c4ae, FOOT = 0xcbb39a, UNDER = 0xa08c78, SEAM = 0x3a322a, BROWN = 0x54403a, SHEET = 0xaaa79f, FRAME = 0xd3d5d2, STEEL = 0x8e9492, SLAB = 0xa39d98, WHITE = 0xe4e2dc, DARK = 0x2a2d2f
const { SOFFIT, FLOOR, DECK, COPE, TIP, EAST, NE, NW, FOLD, EAST_LOW, NW_LOW, INNER, INNER_E, INNER_N, APEX, HALL, TERRACE } = K, LOW = -1.6, UP = [0, 1, 0]
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

export function metro28May(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'metro-28-may', glass: { tint: 0x1d4a43, warm: 1 }, px: 4096 })
}

// lamps under the overhang light the underside, the foot and the terrace; the faces catch a little from the square
function flood(x, y, z, n) {
	if (z > 6 || y > 17) return null
	if (n.y < -0.9 && Math.abs(y - SOFFIT) < 0.3) return [0.42, 0.35, 0.25]
	if (y < SOFFIT) { const k = n.y > 0.9 ? 0.15 : 0.27 * (0.55 + 0.45 * y / SOFFIT); return [k, 0.85 * k, 0.62 * k] }
	const k = n.y > 0.5 ? 0 : 0.13 * Math.max(0.3, 1 - (y - SOFFIT) / 14); return [k, 0.86 * k, 0.66 * k]
}

function draw(G) {
	G.lit(flood)
	const fine = G.fine
	// a flat many-sided piece seen from the side n points to
	const flat = (P, n) => { const c = cross(sub(P[1], P[0]), sub(P[2], P[0])), Q = dot(c, n) < 0 ? [...P].reverse() : P, N = unit(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0]))); for (let i = 1; i + 1 < Q.length; i++) G.tri(Q[0], Q[i], Q[i + 1], N) }
	// a face in level panels with open joints between them: a b its foot, d c its top; n roughly outwards; seen: how the panels are drawn
	const banded = (a, b, c, d, out, N, hex, cope = 0, gap = 0.07) => {
		const n = (() => { const q = unit(cross(sub(mix(b, c, 0.5), mix(a, d, 0.5)), sub(mix(d, c, 0.5), mix(a, b, 0.5)))); return dot(q, out) < 0 ? q.map(v => -v) : q })(), P = (u, v, k = 0) => add(mix(mix(a, b, u), mix(d, c, u), v), n, k)
		const h = u => Math.hypot(...sub(P(u, 1), P(u, 0))), nu = fine ? Math.max(1, Math.ceil(Math.hypot(...sub(b, a)) / 3)) : 1, strip = (f, g, m) => { for (let i = 0; i < nu; i++) { const u = i / nu, w = (i + 1) / nu; G.quad(f(u), f(w), g(w), g(u), m) } }
		if (!fine) { G.as(CUT, hex); strip(u => P(u, 0), u => P(u, 1), n); return P }
		const edge = (i, u) => cope ? Math.min(1, i / N) * (1 - cope / h(u)) : i / N
		G.as(CUT, SEAM); { const l = Math.hypot(...sub(b, a)), U = u => Math.min(1 - 0.12 / l, Math.max(0.12 / l, u)); strip(u => P(U(u), 0.02, -0.12), u => P(U(u), 1 - 0.3 / h(u), -0.12), n) } // the dark behind the joints, kept inside the edges
		for (let i = 0; i < N; i++) { const lo = u => edge(i, u) + (i ? gap / 2 / h(u) : 0), hi = u => edge(i + 1, u) - (i < N - 1 ? gap / 2 / h(u) : 0); G.as(CUT, hex, 1 + 0.025 * ((i * 7) % 3 - 1)); strip(u => P(u, lo(u)), u => P(u, hi(u)), n); for (const [e, s] of [[lo, -1], [hi, 1]]) strip(u => P(u, e(u), -0.12), u => P(u, e(u)), [0, s, 0]) }
		if (cope) { G.as(CUT, PALE); const e = u => 1 - cope / h(u); strip(u => P(u, e(u), 0.05), u => P(u, 1, 0.05), n); strip(u => P(u, e(u), 0), u => P(u, e(u), 0.05), [0, -1, 0]) }
		return P
	}
	const at = (p, y) => [p[0], y, p[1]], xzOf = p => [p[0], p[2]]

	// ---------- the shell: two long faces folding at the prow, two plain walls behind ----------
	banded(FOLD, EAST_LOW, EAST, TIP, [0, -0.4, 1], K.BANDS, SHELL, COPE); banded(NW_LOW, FOLD, TIP, NW, [-1, -0.4, 0], K.BANDS, SHELL, COPE)
	const down = (p, q) => { const t = (p[1] - LOW) / (p[1] - q[1]); return mix(p, q, t) }, SE0 = down(EAST, EAST_LOW), NW0 = down(NW, NW_LOW), NE0 = [NE[0] - 1.6, LOW, NE[2] + 1.6] // where the leaning ends run into the ground
	banded(NW0, NE0, NE, NW, [0, 0, -1], 7, SHELL, COPE); banded(NE0, SE0, EAST, NE, [1, 0, 0], 7, SHELL, COPE)
	// from above: the two bands behind the prow, their inner sides, the low roof, the raised plane over the hall
	const roof = (P, hex = SHEET) => { G.as(ROOF, hex); flat(P, UP) }
	roof([TIP, EAST, INNER_E, INNER]); roof([TIP, INNER, INNER_N, NW]); const low = p => [p[0], DECK, p[2]]
	for (const [a, b, n] of [[INNER, INNER_E, [0, 0, -1]], [INNER_N, INNER, [1, 0, 0]]]) { G.as(CUT, UNDER); flat([low(a), low(b), b, a], n) }
	roof([low(INNER), low(INNER_E), low(APEX), low(INNER_N)], 0x8f8c86); roof([low(INNER_E), low(EAST), low(NE), low(APEX)], 0x77746f)
	roof([NW, NE, APEX]); flat([NW, APEX, INNER_N], UP); G.as(CUT, PALE); for (const [a, b, n] of [[NW, APEX, [-0.3, 0, 1]], [APEX, NE, [1, 0, 0.3]]]) { const o = unit(n); flat([add(a, [0, -0.55, 0]), add(b, [0, -0.55, 0]), b, a], n); if (fine) G.strut(add(a, [0, 0.01, 0]), add(b, [0, 0.01, 0]), 0.3, 0.04, UP) } // its edge
	{ // the light band under that edge
		const n = 14, A = [INNER_N[0] + 1, 0, INNER_N[2] + 0.4], B = [APEX[0] - 0.8, 0, APEX[2] - 0.6], top = t => mix(NW, APEX, t)[1] - 0.55
		for (let i = 0; i < n; i++) { const p = mix(A, B, i / n), q = mix(A, B, (i + 1) / n); G.pane([p[0], DECK, p[2]], [q[0], DECK, q[2]], [q[0], top((i + 1) / n), q[2]], [p[0], top(i / n), p[2]], { size: [4, 3], veil: 0, seed: i * 0.13 }) }
		G.as(CUT, UNDER); flat([[APEX[0] - 0.8, DECK, APEX[2] - 0.6], [NE[0] - 1, DECK, NE[2] + 0.8], [NE[0] - 1, NE[1] - 0.3, NE[2] + 0.8], [APEX[0] - 0.8, APEX[1] - 0.4, APEX[2] - 0.6]], [1, 0, 0.4])
	}
	if (fine) {
		// standing seams, square to each piece's long edge
		G.as(METAL, 0x86837b); const seams = (a, b, c, d, n) => { for (let i = 1; i < n; i++) G.strut(add(mix(a, b, i / n), [0, 0.005, 0]), add(mix(d, c, i / n), [0, 0.005, 0]), 0.06, 0.07, UP) }
		seams(TIP, EAST, INNER_E, INNER, 17); seams(NW, TIP, INNER, INNER_N, 11)
		for (let i = 1; i < 13; i++) { const t = i / 13, p = mix(NW, NE, t), k = 0.777; const q = t < k ? mix(NW, APEX, t / k) : mix(NE, APEX, (1 - t) / (1 - k)); G.strut(add(p, [0, 0.005, 0]), add(q, [0, 0.005, 0]), 0.06, 0.07, UP) }
		// the open corner behind the east wall: cooling plant, ducts, vents
		for (let i = 0; i < 9; i++) { const x = 72.4 + (i % 3) * 2.1 + (i / 3 | 0) * 0.35, z = -9 - (i / 3 | 0) * 3.1; G.as(METAL, 0xc9ccca); G.box(x - 0.75, x + 0.75, DECK + 0.15, DECK + 1.55, z - 0.45, z + 0.45, 'b'); G.as(METAL, DARK); G.box(x - 0.5, x + 0.5, DECK + 0.35, DECK + 1.35, z + 0.45, z + 0.47, 'k'); G.turn(x, z, [[0.4, 0], [0.4, 0.06], [0.08, 0.07]], 14, DECK + 1.55) }
		G.as(METAL, 0xb6b9b8); G.box(73.5, 79, DECK + 0.3, DECK + 0.95, -20.4, -19.7, ''); G.box(78.4, 79, DECK + 0.3, DECK + 0.95, -27, -19.7, ''); for (const [x, z] of [[30, -24], [40, -17], [52, -11]]) G.turn(x, z, [[0.3, 0], [0.3, 0.8], [0.5, 0.85], [0.5, 1], [0.05, 1.12]], 12, DECK)
	}

	// ---------- the foot: two tapering faces under the fold, the name and the metro's sign on each ----------
	{
		const f = unit(sub(EAST_LOW, FOLD)), w = unit(sub(NW_LOW, FOLD)), c = K.FOOT.at, top = K.FOOT.top, b = K.FOOT.low, B = [c[0], 0, c[1]], faces = [[B, add(B, f, b), add(FOLD, f, top), FOLD, [0, 0, 1], 1], [add(B, w, b), B, FOLD, add(FOLD, w, top), [-1, 0, 0], 1]]
		const drop = p => { const t = LOW / SOFFIT; return add(p, [0, LOW, 0]).map((v, i) => i === 1 ? LOW : v + 0 * t) }
		for (const [a, q, c1, d1, n] of faces) { G.as(CUT, FOOT); flat([drop(a), drop(q), q, a], n); const P = banded(a, q, c1, d1, n, 4, FOOT, 0, 0.05); if (fine) sign(P, a, q, c1, d1) }
		G.as(CUT, UNDER); flat([drop(add(B, w, b)), drop(add(B, f, b)), add(FOLD, f, top), add(FOLD, w, top)], [1, 0, -1])
	}
	function sign(P) {
		const L = (u, y) => P(u, y / SOFFIT, 0.004), W = Math.hypot(...sub(P(1, 0.55), P(0, 0.55))), n = unit(cross(sub(P(1, 0.5), P(0, 0.5)), sub(P(0.5, 1), P(0.5, 0)))), text = (t, h, y, d, hex, kind = CUT) => { G.as(kind, hex); const { strokes, w } = line(t), r = (x, v) => L(0.5 + (x - w / 2) * h / W, y + v * h); for (const [a, b, e, g] of strokes) G.strut(r(a, b), r(e, g), h * 0.13, d, n) }
		text('BAKI METROPOLİTENİ', 0.17, 4.75, 0.006, 0x7d6c55); text('28 MAY', 0.44, 4.12, 0.008, 0x6f5f4a); text('STANSİYASI', 0.17, 3.8, 0.006, 0x7d6c55)
		// the metro's sign: four slanting ribbons folded into an M
		;[[0xe5c21b, -0.62, 0.05, -0.28, 0.62], [0x4a9f43, -0.3, 0.62, 0.02, 0.08], [0xd6323c, -0.06, 0.05, 0.3, 0.62], [0x2f6fb8, 0.26, 0.62, 0.62, 0.05]].forEach(([c, x0, y0, x1, y1], i) => { G.as(PLASTER, c); G.strut(L(0.5 + x0 / W, 2.75 + y0), L(0.5 + x1 / W, 2.75 + y1), 0.24, i & 1 ? 0.02 : 0.03, n) })
		text('METRO', 0.24, 2.38, 0.012, 0x2b2b2c)
	}

	// ---------- the underside ----------
	const H = HALL, under = [FOLD, EAST_LOW, at(H.se, SOFFIT), at(H.sw, SOFFIT), at(H.nw, SOFFIT), NW_LOW]
	G.as(CUT, UNDER); flat([FOLD, EAST_LOW, at(H.se, SOFFIT), at(H.sw, SOFFIT)], [0, -1, 0]); flat([FOLD, at(H.sw, SOFFIT), at(H.nw, SOFFIT), NW_LOW], [0, -1, 0])
	if (fine) {
		G.as(CUT, SEAM); for (let i = 1; i < 16; i++) { const t = i / 16; G.strut(add(mix(FOLD, EAST_LOW, t), [0, -0.002, 0]), add(mix(at(H.sw, SOFFIT), at(H.se, SOFFIT), t), [0, -0.002, 0]), 0.035, 0.006, [0, -1, 0]) }
		G.as(PLASTER, 0xfff3dc); const lamps = (a, b, c, d, n) => { for (let i = 0; i < n; i++) { const p = mix(mix(a, b, (i + 0.5) / n), mix(d, c, (i + 0.5) / n), 0.5), s = G.L.length; G.box(p[0] - 0.13, p[0] + 0.13, SOFFIT - 0.03, SOFFIT - 0.005, p[2] - 0.13, p[2] + 0.13, 't'); for (let j = s; j < G.L.length; j += 3) { G.L[j] = 2.4; G.L[j + 1] = 2; G.L[j + 2] = 1.45 } } }
		lamps(FOLD, EAST_LOW, at(H.se, SOFFIT), at(H.sw, SOFFIT), 18); lamps(NW_LOW, FOLD, at(H.sw, SOFFIT), at(H.nw, SOFFIT), 9)
	}

	// ---------- the glass hall ----------
	// a place whose x runs along a wall from p to q, z out of it
	const along = (p, q, f) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d); G.at(new THREE.Matrix4().makeRotationY(-Math.atan2(d[1], d[0])).setPosition(p[0], 0, p[1]), () => f(l)) }
	const doors = (x, n, w, z = 0.03) => { // glazed leaves in pale frames, a lamp box with the way in over them
		const h = FLOOR + K.DOOR_H; for (let i = 0; i < n; i++) { const a = x + i * w, b = a + w; G.pane([a, FLOOR, z], [b, FLOOR, z], [b, h, z], [a, h, z], { size: [w * n, K.DOOR_H], at: [i * w, 0], veil: 0, light: 1.6, seed: 0.3 }); G.as(METAL, FRAME); G.box(a, a + 0.08, FLOOR, h, z, z + 0.09, 'k'); G.box(b - 0.08, b, FLOOR, h, z, z + 0.09, 'k'); G.box(a, b, FLOOR, FLOOR + 0.16, z, z + 0.08, 'k'); G.box(a, b, h - 0.1, h, z, z + 0.09, 'k'); if (fine) { G.box(a, b, FLOOR + 0.95, FLOOR + 1.03, z, z + 0.07, 'k'); const k = i & 1 ? a + 0.17 : b - 0.17; G.as(METAL, 0xe2e4e3); G.strut([k, FLOOR + 0.85, z + 0.1], [k, FLOOR + 1.6, z + 0.1], 0.035, 0.05, [0, 0, 1]) } }
		G.as(METAL, FRAME); G.box(x - 0.1, x + n * w + 0.1, h, h + 0.14, 0, 0.2, 'k')
	}
	const glazed = (x0, x1, seed, holes = []) => { // tall teal panes, thin rails across, slim posts
		const n = Math.max(1, Math.round((x1 - x0) / 3.1)), w = (x1 - x0) / n, y1 = SOFFIT
		for (let i = 0; i < n; i++) G.pane([x0 + i * w, FLOOR, 0], [x0 + (i + 1) * w, FLOOR, 0], [x0 + (i + 1) * w, y1, 0], [x0 + i * w, y1, 0], { size: [w, y1 - FLOOR], veil: 0, light: 2.2, seed: (seed + i * 0.17) % 1 })
		G.as(METAL, STEEL); for (let i = 0; i <= n; i++) { const x = x0 + i * w; if (!holes.some(([a, b]) => x > a + 0.05 && x < b - 0.05)) G.box(x - 0.045, x + 0.045, FLOOR, y1, 0, 0.12, 'ktb') }
		if (fine) for (const y of [FLOOR + 1.3, FLOOR + K.DOOR_H + 0.07, FLOOR + 3.9]) for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w; if (y < FLOOR + 2 && holes.some(([p, q]) => a < q && b > p)) continue; G.box(a, b, y - 0.022, y + 0.022, 0, 0.06, 'k') }
	}
	const box = (x, y, d = 0.25) => { G.as(METAL, 0xe8eae8); G.box(x - 0.42, x + 0.42, y, y + 0.84, 0.06, 0.06 + d, 'k'); if (fine) { G.as(PLASTER, 0x3c2f52); G.box(x - 0.3, x + 0.3, y + 0.12, y + 0.72, 0.06 + d, 0.07 + d, 'k'); G.as(PLASTER, 0xf4f4f4); G.box(x - 0.17, x + 0.17, y + 0.24, y + 0.6, 0.07 + d, 0.075 + d, 'k') } }
	along(H.sw, H.se, l => {
		glazed(0, l, 0.1, K.DOORS.map(([x, n, w]) => [x, x + n * w])); G.as(CUT, 0x8b8580); G.box(0, l, LOW, FLOOR + 0.14, -0.1, 0.06, 'kb')
		K.DOORS.forEach(([x, n, w]) => { doors(x, n, w, 0.14); box(x + n * w / 2, FLOOR + K.DOOR_H + 0.3) })
		K.POSTERS.forEach(([a, b], i) => { // big notices behind steel frames: pale fields with blocks of colour
			const y0 = FLOOR + 0.45, y1 = FLOOR + 3.3; G.as(METAL, STEEL); G.box(a, b, y0, y1, 0.08, 0.16, 'k'); G.as(PLASTER, i ? 0xefeae6 : 0xe9eef2); G.box(a + 0.08, b - 0.08, y0 + 0.08, y1 - 0.08, 0.16, 0.165, 'k'); if (!fine) return
			const w = b - a; if (i) { G.as(PLASTER, 0xa6263a); G.box(a + 0.3, b - 0.3, y1 - 0.75, y1 - 0.35, 0.165, 0.168, 'k'); for (let k = 0; k < 9; k++) { G.as(PLASTER, [0xd9897a, 0x86a7c4, 0xe3c27a, 0x9bb58a, 0xc7a0bd][k % 5]); const x = a + 0.4 + k * (w - 0.8) / 9; G.box(x, x + (w - 0.8) / 9 - 0.12, y0 + 0.3, y0 + 1.5 + 0.25 * (k % 3), 0.165, 0.168, 'k') } }
			else { G.as(PLASTER, 0x2f6fa8); G.box(a + 0.08, a + w * 0.34, y0 + 0.08, y1 - 0.08, 0.165, 0.168, 'k'); G.as(PLASTER, 0x9fb7c8); G.box(a + w * 0.42, b - 0.5, y0 + 0.5, y0 + 1.5, 0.165, 0.168, 'k'); G.as(PLASTER, 0x3c4a58); for (let k = 0; k < 3; k++) G.box(a + w * 0.42, b - 0.6 - k * 0.7, y1 - 0.6 - k * 0.28, y1 - 0.48 - k * 0.28, 0.165, 0.168, 'k') }
		})
	})
	along(H.nw, H.sw, l => {
		const g = l - K.SIDE.glass, [e, n, w] = K.SIDE.doors; glazed(g, l, 0.6, [[g + e, g + e + n * w]]); doors(g + e, n, w, 0.14); G.as(CUT, 0x8b8580); G.box(g, l, LOW, FLOOR + 0.14, -0.1, 0.06, 'kb')
		const c = Math.round(g / 1.55), s = g / c; if (!fine) { G.as(CUT, BROWN); G.box(0, g, LOW, SOFFIT, -0.1, 0, 'kbt') } else { G.as(CUT, 0x231a17); G.box(0, g, LOW, SOFFIT, -0.2, -0.06, 'kbt'); for (let i = 0; i < c; i++) for (let j = 0; j < 6; j++) { G.as(CUT, BROWN, 0.94 + 0.12 * ((i * 5 + j * 3) % 4) / 3); const y = LOW + 0.2 + j * 1.28; G.box(i * s + 0.012, (i + 1) * s - 0.012, y, Math.min(SOFFIT, y + 1.268), -0.06, 0, 'k') } }
		// ticket machines and notices by the glass
		for (const x of [g - 1.3, g - 2.7]) { G.as(METAL, 0xb9bfc4); G.box(x - 0.55, x + 0.55, FLOOR - 0.6, FLOOR + 1.55, 0, 0.75, 'k'); if (fine) { G.as(METAL, 0x16324a); G.box(x - 0.32, x + 0.1, FLOOR + 0.78, FLOOR + 1.24, 0.75, 0.765, 'k'); G.as(METAL, DARK); G.box(x + 0.2, x + 0.42, FLOOR + 0.55, FLOOR + 1.1, 0.75, 0.762, 'k'); G.box(x - 0.3, x + 0.3, FLOOR + 0.02, FLOOR + 0.24, 0.75, 0.76, 'k'); G.as(PLASTER, 0x2b8f6a); G.box(x - 0.45, x + 0.45, FLOOR + 1.34, FLOOR + 1.48, 0.75, 0.76, 'k') } }
		if (fine) for (let i = 0; i < 4; i++) { const x = g - 4.4 - i * 0.95; G.as(METAL, FRAME); G.box(x - 0.42, x + 0.42, FLOOR + 0.4, FLOOR + 1.5, 0, 0.05, 'k'); G.as(PLASTER, [0xf0ede4, 0xdfe7ee, 0xf2efe8, 0xe9e2d2][i]); G.box(x - 0.37, x + 0.37, FLOOR + 0.45, FLOOR + 1.45, 0.05, 0.055, 'k') }
		// the rain and the cold air: grilles near the back
		if (fine) for (const x of [6, 9.2]) { G.as(METAL, 0x3a302c); G.box(x - 1.1, x + 1.1, 3.1, 4.5, 0, 0.05, 'k'); for (let y = 3.18; y < 4.45; y += 0.13) G.box(x - 1.05, x + 1.05, y, y + 0.05, 0.05, 0.1, 'k') }
	})
	G.as(CLAD, SHELL); flat([NW0, at(H.nw, LOW), at(H.nw, SOFFIT), NW_LOW], [0, 0, 1]); flat([SE0, at(H.se, LOW), at(H.se, SOFFIT), EAST_LOW], [-0.3, 0, 1])
	// north wall: a steel door and grilles
	if (fine) along([NE[0], NE[2]], [NW_LOW[0], NW_LOW[2]], l => { for (const x of [14, 38]) { G.as(METAL, 0x7f7565); G.box(x, x + 2, 1.6, 4.2, -2.6, -0.6, 'k'); G.as(METAL, 0x6f6657); G.box(x + 0.98, x + 1.02, 1.7, 4.1, -0.6, -0.59, 'k') } })

	// ---------- the terrace and its steps ----------
	{
		const E = TERRACE, G1 = [at(H.sw, FLOOR), at(H.se, FLOOR), ...[...E].reverse().map(p => at(p, FLOOR))]; G.as(PAVED, SLAB); flat([at(H.sw, FLOOR), at(E[0], FLOOR), at(E[1], FLOOR)], UP); flat([at(H.sw, FLOOR), at(E[1], FLOOR), at(E[2], FLOOR), at(H.se, FLOOR)], UP)
		const n = K.STEPS, tread = [0xa9a29a, 0x9c958d]
		const stairs = (E, out, face, n) => { const P = i => E.map((p, j) => [p[0] + out[j][0] * i * K.TREAD, p[1] + out[j][1] * i * K.TREAD]), L = P(n - 1), m = E.length - 1, y1 = FLOOR - (n - 1) * K.RISE
			for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), y = FLOOR - i * K.RISE; for (let j = 1; j <= m; j++) { G.as(CUT, tread[i & 1]); flat([at(a[j - 1], y - K.RISE), at(a[j], y - K.RISE), at(a[j], y), at(a[j - 1], y)], face); if (i < n - 1) flat([at(a[j - 1], y - K.RISE), at(a[j], y - K.RISE), at(b[j], y - K.RISE), at(b[j - 1], y - K.RISE)], UP); if (fine) { G.as(CUT, 0x6e6863); const o = [out[j - 1], out[j]]; G.strut(at([a[j - 1][0] - o[0][0] * 0.07, a[j - 1][1] - o[0][1] * 0.07], y + 0.001), at([a[j][0] - o[1][0] * 0.07, a[j][1] - o[1][1] * 0.07], y + 0.001), 0.05, 0.003, UP) } } }
			G.as(CUT, tread[0]); for (let j = 1; j <= m; j++) flat([at(L[j - 1], LOW), at(L[j], LOW), at(L[j], y1), at(L[j - 1], y1)], face); G.as(CUT, 0x8b8580)
			for (const [k, q] of [[0, 1], [m, m - 1]]) flat([at(E[k], LOW), at(L[k], LOW), at(L[k], y1), at(E[k], FLOOR)], [E[k][0] - E[q][0], 0, E[k][1] - E[q][1]]); return L }
		stairs(E, [[-0.5, 0.86], [-0.2, 1], [0, 1]], [0, 0, 1], n)
		const W = K.WEST, wall = (z => { const t = (z - H.sw[1]) / (H.nw[1] - H.sw[1]); return [H.sw[0] + (H.nw[0] - H.sw[0]) * t, z] })(W[1][1]); G.as(PAVED, SLAB); flat([at(H.sw, FLOOR), at(E[0], FLOOR), at(W[0], FLOOR), at(W[1], FLOOR), at(wall, FLOOR)], UP); stairs(W, [[-0.93, -0.37], [-0.93, -0.37]], [-1, 0, 0], n)
		G.as(CUT, 0x8b8580); flat([at(E[0], LOW), at(W[0], LOW), at(W[0], FLOOR), at(E[0], FLOOR)], [-1, 0, 1]); flat([at(W[1], LOW), at(wall, LOW), at(wall, FLOOR), at(W[1], FLOOR)], [0, 0, -1])
		flat([at(E[2], LOW), at(H.se, LOW), at(H.se, FLOOR), at(E[2], FLOOR)], [1, 0, 0])
		if (fine) for (const x of [33, 43, 53, 63, 73]) { // pairs of steel handrails down the steps
			const z = E[1][1] + (x - 30) / 49 * (E[2][1] - E[1][1]), run = (n - 1) * K.TREAD; for (const dx of [0, 1.6]) { G.as(METAL, 0xc4c8c8); G.strut([x + dx, FLOOR + 0.92, z - 0.35], [x + dx, FLOOR + 0.92, z], 0.05, 0.05, UP); G.strut([x + dx, FLOOR + 0.92, z], [x + dx, FLOOR + 0.92 - (n - 1) * K.RISE, z + run], 0.05, 0.05, UP); for (const t of [-0.12, 0.5, 1]) { const f = Math.max(0, t); G.turn(x + dx, z + run * t, [[0.022, 0], [0.022, 0.95]], 8, FLOOR - f * (n - 1) * K.RISE - 0.02) } } }
	}
	square(G)
}

// ---------- the beds on the square: low white walls round grasses, shrubs and young trees; an olive in a pot, bins, lamp posts ----------
const place = ([e, n]) => { const [u, v] = K.TIP_AT, X = e - u, N = n - v, a = K.TURN * Math.PI / 180; return [X * Math.sin(a) + N * Math.cos(a), X * Math.cos(a) - N * Math.sin(a)] }
export const beds = () => K.BEDS.map(B => B.map(place))
function square(G) {
	const R = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) }, area = P => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1] }, 0) / 2, inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
	const toEdge = (p, r) => Math.min(...r.map((a, i) => { const b = r[(i + 1) % r.length], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1]) }))
	beds().forEach((P, b) => {
		const S = area(P) > 0 ? [...P].reverse() : P, y0 = Math.min(1.15, Math.max(0.35, 0.4 + 0.012 * (S.reduce((t, p) => t + p[0], 0) / S.length))), w = 0.42, c = S.reduce((t, p) => [t[0] + p[0] / S.length, t[1] + p[1] / S.length], [0, 0])
		G.as(CUT, WHITE); G.mould(S, y0, [[-w, -1.8], [0, -1.8], [0, -0.03], [-0.03, 0], [-w, 0], [-w, -0.14]], { step: 2.5 })
		G.as(TURF, 0x4c4a35); for (let i = 0; i < S.length; i++) { const p = S[i], q = S[(i + 1) % S.length]; const f = [[c[0], y0 - 0.1, c[1]], [p[0], y0 - 0.1, p[1]], [q[0], y0 - 0.1, q[1]]]; G.tri(f[0], f[1], f[2], UP); G.tri(f[0], f[2], f[1], UP) }
		const X = S.map(p => p[0]), Z = S.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); let n = 0; const want = Math.min(G.fine ? 60 : 14, Math.abs(area(S)) * (G.fine ? 0.62 : 0.18))
		for (let i = 0; i < 600 && n < want; i++) { const p = [x0 + (x1 - x0) * R(b * 911 + i * 2), z0 + (z1 - z0) * R(b * 911 + i * 2 + 1)]; if (!inside(p, S) || toEdge(p, S) < 0.75) continue; const k = R(i + b * 77 + 5000), tone = k < 0.4 ? [0x4d6a37, 0x3f5a2d, 0x5b7a41, 0x35502a] : k < 0.62 ? [0x5b2f33, 0x6d3a3a, 0x4a2a2e, 0x7a4a40] : null; n++
			if (tone) foliage(G, p[0], y0 + 0.2, p[1], 0.5 + 0.22 * R(i + 9), 0.34 + 0.16 * R(i + 19), b * 31 + i, 230, 0.095, tone)
			else if (G.fine) for (let j = 0; j < 46; j++) { const a = R(i * 57 + j) * 6.283, l = 0.35 + 0.4 * R(i * 91 + j + 3), t = 0.12 + 0.4 * R(i * 13 + j + 7), c0 = Math.cos(a), s0 = Math.sin(a), g = [p[0] + c0 * 0.07, y0 - 0.1, p[1] + s0 * 0.07], e = [p[0] + c0 * (0.07 + t), y0 - 0.1 + l, p[1] + s0 * (0.07 + t)], d = [-s0 * 0.018, 0, c0 * 0.018], N = unit([c0 * 0.5, 0.7, s0 * 0.5]); G.as(LEAF, k < 0.82 ? [0xb0894f, 0xa3753f, 0xc29c62][j % 3] : [0x86954c, 0x9aa75c, 0x748743][j % 3]); G.tri(add(g, d), add(g, d, -1), e, N); G.tri(add(g, d, -1), add(g, d), e, N) }
			else { G.as(LEAF, 0xa08a55); G.geo(new THREE.IcosahedronGeometry(0.42, 0).translate(p[0], y0 + 0.15, p[1])) } }
		if (b && Math.abs(area(S)) > 20) { const h = 3.6 + 1.2 * R(b), x = c[0], z = c[1]; G.as(WOOD, 0x6b5a4a); G.turn(x, z, [[0.07, -0.1], [0.05, h * 0.5], [0.02, h]], 8, y0); if (G.fine) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = y0 + h * (0.42 + 0.07 * i); G.strut([x, y, z], [x + Math.cos(a) * 0.8, y + 0.7, z + Math.sin(a) * 0.8], 0.03, 0.03, UP) } foliage(G, x, y0 + h * 0.86, z, 1.1, 1.4, b * 13, 1500, 0.13, [0x6f8a45, 0x89953f, 0xa77f3c, 0x5d7a3d]) }
	})
	if (G.fine) for (const [x, z, y] of [[14.5, 6.2, 0.05], [36, 10.8, 0.35], [60, 10.6, 0.7]]) { // an olive in a wide iron bowl
		G.as(METAL, 0x5a463c); G.turn(x, z, [[0.42, -0.6], [0.5, 0], [0.86, 0.72], [0.88, 0.8], [0.8, 0.8], [0.78, 0.7], [0.02, 0.68]], 28, y); G.as(WOOD, 0x7b6d5b); for (const [a, r] of [[0.3, 0.09], [2.4, 0.08], [4.6, 0.07]]) G.strut([x, y + 0.65, z], [x + Math.cos(a) * 0.35, y + 1.7, z + Math.sin(a) * 0.35], r * 2, r * 2, unit([Math.sin(a), 0, -Math.cos(a)])); foliage(G, x, y + 2.35, z, 1.15, 0.85, x, 1500, 0.085, [0x8b9a7a, 0x76876a, 0x9aa88b, 0x66785b]) }
	for (const [x, z] of [[11, 3.5], [34, 7.2], [57, 7.4]]) { if (!G.fine) break; const y = x < 20 ? 0 : x < 50 ? 0.3 : 0.6; G.as(CUT, WHITE); G.box(x - 0.28, x + 0.28, y - 0.8, y + 0.82, z - 0.28, z + 0.28, 'b'); G.as(METAL, 0x6d4031); G.box(x - 0.29, x + 0.29, y + 0.82, y + 1.08, z - 0.29, z + 0.29, 'b'); G.as(METAL, DARK); G.box(x - 0.2, x + 0.2, y + 0.88, y + 1.0, z + 0.29, z + 0.295, 'k') }
	for (const [x, z] of [[4, 5.5], [28, 9.5], [52, 9.8], [74, 10.2]]) { // slim posts with swivelling lamps
		G.as(METAL, 0x4b4d4f); G.turn(x, z, [[0.11, -1], [0.1, 5], [0.085, 7.2], [0.02, 7.22]], 12, 0); for (const [h, a] of [[7, 0.4], [6.2, 2.6], [5.5, 4.4]]) { const c = Math.cos(a), s = Math.sin(a); G.as(METAL, 0x4b4d4f); G.strut([x, h, z], [x + c * 0.45, h, z + s * 0.45], 0.06, 0.06, UP); G.box(x + c * 0.6 - 0.15, x + c * 0.6 + 0.15, h - 0.12, h + 0.14, z + s * 0.6 - 0.15, z + s * 0.6 + 0.15, 'b'); const f = G.L.length; G.as(PLASTER, 0xf6efdc); G.box(x + c * 0.6 - 0.13, x + c * 0.6 + 0.13, h - 0.14, h - 0.12, z + s * 0.6 - 0.13, z + s * 0.6 + 0.13, 't'); for (let j = f; j < G.L.length; j += 3) { G.L[j] = 3; G.L[j + 1] = 2.5; G.L[j + 2] = 1.8 } }
	}
}

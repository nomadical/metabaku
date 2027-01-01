// Draws the Baku City Main Police Department (measures and sources: policeHeadquartersCore.mjs) with buildKit.mjs.
// Guesses: everything behind (the yard side, the ends of the two arms), the roofs, the yard's beds and trees, the evening light.
import * as THREE from 'three'
import { raise, foliage, T, facing, CUT, CLAD, LEAF, METAL, PAVED, PLASTER, ROOF, TURF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=6'
import { line } from './letters.mjs?v=5'
import * as K from './policeHeadquartersCore.mjs?v=1'

const { HALF, OUT, DEEP, WING, SIDE, COURT, STRIPS, SSTRIPS, LOWER, UPPER, TOPS, X, ROWS, W, H, SX, BAND, BAY, PARAPET, PLINTH, FLOOR, CANOPY, STEPS, EMBLEM, NAME, YARD } = K
const GREY = 0x9a9794, DARK = 0x817e7b, WHITE = 0xe9e6dd, JOINT = 0xb3b0a7, FRAME = 0x2b2a2c, STEEL = 0xc9ccd0, GOLD = 0xdcbd72, IRON = 0x232223, CLAY = 0x8a5a47, LOW = -2
const F = [0, 0, 1], UP = [0, 1, 0], chance = i => { const v = Math.sin(i * 12.9898 + 7.3) * 43758.5453; return v - Math.floor(v) }
const along = (p, q) => ({ m: facing(p[0], 0, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), l: Math.hypot(q[0] - p[0], q[1] - p[1]) }), flip = (l, A) => A.map(([a, b]) => [l - b, l - a]).reverse()

export function policeHeadquarters(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'police-headquarters', glass: { tint: 0x44586a, warm: 0.4 }, px: 4096 })
}

// a guess: lamps under the canopy, a wash up the middle from the canopy's roof, the rest faintly from the yard
function flood(x, y, z, n) {
	if (z < DEEP + 1 || (Math.abs(x) < COURT.half && z < COURT.z + 1)) return [0.015, 0.014, 0.012]; if (n.y > 0.8 && y > FLOOR + 0.1) return null
	if (Math.abs(x) < CANOPY.half && z < CANOPY.out + 1 && y < CANOPY.y[0] + 0.01 && y > FLOOR - 0.1) return [0.36, 0.31, 0.22]
	if (Math.abs(x) < BAY.half && z > 0.3 && y > CANOPY.y[1]) { const k = 0.05 + 0.3 * Math.max(0, 1 - (y - CANOPY.y[1]) / 15) ** 1.5; return [k, 0.9 * k, 0.72 * k] }
	const k = 0.035 + 0.12 * Math.max(0, 1 - y / 12) ** 2; return [k, 0.88 * k, 0.68 * k]
}

function draw(G) {
	G.lit(flood); const fine = G.fine
	const on = (p, q, f) => { const { m, l } = along(p, q); G.at(m, () => f(l)) }
	const bar = (x0, y0, x1, y1, z, w = 0.06, d = 0.05) => G.strut([x0, y0, z], [x1, y1, z], w, d, F)
	// glass x0..x1, y0..y1 behind the wall's face, a room to each storey, thin dark bars
	const glass = (x0, x1, y0, y1, z, seed, mid = x1 - x0 > 1.6 ? Math.round((x1 - x0) / 1) : 1) => {
		const cut = [y0, ...[5.3, 8.6, 11.9, 15.2].filter(v => v > y0 + 0.8 && v < y1 - 0.8), y1]
		for (let i = 1; i < cut.length; i++) G.pane([x0, cut[i - 1], z], [x1, cut[i - 1], z], [x1, cut[i], z], [x0, cut[i], z], { size: [x1 - x0, cut[i] - cut[i - 1]], seed: chance(seed + i * 3.7), veil: 0.35 })
		if (!fine) return; G.as(METAL, FRAME); const n = Math.max(1, Math.round((y1 - y0) / 1.12))
		for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; bar(x0, y, x1, y, z, 0.05) } for (let i = 0; i <= mid; i++) { const x = x0 + (x1 - x0) * i / mid; bar(x, y0, x, y1, z, i % mid ? 0.045 : 0.07) }
	}
	const plinth = (l, holes = [], out = 0.22) => G.at(T(0, 0, out), () => { G.as(CLAD, DARK); G.wall(0, l, LOW, PLINTH - 0.16, holes, 0.3, 4); G.as(CUT, GREY); G.face([0, PLINTH, -out], [0, PLINTH - 0.16, 0.06], [l, PLINTH - 0.16, 0.06], [l, PLINTH, -out], 6); G.quad([0, PLINTH - 0.16, 0.06], [l, PLINTH - 0.16, 0.06], [l, PLINTH - 0.16, 0], [0, PLINTH - 0.16, 0], [0, -1, 0]); for (const h of holes) { G.pane([h[0], h[2], -0.25], [h[1], h[2], -0.25], [h[1], h[3], -0.25], [h[0], h[3], -0.25], { size: [h[1] - h[0], 0.8], seed: chance(h[0]), veil: 0.2, light: 0.4 }); if (fine) { G.as(METAL, IRON); for (let x = h[0] + 0.12; x < h[1]; x += 0.14) bar(x, h[2], x, h[3], -0.1, 0.025, 0.02) } } })
	// a grey corner: S: its strips from the left, ends at the building's edge where the outermost strip goes round
	const grey = (l, S, seed) => {
		const wide = [S[1][0], S[2][1]], holes = [...S.flatMap(s => [[...s, ...LOWER], [...s, ...UPPER]]), [...S[0], ...TOPS], [...wide, ...TOPS], [...S[3], ...TOPS]]
		G.as(CLAD, GREY); G.wall(0, l, PLINTH, PARAPET.wing[0], holes, 0.14, 4); holes.forEach((h, i) => glass(h[0], h[1], h[2], h[3], -0.1, seed + i * 11)); plinth(l)
		if (!fine) return; const c = (S[1][1] + S[2][0]) / 2; G.as(CLAD, GREY); for (const s of [-1, 1]) G.box(c + s * 0.5 - 0.3, c + s * 0.5 + 0.3, PLINTH, 15.75, 0, 0.14, 'kb'); G.as(CLAD, DARK); G.box(c - 0.34, c + 0.34, 15.4, 15.75, 0.02, 0.2, 'k') // two slabs with a slot between, a cap over it
		G.as(CUT, DARK); for (const s of S) for (const y of [LOWER[1], UPPER[0], UPPER[1], TOPS[0]]) bar(s[0], y, s[1], y, 0, 0.05, 0.025)
	}
	// the white wall with its square windows: C their middles, B the long windows of the storey over it
	const white = (l, C, B, seed, rows = ROWS) => {
		const holes = rows.flatMap(y => C.map(c => [c - W, c + W, y - H, y + H])); G.as(PLASTER, WHITE); G.wall(0, l, PLINTH, BAND.foot, holes, 0.2, 4)
		if (fine) { G.as(CUT, JOINT); const J = (...q) => bar(...q, 0, 0.022, 0.004); for (const y of rows) for (const d of [-1.14, 1.14]) J(0, y + d, l, y + d); for (const x of [...C.flatMap(c => [c - W - 0.32, c + W + 0.32]), ...C.slice(1).map((c, i) => (c + C[i]) / 2)]) J(x, PLINTH, x, BAND.foot) } // big slabs, joint over joint
		holes.forEach((h, i) => { const [a, b, c, d] = h; G.pane([a, c, -0.16], [b, c, -0.16], [b, d, -0.16], [a, d, -0.16], { size: [2 * W, 2 * H], seed: chance(seed + i * 5.3), veil: 0.5 })
			if (!fine) return; G.as(METAL, FRAME); G.frame(a, b, c, d, [[0.02, 0], [0.02, 0.06], [-0.07, 0.06], [-0.07, 0]], -0.16); const t = d - 0.5; bar(a, t, b, t, -0.16, 0.06, 0.06); bar((a + b) / 2, c, (a + b) / 2, t, -0.16, 0.07, 0.06)
			G.as(CUT, WHITE); G.frame(a, b, c, d, [[0.2, 0], [0.2, 0.05], [0, 0.05], [0, 0]]); G.box(a - 0.27, b + 0.27, c - 0.3, c - 0.2, 0, 0.11, 'k'); G.box(a - 0.24, b + 0.24, d + 0.2, d + 0.26, 0, 0.08, 'k') })
		G.as(CUT, GREY); G.box(0, l, BAND.foot - 0.06, BAND.foot + 0.06, 0, 0.07, 'klr'); G.as(CLAD, GREY); const Q = B.map(b => [...b, ...BAND.glass]); G.wall(0, l, BAND.foot, PARAPET.white[0] + 0.05, Q, 0.14, 4); Q.forEach((h, i) => glass(h[0], h[1], h[2], h[3], -0.1, seed + 70 + i * 9))
		plinth(l, fine ? C.map(c => [c - W, c + W, 0.55, 1.3]) : [])
	}
	const parapet = (S, [y0, y1], out) => { const h = y1 - y0; G.as(CUT, GREY); G.mould(S, y0, [[0, 0], [out, 0.03], [out + 0.02, 0.2], [0.17, 0.46], [0.14, h], [-0.4, h], [-0.4, 0.6]], { closed: false, step: 4 }) }

	// ---------- street front and sides ----------
	const fl = HALF - WING, sl = OUT - SIDE.end, bl = SIDE.far - DEEP, mid = (SIDE.end + SIDE.far) / 2, sw = SIDE.end - SIDE.far, IN = HALF - OUT
	on([-HALF, OUT], [-WING, OUT], l => grey(l, STRIPS, 3)); on([WING, OUT], [HALF, OUT], l => grey(l, flip(l, STRIPS), 57))
	for (const s of [-1, 1]) { const p = [s * BAY.half, 0], q = [s * WING, 0]; on(...(s > 0 ? [p, q] : [q, p]), l => white(l, X.map(x => s > 0 ? x - BAY.half : WING - x).sort((a, b) => a - b), s > 0 ? BAND.at.map(b => b.map(x => x - BAY.half)) : flip(l, BAND.at.map(b => b.map(x => x - BAY.half))), 200 + s * 40)) }
	const near = SSTRIPS.map(s => s.map(v => v * sl / 11.19)), far = flip(bl, SSTRIPS.map(s => s.map(v => Math.max(0.4, v * bl / 11.19))))
	on([HALF, OUT], [HALF, SIDE.end], l => grey(l, near, 121)); on([IN, SIDE.end], [IN, SIDE.far], l => white(l, SX.map(v => v + sw / 2), BAND.side.map(b => b.map(v => v + sw / 2)), 311)); on([HALF, SIDE.far], [HALF, DEEP], l => grey(l, far, 163))
	on([-HALF, DEEP], [-HALF, SIDE.far], l => grey(l, flip(l, far), 411)); on([-IN, SIDE.far], [-IN, SIDE.end], l => white(l, SX.map(v => v + sw / 2), BAND.side.map(b => b.map(v => v + sw / 2)), 367)); on([-HALF, SIDE.end], [-HALF, OUT], l => grey(l, flip(l, near), 459))
	// where the grey stands out of the white
	G.as(CLAD, GREY); for (const s of [-1, 1]) { const g = [[s * WING, LOW, 0], [s * WING, LOW, OUT], [s * WING, 20, OUT], [s * WING, 20, 0]]; G.face(...(s > 0 ? g : [g[1], g[0], g[3], g[2]]), 5)
		for (const [z, d] of [[SIDE.end, -1], [SIDE.far, 1]]) { const a = s * IN, b = s * HALF, lo = Math.min(a, b), hi = Math.max(a, b); if (d > 0) G.face([lo, LOW, z], [hi, LOW, z], [hi, 20, z], [lo, 20, z], 5); else G.face([hi, LOW, z], [lo, LOW, z], [lo, 20, z], [hi, 20, z], 5) } }
	// the glass corners' edge
	G.as(METAL, FRAME); for (const s of [-1, 1]) for (const [a, b] of [LOWER, UPPER, TOPS]) G.box(s * HALF - 0.1, s * HALF + 0.1, a, b, OUT - 0.1, OUT + 0.1, 'tb')
	// the plinth's corners
	for (const s of [-1, 1]) for (const [x, z, dx, dz] of [[HALF, OUT, 1, 1], [HALF, DEEP, 1, -1], [COURT.half, DEEP, -1, -1], [WING, OUT, 0, 1], [HALF, SIDE.end, 1, 0], [HALF, SIDE.far, 1, 0]]) { const e = 0.22, a = s * (x - (dx ? 0 : 0.01)), b = s * (x + (dx ? dx * e : 0.02)), z0 = z - (dz ? 0 : 0.01), z1 = z + (dz ? dz * e : 0.01); G.as(CLAD, DARK); G.box(Math.min(a, b), Math.max(a, b), LOW, PLINTH - 0.16, Math.min(z0, z1), Math.max(z0, z1), 'b') }

	// ---------- behind: a court open to the west ----------
	const back = (l, seed) => { const n = Math.max(2, Math.round(l / 3.4)); white(l, Array.from({ length: n }, (_, i) => l * (i + 0.5) / n), [[0.5, l / 2 - 0.3], [l / 2 + 0.3, l - 0.5]], seed) }
	const c = COURT.half, cz = COURT.z; on([HALF, DEEP], [c, DEEP], l => back(l, 501)); on([c, DEEP], [c, cz], l => back(l, 541)); on([c, cz], [-c, cz], l => back(l, 577)); on([-c, cz], [-c, DEEP], l => back(l, 613)); on([-c, DEEP], [-HALF, DEEP], l => back(l, 653))

	// ---------- roofs ----------
	const w = PARAPET.wing, p = PARAPET.white
	parapet([[WING, -0.8], [WING, OUT], [HALF, OUT], [HALF, SIDE.end], [IN - 0.8, SIDE.end]], w, 0.56); parapet([[-IN + 0.8, SIDE.end], [-HALF, SIDE.end], [-HALF, OUT], [-WING, OUT], [-WING, -0.8]], w, 0.56)
	parapet([[IN - 0.8, SIDE.far], [HALF, SIDE.far], [HALF, DEEP], [c, DEEP], [c, cz], [-c, cz], [-c, DEEP], [-HALF, DEEP], [-HALF, SIDE.far], [-IN + 0.8, SIDE.far]], [w[0] - 0.25, w[1]], 0.5)
	for (const s of [-1, 1]) { const S = [[s * (BAY.half - 0.2), 0], [s * (WING + 0.1), 0]]; parapet(s > 0 ? S : S.reverse(), p, 0.48) } parapet([[IN, SIDE.end + 0.1], [IN, SIDE.far - 0.1]], p, 0.48); parapet([[-IN, SIDE.far - 0.1], [-IN, SIDE.end + 0.1]], p, 0.48)
	{ G.as(ROOF, 0x6f757e); const e = 18.9, r = 20.9, x = HALF - 0.9, i = c + 0.5, z0 = -0.3, z1 = cz - 0.4 + 0.9, zr = (z0 + z1) / 2, rx = (x + i) / 2, n = (dx, dz) => { const v = Math.hypot(dx, 1, dz); return [dx / v, 1 / v, dz / v] }, k = 0.25
		G.quad([-x, e, z0], [x, e, z0], [rx, r, zr], [-rx, r, zr], n(0, k)); G.quad([-i, e, z1], [i, e, z1], [rx, r, zr], [-rx, r, zr], n(0, -k))
		for (const s of [-1, 1]) { const d = DEEP + 0.9, h = d + 7; G.quad([s * x, e, z0], [s * x, e, d], [s * rx, r, h], [s * rx, r, zr], n(s * k, 0)); G.quad([s * i, e, z1], [s * i, e, d], [s * rx, r, h], [s * rx, r, zr], n(-s * k, 0)); G.tri([s * x, e, d], [s * i, e, d], [s * rx, r, h], n(0, -k)); G.tri([s * i, e, d], [s * x, e, d], [s * rx, r, h], n(0, -k)) }
		G.as(CLAD, 0x8a6f62); G.box(-7.5, 7.5, 18.4, 22, -16.2, -10.4, 'b'); G.as(CUT, GREY); G.box(-7.75, 7.75, 22, 22.25, -16.45, -10.15, ''); if (fine) { G.as(METAL, 0xb9bcc0); for (const [a, b] of [[-24, -3], [-17, -4], [12, -4], [22, -3.5], [26, -20], [-26, -24]]) { G.box(a - 0.45, a + 0.45, 19, 20.9, b - 0.4, b + 0.4, 'b'); G.box(a - 0.55, a + 0.55, 20.9, 21, b - 0.5, b + 0.5, '') } } }

	// ---------- the bent middle ----------
	{ const B = BAY, P = [[-B.half, B.end], [-B.flat, B.z], [B.flat, B.z], [B.half, B.end]], [g0, g1] = B.glass, foot = CANOPY.y[1] - 0.3, n = 0.42
		for (let i = 0; i < 3; i++) on(P[i], P[i + 1], l => { const S = i === 1 ? [[l / 2 - B.mid, l / 2 + B.mid]] : i ? B.strips : flip(l, B.strips), Q = S.map(s => [...s, g0, g1]); G.as(CLAD, GREY); G.wall(0, l, foot, B.foot, Q, n, 4); Q.forEach((q, j) => glass(q[0], q[1], q[2], q[3], -n + 0.06, 700 + i * 31 + j * 13)); G.as(CUT, GREY); G.box(0, l, B.foot - 0.05, B.foot + 0.07, 0, 0.06, 'klr') })
		const top = [B.top[0], B.top[1], B.top[1], B.top[0]], t = 0; G.as(CLAD, GREY)
		for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]], ya = top[i], yb = top[i + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [-(b[1] - a[1]) / m, 0, (b[0] - a[0]) / m], f = (q, y, k) => [q[0] + N[0] * k, y, q[1] + N[2] * k]; G.face(f(a, B.foot, t), f(b, B.foot, t), f(b, yb, t), f(a, ya, t), 4); G.as(CUT, GREY); G.quad([a[0], ya, a[1] + t], [b[0], yb, b[1] + t], [b[0], yb, b[1] - 0.6], [a[0], ya, a[1] - 0.6], UP); G.as(CLAD, DARK); G.face([b[0], 18.5, b[1] - 0.6], [a[0], 18.5, a[1] - 0.6], [a[0], ya, a[1] - 0.6], [b[0], yb, b[1] - 0.6], 6); G.as(CLAD, GREY) }
		for (const s of [-1, 1]) { const x = s * B.half, q = [[x, foot, -0.1], [x, foot, B.end], [x, B.top[0], B.end], [x, B.top[0], -0.1]]; G.face(...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), 4) } }
	// the police's shield over crossed swords
	G.at(T(0, EMBLEM.y, BAY.z + 0.07), () => { const h = EMBLEM.h / 2; G.as(METAL, STEEL);
		for (const s of [-1, 1]) { G.strut([s * 0.62, -h, 0], [-s * 0.72, h, 0], 0.1, 0.06, F); G.strut([-s * 0.86, h * 0.72, 0], [-s * 0.5, h * 0.94, 0], 0.09, 0.09, F); G.strut([-s * 0.7, h * 0.94, 0], [-s * 0.8, h * 1.12, 0], 0.15, 0.1, F) }
		const edge = k => [[0, 0.74], [0.24, 0.66], [0.48, 0.72], [0.62, 0.6], [0.66, 0.1], [0.5, -0.38], [0.24, -0.72], [0, -0.92]].map(([x, y]) => [x * k, y * k]), ring = k => { const R = edge(k); return [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])] }
		const A = ring(1), B = ring(0.97), C = ring(0.8), D = ring(0.76); for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, q = (P, Q, z0, z1, nz) => { const m = [(P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2], L = Math.hypot(...m) || 1; G.quad([...P[i], z0], [...P[j], z0], [...Q[j], z1], [...Q[i], z1], nz === 1 ? F : [m[0] / L * nz, m[1] / L * nz, 0.3]) }; G.as(METAL, STEEL); q(A, B, 0, 0.16, 1.01); q(B, C, 0.16, 0.16, 1); q(C, D, 0.16, 0.11, -1.01); G.as(PLASTER, 0x3a4a6b); G.tri([0, 0, 0.11], [...D[i], 0.11], [...D[j], 0.11], F); G.tri([0, 0, 0.11], [...D[j], 0.11], [...D[i], 0.11], F) }
		G.as(METAL, STEEL); G.geo(new THREE.TorusGeometry(0.3, 0.045, 6, 24).translate(0, 0.08, 0.13)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; G.strut([0, 0.08, 0.11], [Math.cos(a) * 0.21, 0.08 + Math.sin(a) * 0.21, 0.11], 0.07, 0.05, F) } })

	// ---------- the entrance ----------
	{ const C = CANOPY, [y0, y1] = C.y, h = C.half, z = 0.75, door = [[-1.35, 1.35], [-4.4, -2.6], [2.6, 4.4]], win = [[-6.75, -5.55], [5.55, 6.75]], Q = [...door.map(d => [...d, FLOOR, 4.25]), ...win.map(d => [...d, 2.5, 4.15])]
		G.at(T(0, 0, z), () => { G.as(CLAD, GREY); G.wall(-BAY.half, BAY.half, FLOOR - 0.3, y0 + 0.1, Q, 0.25, 3); Q.forEach((q, i) => { G.pane([q[0], q[2], -0.2], [q[1], q[2], -0.2], [q[1], q[3], -0.2], [q[0], q[3], -0.2], { size: [q[1] - q[0], q[3] - q[2]], seed: 0.31 + i * 0.13, veil: -1 }); if (!fine) return; G.as(METAL, FRAME); G.frame(q[0], q[1], q[2], q[3], [[0, 0], [0, 0.08], [-0.09, 0.08], [-0.09, 0]], -0.2); const m = (q[0] + q[1]) / 2; bar(m, q[2], m, q[3], -0.2, 0.12, 0.08); if (i < 3) { bar(q[0], 3.75, q[1], 3.75, -0.2, 0.1, 0.08); for (const s of [-1, 1]) { bar(m + s * 0.35, FLOOR, m + s * 0.35, FLOOR + 0.01, -0.2, 0.5, 0.06); G.as(METAL, STEEL); G.box(m + s * 0.13 - 0.02, m + s * 0.13 + 0.02, 2.5, 3.3, -0.1, -0.05); G.as(METAL, FRAME) } } })
			if (fine) for (const s of [-1, 1]) { G.as(CUT, 0xdedbd0); G.box(s * 2 - 0.32, s * 2 + 0.32, 2.75, 3.75, 0, 0.05, 'k'); G.as(METAL, GOLD); G.frame(s * 2 - 0.32, s * 2 + 0.32, 2.75, 3.75, [[0.04, 0], [0.04, 0.07], [0, 0.07], [0, 0]]) } })
		G.as(CLAD, GREY); G.box(-h, h, y0, y1, 0, C.out, 'kt'); G.as(CUT, GREY); G.mould([[-h, 0], [-h, C.out], [h, C.out], [h, 0]], y1, [[0, 0], [0.08, 0.02], [0.08, 0.14], [-0.35, 0.16]], { closed: false }); G.as(ROOF, 0x77797c); G.face([-h, y1 + 0.02, C.out], [h, y1 + 0.02, C.out], [h, y1 + 0.02, 0], [-h, y1 + 0.02, 0], 8)
		for (const s of [-1, 1]) for (const x of C.cols) { const u = s * x, v = C.out - 0.6; G.as(CLAD, GREY); G.box(u - 0.42, u + 0.42, FLOOR, y0, v - 0.42, v + 0.42, 'tb'); G.as(CUT, DARK); G.box(u - 0.47, u + 0.47, FLOOR, FLOOR + 0.16, v - 0.47, v + 0.47, 'b') }
		if (fine) { G.lit(() => [1.4, 1.25, 0.95]); G.as(PLASTER, 0xf4efe2); for (let i = 0; i < 7; i++) for (const v of [1.7, 3.1]) G.face([-6 + i * 2 - 0.12, y0 - 0.01, v - 0.12], [-6 + i * 2 + 0.12, y0 - 0.01, v - 0.12], [-6 + i * 2 + 0.12, y0 - 0.01, v + 0.12], [-6 + i * 2 - 0.12, y0 - 0.01, v + 0.12]); G.lit(flood); G.as(METAL, IRON); for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; G.box(x - 0.16, x + 0.16, y1 + 0.3, y1 + 0.5, C.out - 0.5, C.out - 0.25); G.box(x - 0.03, x + 0.03, y1 + 0.1, y1 + 0.3, C.out - 0.4, C.out - 0.34, 'b') } }
		// the name in raised brass; its Ş is an S with a tail
		const A = NAME.split('Ş'), base = NAME.replaceAll('Ş', 'S'), { strokes, w: wide } = line(base), q = 11 / wide, yy = 5, x0 = -wide / 2, b = (a, c, d, e) => G.strut([(x0 + a) * q, yy + c * q, C.out], [(x0 + d) * q, yy + e * q, C.out], 0.075, 0.08, F); G.as(METAL, GOLD, 1.1); for (const s of strokes) b(...s)
		let pre = ''; for (const a of A.slice(0, -1)) { pre += a; const u = line(pre.replaceAll('Ş', 'S') + 'S').w - 0.6 + 0.3; b(u, 0, u, -0.13); b(u, -0.13, u - 0.13, -0.19); pre += 'S' } }
	{ const S = STEPS, h = S.half, r = FLOOR / S.n, e = h + S.cheek; G.as(PAVED, 0x8f8c88); G.face([-e, FLOOR, S.z], [e, FLOOR, S.z], [e, FLOOR, 0], [-e, FLOOR, 0], 3); G.as(CUT, 0x96938f); for (let i = 1; i <= S.n; i++) { const y = FLOOR - r * i, z = S.z + S.tread * (i - 1); G.face([-h, y, z], [h, y, z], [h, y + r, z], [-h, y + r, z], 5); if (i < S.n) G.face([-h, y, z + S.tread], [h, y, z + S.tread], [h, y, z], [-h, y, z], 5) }
		for (const s of [-1, 1]) { const a = s > 0 ? [h, e] : [-e, -h], z1 = S.z + 1.3, z2 = S.z + 3.4, t = 0.95; G.as(CLAD, DARK); G.box(...a, LOW, FLOOR - 0.08, 0, z1, 'btk'); G.box(...a, LOW, t - 0.08, z1, z2, 'btk'); G.as(CUT, GREY); G.box(a[0] - 0.05, a[1] + 0.05, FLOOR - 0.08, FLOOR + 0.04, S.z - 0.1, z1 + 0.06, 'b'); G.box(a[0] - 0.05, a[1] + 0.05, t - 0.08, t + 0.04, z1, z2 + 0.06, 'bk')
			for (const [x, y, z] of [[s * (h + 0.7), FLOOR + 0.04, S.z + 0.6], [s * (h + 0.7), t + 0.04, S.z + 2.6], [s * (h + 0.7), FLOOR, 2.4]]) { G.as(PLASTER, CLAY); G.turn(x, z, [[0.36, 0], [0.5, 0.1], [0.55, 0.26], [0.52, 0.32], [0.56, 0.42], [0.53, 0.56], [0.57, 0.62], [0.47, 0.66], [0.42, 0.58], [0, 0.58]], 18, y); foliage(G, x, y + 0.86, z, 0.38, 0.38, x * 3 + z, fine ? 220 : 0, 0.09, [0x4f6a38, 0x5d7942, 0x48632f, 0x6b8249]) } } }

	// ---------- the yard: one level, with a wall, an iron fence and a row of firs to the street ----------
	{ const [x0, x1] = YARD.x, zf = x => YARD.z[0] + (YARD.z[1] - YARD.z[0]) * (x - x0) / (x1 - x0), b = YARD.back, yy = x => x < -HALF - 0.5 ? (x + HALF + 0.5) * 0.06 : 0
		G.as(PAVED, 0xcdc4b6); const Xs = [x0, -HALF - 0.5, -15, 0, 15, HALF, x1]; for (let i = 1; i < Xs.length; i++) { const [a, e] = [Xs[i - 1], Xs[i]], k = Math.ceil((e - a) / 5); for (let j = 0; j < k; j++) { const u = a + (e - a) * j / k, v = a + (e - a) * (j + 1) / k, out = Math.abs(u + v) / 2 > HALF, z = out ? b : 0; G.quad([u, yy(u), zf(u)], [v, yy(v), zf(v)], [v, yy(v), z], [u, yy(u), z], UP) } }
		G.as(CUT, 0xb9a98e); for (const [u, v] of [[x0, -HALF - 0.1], [HALF + 0.1, x1]]) G.quad([v, LOW, b], [u, LOW, b], [u, yy(u), b], [v, yy(v), b], [0, 0, -1]); G.face([x0, LOW, b], [x0, LOW, zf(x0)], [x0, yy(x0), zf(x0)], [x0, yy(x0), b], 6); G.face([x1, LOW, zf(x1)], [x1, LOW, b], [x1, 0, b], [x1, 0, zf(x1)], 6)
		// the fence p..q on its wall
		const fence = (p, q, yw, wall = true) => on(p, q, l => { if (wall) { G.as(CUT, 0xc0ad8d); G.box(0, l, LOW - 0.5, yw, -0.18, 0.18, 'b'); G.as(CUT, 0xcdbb9c); G.box(0, l, yw, yw + 0.1, -0.24, 0.24, 'b') } const n = Math.round(l / 3.6), s = l / n, y = yw + 0.1; for (let i = 0; i <= n; i++) { G.as(METAL, IRON); for (const d of i === 0 ? [0.1] : i === n ? [-0.1] : [-0.24, 0.24]) { const x = i * s + d; G.box(x - 0.05, x + 0.05, y, y + 1.95, -0.05, 0.05, 'b'); if (fine) G.turn(x, 0, [[0.05, 1.95], [0.09, 2.02], [0.05, 2.1], [0, 2.22]], 6, y) } if (i === n) break
				const a = i * s + 0.42, e = (i + 1) * s - 0.42; G.as(METAL, 0x3d3632); G.box(a, e, y + 0.35, y + 1.55, -0.025, 0.025); G.as(METAL, 0x8d8b88); for (const z of [0.026, -0.026]) { const g = (...q) => G.strut([q[0], q[1], z], [q[2], q[3], z], 0.045, 0.015, [0, 0, Math.sign(z)]); g(a, y + 0.37, e, y + 0.37); g(a, y + 1.53, e, y + 1.53); g(a + 0.02, y + 0.35, a + 0.02, y + 1.55); g(e - 0.02, y + 0.35, e - 0.02, y + 1.55) }
				if (!fine) continue; G.as(METAL, IRON); for (const h of [0.14, 1.72]) bar(i * s, y + h, (i + 1) * s, y + h, -0.02, 0.045, 0.04); for (let x = a; x <= e + 0.01; x += (e - a) / 16) { bar(x, y + 1.55, x, y + 1.88, -0.01, 0.022, 0.02); bar(x, y + 0.14, x + (e - a) / 32, y + 0.35, -0.01, 0.022, 0.02); bar(x, y + 0.35, x + (e - a) / 32, y + 0.14, -0.01, 0.022, 0.02) } G.as(METAL, 0x77736d); G.at(T((a + e) / 2, y + 0.95, 0.03), () => G.geo(new THREE.TorusGeometry(0.13, 0.02, 4, 14))) } })
		const gate = HALF + 0.8; fence([x0, zf(x0)], [gate, zf(gate)], 0.15); fence([gate + 0.1, zf(gate)], [x1, zf(x1)], -0.05, false); fence([x0, b], [x0, zf(x0)], 0.15)
		// beds: a strip of grass under the walls, a hedge out in the yard, firs along the fence
		const bed = (a, e, z0, z1) => { G.as(CUT, 0xb7ab98); G.mould([[a, z1], [e, z1], [e, z0], [a, z0]], 0, [[0, 0], [0, 0.14], [-0.12, 0.14]], {}); G.as(TURF, 0x55703a); G.face([a, 0.1, z1], [e, 0.1, z1], [e, 0.1, z0], [a, 0.1, z0], 4) }
		for (const s of [-1, 1]) { const q = (a, e) => s > 0 ? [a, e] : [-e, -a]; bed(...q(9.4, HALF - 0.6), 1.4, 2.7); bed(...q(11.5, 26.5), 6.8, 8.2); for (let i = 0; i < 9; i++) foliage(G, s * (12.3 + i * 1.68), 0.42, 7.5, 0.72, 0.42, i + s * 50, fine ? 130 : 0, 0.13); if (fine) for (let i = 0; i < 6; i++) foliage(G, s * (11 + i * 3.3), 0.32, 2.05, 0.3, 0.28, i + s * 90, 60, 0.1) }
		bed(x0 + 4, HALF - 1, 11.4, 13.4)
		// a fir: ragged skirts of boughs one over the other, sprays hanging out of them
		const fir = (x, z, h, seed) => { const R = i => chance(seed + i * 1.37), n = fine ? 11 : 4, k = fine ? 11 : 6; G.as(WOOD, 0x5b4a3b); G.turn(x, z, [[0.11, 0], [0.06, h * 0.8]], 6, 0.05)
			for (let i = 0; i < n; i++) { const t = i / n, y = 0.45 + h * (0.02 + 0.9 * t), r = h * 0.27 * (1 - t) ** 0.85 + 0.06, up = h * (fine ? 0.2 : 0.36) * (1 - 0.35 * t), P = []; for (let j = 0; j < k * 2; j++) { const a = (j + i * 0.7) / k * Math.PI, q = r * (j % 2 ? 0.6 : 0.88 + 0.3 * R(i * 31 + j)); P.push([x + Math.cos(a) * q, y - (j % 2 ? 0 : 0.14 * q), z + Math.sin(a) * q, a]) }
				for (let j = 0; j < P.length; j++) { const p = P[j], q = P[(j + 1) % P.length], m = (p[3] + Math.PI / 2 / k), N = [Math.cos(m) * 0.8, 0.6, Math.sin(m) * 0.8]; G.as(LEAF, [0x3a5236, 0x324a30, 0x435c3b][(i + j) % 3], 0.8 + 0.4 * R(i + j * 3)); G.tri(p.slice(0, 3), [x, y + up, z], q.slice(0, 3), N); G.tri(p.slice(0, 3), q.slice(0, 3), [x, y + 0.08, z], [0, -1, 0])
					if (fine && j % 2 === 0) for (let e = 0; e < 3; e++) { const b = p[3] + (e - 1) * 0.2 + 0.1 * (R(e + j + i) - 0.5), l = r * (0.5 + 0.3 * e % 0.5), c = [x + Math.cos(b) * (r * 0.95 + 0.16), y - 0.16 * r + 0.05, z + Math.sin(b) * (r * 0.95 + 0.16)], g = [x + Math.cos(b) * l, y + up * 0.35, z + Math.sin(b) * l], w = 0.1; G.quad([g[0] - Math.sin(b) * w, g[1], g[2] + Math.cos(b) * w], [g[0] + Math.sin(b) * w, g[1], g[2] - Math.cos(b) * w], [c[0] + Math.sin(b) * 0.03, c[1], c[2] - Math.cos(b) * 0.03], [c[0] - Math.sin(b) * 0.03, c[1], c[2] + Math.cos(b) * 0.03], [Math.cos(b) * 0.5, 0.85, Math.sin(b) * 0.5]) } } } }
		for (let i = 0; i < 21; i++) { const x = -34.4 + i * 3.15; fir(x + (chance(i) - 0.5), 12.4 + 0.5 * (chance(i + 30) - 0.5), (Math.abs(x) < 8 ? 2.8 : 3.9) + 1.5 * chance(i + 60), i * 41) }
		// the flag, south of the steps
		{ const x = -11.2, z = 5, y = 11; G.as(METAL, 0xd8dadb); G.turn(x, z, [[0.16, 0], [0.16, 0.5], [0.07, 0.55], [0.045, y], [0.09, y + 0.05], [0.02, y + 0.18]], 10); const w = 2.4, h = 1.2, n = fine ? 12 : 3, wave = u => [x + 0.06 + u * w, z + 0.13 * Math.sin(u * 7) * u]; for (const [k, hex] of [[0, 0x3aa048], [1, 0xc93036], [2, 0x2f9ac0]]) { G.as(PLASTER, hex); for (let i = 0; i < n; i++) { const [a, d] = wave(i / n), [e, f] = wave((i + 1) / n), y0 = y - 0.2 - h + k * h / 3, y1 = y0 + h / 3; for (const q of [1, -1]) G.quad([a, y0, d + q * 0.005], [e, y0, f + q * 0.005], [e, y1, f + q * 0.005], [a, y1, d + q * 0.005], [0, 0, q]) } } } }
}

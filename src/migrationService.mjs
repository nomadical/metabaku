// Draws the State Migration Service (measures and sources: migrationServiceCore.mjs) with buildKit.mjs.
// Guesses: the north end (drawn like the south one), the outer halves of the back, the rooms.
import * as THREE from 'three'
import { raise, T, facing, cypress, foliage, ASHLAR, CUT, LEAF, METAL, PLASTER, ROOF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=4'
import { line } from './letters.mjs?v=5'
import * as K from './migrationServiceCore.mjs?v=1'

const { HALF, DEEP, SET, PITCH, ARCHES, ARCH, BAND, CORNICE, RAIL, SILLS, WIN, PAIRS, TALL, PORTAL, ARC, LAWN } = K
const STONE = 0xe6cbb0, TRIM = 0xecd5bc, FOOT = 0xd0b69a, BRONZE = 0x54433a, DOOR = 0x3a2a22, SHEET = 0xc9c6bf, LOW = -2.6
const OUT = [0, 0, 1], UP = [0, 1, 0], PI = Math.PI, chance = i => { const v = Math.sin(i * 12.9898 + 2.7) * 43758.5453; return v - Math.floor(v) }

export function migrationService(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 180, name: 'migration-service', glass: { tint: 0x5a4a40, warm: 0.3 }, px: 4096 })
}

// in the evening each window's hood and the parapet glow amber, the ground floor is lit from its sills, the lawn is green
function flood(x, y, z, n) {
	if (z > LAWN.near - 1.2) return n.y > 0.3 ? [0.05, 0.42, 0.09] : [0.03, 0.2, 0.05]
	if (n.y > 0.8 && y > CORNICE[1]) return null
	if (y > CORNICE[1] - 0.05 && y < RAIL + 0.1) return [0.7, 0.38, 0.06]
	if (Math.abs(x) < PORTAL.half + 0.2 && z > 0.2) { const k = y > 25 && y < 27.6 && Math.abs(x) < 1 && z > PORTAL.out + 0.02 ? 0.4 : 0.05; return [k, 0.62 * k, 0.2 * k] }
	for (const s of SILLS) { const t = y - s - WIN.h; if (t > -0.1 && t < 0.95 && Math.abs(x) < 23.2) { const proud = z > -SET + 0.015 || z < -DEEP + SET - 0.015, k = (proud ? 0.8 : 0.2) * (1 - 0.5 * Math.max(0, t)); return [k, 0.55 * k, 0.1 * k] } }
	if (y < BAND[0]) { const k = 0.06 + 0.32 * Math.max(0, 1 - Math.abs(y - 1.1) / 1.6) ** 2; return [k, 0.72 * k + 0.02, 0.2 * k] }
	return [0.075, 0.062, 0.03]
}

function draw(G) {
	G.lit(flood); const fine = G.fine, N = fine ? 14 : 6
	const rod = (a, b, r, n = 8) => G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, fine ? n : 4))
	const ball = (x, y, z, a, b, c, r = 0) => G.geo(new THREE.SphereGeometry(1, 6, 4).scale(a, b, c).rotateZ(r).translate(x, y, z))
	const arcAt = (c, h, s, i, n = N) => { const a = PI - PI * i / n; return [c + Math.cos(a) * h, s + Math.sin(a) * h, Math.cos(a), Math.sin(a)] }
	// a wall in the plane z = 0 of the present place with one round-headed opening, its sides going back to -deep
	const arched = (x0, x1, y0, y1, c, h, foot, s, deep) => {
		G.wall(x0, x1, y0, s, [[c - h, c + h, foot, s + 1]], 0.001, 3); G.face([x0, s, 0], [c - h, s, 0], [c - h, y1, 0], [x0, y1, 0]); G.face([c + h, s, 0], [x1, s, 0], [x1, y1, 0], [c + h, y1, 0])
		for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1); G.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], y1, 0], [a[0], y1, 0], OUT); G.quad([a[0], a[1], -deep], [b[0], b[1], -deep], [b[0], b[1], 0], [a[0], a[1], 0], [-a[2], -a[3], 0], [-b[2], -b[3], 0], [-b[2], -b[3], 0], [-a[2], -a[3], 0]) }
		G.quad([c - h, foot, -deep], [c - h, foot, 0], [c - h, s, 0], [c - h, s, -deep], [1, 0, 0]); G.quad([c + h, foot, 0], [c + h, foot, -deep], [c + h, s, -deep], [c + h, s, 0], [-1, 0, 0]); G.quad([c - h, foot, 0], [c + h, foot, 0], [c + h, foot, -deep], [c - h, foot, -deep], UP)
	}
	// the bronze window in it: cols columns, rows rows, over them a fan
	const lattice = (c, h, foot, s, z, cols, rows, seed, o = {}) => {
		const size = [2 * h, 3.3], put = (a, b, d, e, at) => G.pane(a, b, d, e, { size, at, seed, veil: 0.35, light: 0.8, ...o })
		for (let j = 0; j < rows; j++) { const y = foot + (s - foot) * j / rows, t = foot + (s - foot) * (j + 1) / rows; put([c - h, y, z], [c + h, y, z], [c + h, t, z], [c - h, t, z], [0, (y - foot) % 3.3]) }
		for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1), f = 1e-3; put([a[0], s, z], [b[0], s, z], [b[0], b[1] + f, z], [a[0], a[1] + f, z], [a[0] - c + h, 1.6]) }
		if (!fine) return; G.as(METAL, BRONZE); const bar = (p, q, w = 0.07) => G.strut([p[0], p[1], z], [q[0], q[1], z], w, 0.07, OUT)
		for (let i = 0; i <= cols; i++) { const x = c - h + (i ? i === cols ? 2 * h : 2 * h * (0.2 + 0.6 * (i - 1) / Math.max(1, cols - 2)) : 0); bar([x, foot], [x, s], i % cols ? 0.06 : 0.1) }
		for (let j = 0; j <= rows; j++) { const y = foot + (s - foot) * j / rows; bar([c - h, y], [c + h, y]) } const r = h * 0.58
		for (let i = 0; i < N; i++) { bar(arcAt(c, h - 0.03, s, i), arcAt(c, h - 0.03, s, i + 1), 0.08); bar(arcAt(c, r, s, i), arcAt(c, r, s, i + 1), 0.06) } for (let i = 1; i < 5; i++) bar(arcAt(c, r, s, i, 5), arcAt(c, h, s, i, 5), 0.06)
	}
	const archivolt = (c, h, s, w = 0.2, d = 0.1, key = true) => { G.as(CUT, TRIM); for (let i = 0; i < N; i++) { const a = arcAt(c, h + w / 2, s, i), b = arcAt(c, h + w / 2, s, i + 1); G.strut([a[0], a[1], 0], [b[0], b[1], 0], w, d, OUT) } if (key && fine) G.box(c - 0.13, c + 0.13, s + h - 0.04, s + h + 0.42, 0, d + 0.1, 'k') }
	// an engaged column with its foot and capital
	const column = (x, z, y0, y1, r = 0.27) => {
		G.as(CUT, FOOT); G.box(x - r * 1.45, x + r * 1.45, y0, y0 + 0.3, z - r * 1.45, z + r * 1.45, 'b'); G.as(CUT, TRIM); const t = y1 - 0.75
		G.turn(x, z, fine ? [[r * 1.4, y0 + 0.3], [r * 1.42, y0 + 0.4], [r * 1.12, y0 + 0.47], [r * 1.2, y0 + 0.56], [r, y0 + 0.66], [r * 1.01, y0 + (t - y0) * 0.4], [r * 0.88, t], [r * 1.05, t + 0.04], [r * 1.05, t + 0.1], [r * 0.9, t + 0.14], [r * 1.05, t + 0.38], [r * 1.4, t + 0.56]] : [[r, y0 + 0.3], [r * 0.9, t], [r * 1.35, y1 - 0.2]], 16)
		G.box(x - r * 1.45, x + r * 1.45, y1 - 0.19, y1, z - r * 1.45, z + r * 1.45, 't'); if (fine) for (const s of [-1, 1]) ball(x + s * r * 1.12, t + 0.46, z + r * 0.95, 0.1, 0.1, 0.07)
	}

	// ---------- one twin window's half: frame, sill, a hood on brackets with carving under it ----------
	const window_ = (c, sill, row, z = -0.24) => {
		const a = c - WIN.w / 2, b = c + WIN.w / 2, t = sill + WIN.h; G.pane([a, sill, z], [b, sill, z], [b, t, z], [a, t, z], { seed: chance(c * 3 + row * 17), veil: 0.55 }); if (!fine) return
		G.as(METAL, BRONZE); for (const x of [a + 0.03, c, b - 0.03]) G.strut([x, sill, z], [x, x === c ? sill + 1.15 : t, z], 0.07, 0.06, OUT); for (const y of [sill + 0.03, sill + 1.15, t - 0.03]) G.strut([a, y, z], [b, y, z], 0.07, 0.06, OUT)
		G.as(CUT, TRIM); G.frame(a, b, sill, t, [[0.02, 0], [0.02, 0.07], [0.12, 0.1], [0.17, 0.04], [0.2, 0]]); G.box(a - 0.28, b + 0.28, sill - 0.27, sill - 0.14, 0, 0.2, 'k'); G.box(a - 0.18, b + 0.18, sill - 0.36, sill - 0.27, 0, 0.1, 'kt')
		const h = t + 0.62; for (const s of [-1, 1]) { G.box(c + s * 0.62 - 0.08, c + s * 0.62 + 0.08, t + 0.05, h, 0, 0.16, 'kt'); ball(c + s * 0.62, t + 0.12, 0.15, 0.09, 0.12, 0.07) }
		if (row) { // the hood swings up in the middle; a shell between two scrolls under it
			const P = [[-0.8, 0], [-0.46, 0], [-0.38, 0.12], [-0.2, 0.22], [0, 0.26], [0.2, 0.22], [0.38, 0.12], [0.46, 0], [0.8, 0]]; for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]]; G.strut([c + p[0], h + p[1] + 0.05, 0], [c + q[0], h + q[1] + 0.05, 0], 0.13, 0.26, OUT); G.strut([c + p[0], h + p[1] - 0.05, 0], [c + q[0], h + q[1] - 0.05, 0], 0.08, 0.17, OUT) }
			ball(c, h - 0.12, 0.03, 0.16, 0.2, 0.09); for (const s of [-1, 1]) { ball(c + s * 0.27, h - 0.22, 0.02, 0.17, 0.07, 0.07, s * 0.5); ball(c + s * 0.42, h - 0.32, 0.02, 0.07, 0.07, 0.07) }
		} else { G.box(c - 0.82, c + 0.82, h, h + 0.12, 0, 0.26, 'k'); G.box(c - 0.72, c + 0.72, h - 0.08, h, 0, 0.16, 'kt'); G.box(c - 0.5, c + 0.5, t + 0.22, h - 0.1, 0, 0.05, 'k'); for (const s of [-1, 0, 1]) ball(c + s * 0.25, t + 0.37, 0.05, s ? 0.13 : 0.1, 0.07, 0.05, s * 0.4) }
	}
	// a stretch of the ground floor: arched windows at C between columns set in twos
	const lower = (x0, x1, C) => {
		const B = [x0, ...C.slice(1).map((c, i) => (c + C[i]) / 2), x1]; G.as(ASHLAR, STONE)
		C.forEach((c, i) => { G.as(ASHLAR, STONE); arched(B[i], B[i + 1], LOW, BAND[0], c, ARCH.half, ARCH.foot, ARCH.spring, 0.4); lattice(c, ARCH.half, ARCH.foot, ARCH.spring, -0.36, 4, 5, chance(c * 5 + x0)); archivolt(c, ARCH.half, ARCH.spring, 0.2, 0.08, false); G.as(CUT, FOOT); G.box(c - ARCH.half - 0.3, c + ARCH.half + 0.3, ARCH.foot - 0.2, ARCH.foot, 0, 0.14, 'k'); if (fine) { G.as(CUT, TRIM); for (const s of [-1, 1]) G.strut([c + s * (ARCH.half + 0.1), ARCH.foot, 0], [c + s * (ARCH.half + 0.1), ARCH.spring, 0], 0.2, 0.08, OUT); for (let k = -2; k < 3; k++) ball(c + k * 0.42, 0.42, 0.02, 0.17, 0.12, 0.05, k % 2 ? 0.5 : -0.5) } })
	}
	const twoColumns = c => { G.as(CUT, FOOT); G.box(c - 0.85, c + 0.85, LOW, 0.55, 0, 0.72, 'kb'); for (const s of [-1, 1]) column(c + s * 0.4, 0.3, 0.55, BAND[0]) }
	// the narrow bay at a corner, over the band
	const tallBay = (x0, x1, c) => {
		const t = TALL, u = t.up; G.as(ASHLAR, STONE); arched(x0, x1, BAND[1] - 0.1, t.sill, c, t.half, t.foot, t.spring, 0.35); G.as(ASHLAR, STONE); arched(x0, x1, t.sill, CORNICE[0] + 0.1, c, u.half, u.foot, u.spring, 0.35)
		lattice(c, t.half, t.foot, t.spring, -0.3, 3, 9, chance(c * 7 + x1)); lattice(c, u.half, u.foot, u.spring, -0.3, 2, 2, chance(c + x1)); archivolt(c, t.half, t.spring, 0.24, 0.14); archivolt(c, u.half, u.spring, 0.14, 0.08, false)
		G.as(CUT, TRIM); G.box(x0 + 0.2, x1 - 0.2, t.sill - 0.1, t.sill + 0.1, 0, 0.2, 'k'); G.box(x0 + 0.3, x1 - 0.3, t.sill - 0.22, t.sill - 0.1, 0, 0.1, 'kt')
		for (const s of [-1, 1]) { const x = c + s * (t.half + 0.3); G.box(x - 0.24, x + 0.24, BAND[1], t.spring, 0, 0.16, 'k'); G.box(x - 0.32, x + 0.32, t.spring - 0.14, t.spring + 0.12, 0, 0.26, 'k'); G.box(x - 0.34, x + 0.34, BAND[1], 11.1, 0, 0.3, 'kt'); G.box(x - 0.4, x + 0.4, 11.1, 11.32, 0, 0.38, 'k') }
	}
	const strip = (x, w, y0, y1, d = 0.16) => { G.as(CUT, TRIM); G.box(x - w / 2, x + w / 2, y0, y1, 0, d, 'kt') }
	// half a long side: from the portal to the corner, s: which half
	const long = s => {
		const X = s > 0 ? [PORTAL.half - 0.2, HALF] : [-HALF, -PORTAL.half + 0.2], C = ARCHES.map(c => s * c).sort((a, b) => a - b); lower(...X, C); for (let i = 0; i < 4; i++) twoColumns(s * (K.FIRST + (i + 0.5) * PITCH)); twoColumns(s * (K.FIRST - 1.95)); twoColumns(s * (HALF - 0.55))
		const e = ARCHES[4] - PITCH / 2 + 0.05
		G.at(T(0, 0, -SET), () => {
			const holes = PAIRS.flatMap(c => [-1, 1].flatMap(k => SILLS.map(y => [s * c + k * WIN.off - WIN.w / 2, s * c + k * WIN.off + WIN.w / 2, y, y + WIN.h]))), a = s > 0 ? PORTAL.half - 0.2 : -e, b = s > 0 ? e : -PORTAL.half + 0.2
			G.as(ASHLAR, STONE); G.wall(a, b, BAND[1] - 0.1, CORNICE[0] + 0.1, holes, 0.26, 3); PAIRS.forEach(c => SILLS.forEach((y, r) => { for (const k of [-1, 1]) window_(s * c + k * WIN.off, y, r) })); tallBay(...(s > 0 ? [e, HALF - SET] : [-HALF + SET, -e]), s * TALL.x)
			strip(s * e, 0.5, BAND[1], CORNICE[0]); strip(s * (HALF - SET - 0.3), 0.6, BAND[1], CORNICE[0], 0.12); strip(s * (PAIRS[0] - 2.05), 0.45, BAND[1], CORNICE[0], 0.12)
		})
	}
	long(1); long(-1); G.at(facing(0, 0, -DEEP, PI), () => { long(1); long(-1) })

	// ---------- the ends: the corner's narrow bay again, a column of plain windows, a door under a gable ----------
	for (const s of [1, -1]) G.at(facing(s * HALF, 0, s > 0 ? 0 : -DEEP, s * PI / 2), () => { // x here: from the front backwards at the south end, from the back forwards at the north one
		const at = v => s > 0 ? v : DEEP - v, seg = (a, b) => s > 0 ? [a, b] : [DEEP - b, DEEP - a], bay = 2.35, col = 6.7, e = 4.55
		lower(...seg(0, e), [at(bay)]); twoColumns(at(e)); twoColumns(at(0.55)); twoColumns(at(DEEP - 0.55)); const d = seg(col - 0.6, col + 0.6), w = seg(col - 0.5, col + 0.5)
		G.as(ASHLAR, STONE); G.wall(...seg(e, DEEP), LOW, BAND[0], [[...d, 0.3, 2.9], [...w, 5, 6.3]], 0.35, 3); G.as(WOOD, DOOR); G.box(...d, 0.3, 2.9, -0.34, -0.26, 'kb'); G.pane([w[0], 5, -0.3], [w[1], 5, -0.3], [w[1], 6.3, -0.3], [w[0], 6.3, -0.3], { seed: 0.3 })
		G.as(CUT, TRIM); G.frame(...d, 0.3, 2.9, [[0, 0], [0.03, 0.1], [0.25, 0.1], [0.28, 0]]); G.frame(...w, 5, 6.3, [[0.02, 0], [0.02, 0.07], [0.18, 0.07], [0.2, 0]]); G.box(d[0] - 0.5, d[1] + 0.5, 3.35, 3.52, 0, 0.5, 'k'); const m = at(col); for (const k of [-1, 1]) { G.strut([m + k * 1.1, 3.58, 0], [m, 4.1, 0], 0.16, 0.5, OUT); G.box(m + k * 0.85 - 0.1, m + k * 0.85 + 0.1, 2.85, 3.35, 0, 0.35, 'k') }
		G.as(CUT, FOOT); for (let i = 0; i < 3; i++) G.box(d[0] - 0.3 - i * 0.25, d[1] + 0.3 + i * 0.25, LOW, 0.3 - i * 0.16, 0, 0.8 + i * 0.3, 'kb')
		G.at(T(0, 0, -SET), () => {
			tallBay(...seg(SET, e), at(bay)); G.as(ASHLAR, STONE); G.wall(...seg(e, DEEP - SET), BAND[1] - 0.1, CORNICE[0] + 0.1, SILLS.map(y => [...w, y, y + WIN.h]), 0.26, 3)
			SILLS.forEach((y, r) => { G.pane([w[0], y, -0.24], [w[1], y, -0.24], [w[1], y + WIN.h, -0.24], [w[0], y + WIN.h, -0.24], { seed: chance(r + s * 5), veil: 0.5 }); if (fine) { G.as(CUT, TRIM); G.frame(...w, y, y + WIN.h, [[0.02, 0], [0.02, 0.06], [0.16, 0.06], [0.18, 0]]); G.as(METAL, BRONZE); G.strut([at(col), y, -0.24], [at(col), y + WIN.h, -0.24], 0.07, 0.06, OUT) } })
			strip(at(e), 0.5, BAND[1], CORNICE[0]); strip(at(SET + 0.3), 0.6, BAND[1], CORNICE[0], 0.12); strip(at(DEEP - SET - 0.3), 0.6, BAND[1], CORNICE[0], 0.12); strip(at(DEEP - 3.6), 0.6, BAND[1], CORNICE[0])
		})
	})

	// ---------- carried round it: the foot, the band, the cornice, the parapet of short posts ----------
	const ring = d => [[-HALF - d, d], [HALF + d, d], [HALF + d, -DEEP - d], [-HALF - d, -DEEP - d]]; G.as(CUT, FOOT); G.mould(ring(0), LOW, [[0.16, 0], [0.16, -LOW + 0.1], [0.08, -LOW + 0.18], [0, -LOW + 0.2]])
	G.as(CUT, TRIM); G.mould(ring(0), BAND[0], [[0, 0], [0.62, 0], [0.62, 0.34], [0.7, 0.38], [0.7, 0.68], [0.8, 0.74], [0.95, 0.92], [1, 1.1], [0.95, 1.16], [-SET - 0.1, 1.28]]); if (fine) G.quad(...[[-HALF, 0], [HALF, 0], [HALF, 0.62], [-HALF, 0.62]].map(([x, z]) => [x, BAND[0], z]), [0, -1, 0])
	G.mould(ring(-SET), CORNICE[0], [[0, 0], [0.12, 0.06], [0.14, 0.4], [0.24, 0.46], [0.3, 0.62], [0.62, 0.8], [0.98, 1.02], [1.06, 1.22], [1.06, 1.36], [-0.5, 1.42]])
	{
		const y = CORNICE[1], w = HALF - SET + 0.45, z0 = -DEEP + SET - 0.45, z1 = -SET + 0.45, runs = [[[-w, z1], [w, z1], 0], [[w, z1], [w, z0], PI / 2], [[w, z0], [-w, z0], PI], [[-w, z0], [-w, z1], -PI / 2]]
		for (const [p, q, a] of runs) G.at(facing(p[0], 0, p[1], a), () => {
			const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.15); G.as(CUT, TRIM); G.box(0, l, y, y + 0.22, -0.35, 0, 'kb'); G.box(0, l, RAIL - 0.2, RAIL, -0.4, 0.05, ''); G.face([l, y, -0.35], [0, y, -0.35], [0, RAIL, -0.35], [l, RAIL, -0.35])
			if (!fine) { G.face([0, y, -0.05], [l, y, -0.05], [l, RAIL, -0.05], [0, RAIL, -0.05]); return } for (let i = 0; i < n; i++) { const x = (i + 0.5) * l / n; G.box(x - 0.36, x - 0.14, y + 0.22, RAIL - 0.2, -0.33, -0.02, 'tbk'); G.box(x + 0.14, x + 0.36, y + 0.22, RAIL - 0.2, -0.33, -0.02, 'tbk') }
		})
		for (const [x, z] of [[-1, z1], [1, z1], [-1, z0], [1, z0]]) { const c = x * (HALF - 2.6), f = z === z1 ? 1 : -1; G.as(CUT, TRIM); G.box(c - 2, c + 2, y, RAIL + 0.4, z - 0.45, z + 0.12 * f + 0.02, 'b'); for (const k of [-1.7, 1.7]) { G.box(c + k - 0.3, c + k + 0.3, RAIL + 0.4, RAIL + 0.75, z - 0.5, z + 0.1); G.geo(new THREE.ConeGeometry(0.24, 1.5, 4).rotateY(PI / 4).translate(c + k, RAIL + 1.5, z - 0.2)) } if (fine) { G.geo(new THREE.TorusGeometry(0.36, 0.08, 6, 18).translate(c, y + 0.78, z + 0.14 * f)); ball(c, y + 0.78, z + 0.14 * f, 0.2, 0.2, 0.08) } }
		G.as(ROOF, SHEET); G.face([-w, y + 0.1, z1], [w, y + 0.1, z1], [w, y + 0.1, z0], [-w, y + 0.1, z0], 6)
		if (fine) { G.as(METAL, 0xb8bcbc); for (const [x, z, a, b] of [[-19, -9, 1.6, 1.1], [-12, -11, 1.1, 0.8], [14, -8, 1.6, 1.1], [20, -11.5, 1.1, 0.9]]) G.box(x - a, x + a, y + 0.1, y + 1.5, z - b, z + b, 'b') }
	}

	// ---------- the portal: three columns to each side of a tall window, over them a block with an arch ----------
	{
		const P = PORTAL, zb = 0.1, gz = -0.35, back = -DEEP - 0.6; G.as(ASHLAR, STONE)
		for (const s of [1, -1]) {
			const a = s * P.open, b = s * P.half, side = (x, y0, y1, z0, z1, d) => G.face(...(d > 0 ? [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]), 3)
			G.as(ASHLAR, STONE); G.at(T(0, 0, zb), () => G.wall(Math.min(a, b), Math.max(a, b), LOW, P.block + 0.1, [], 0.1, 3)); side(b, LOW, P.block, -SET - 0.1, zb, s); side(a, LOW, P.block + 5, gz - 0.02, zb, -s)
			for (const [y0, y1] of [[0.55, BAND[0]], [BAND[1] + 0.05, P.block]]) for (const c of P.cols) column(s * c, P.colZ - (c === P.cols[0] ? 0.2 : 0), y0, y1, P.r)
			G.as(CUT, FOOT); G.box(Math.min(a, b) - 0.05, Math.max(a, b) + 0.05, LOW, 0.55, zb, P.colZ + 0.62, 'kb')
			G.as(CUT, TRIM); const [p, q] = [Math.min(s * ARC.half, s * (P.half + 0.02)), Math.max(s * ARC.half, s * (P.half + 0.02))]; G.box(p - (s < 0 ? 0.25 : 0), q + (s > 0 ? 0.25 : 0), P.block, P.block + 0.22, -SET, P.out + 0.12); G.box(p - (s < 0 ? 0.4 : 0), q + (s > 0 ? 0.4 : 0), P.block + 0.22, P.block + 0.55, -SET, P.out + 0.3)
			G.as(ASHLAR, STONE); side(b, P.block, P.crown[0] + 0.1, back, P.out, s)
		}
		G.as(ASHLAR, STONE); G.at(T(0, 0, P.out), () => { arched(-P.half, P.half, P.block + 0.5, P.crown[0] + 0.1, 0, ARC.half, P.block + 0.4, ARC.spring, P.out - gz); archivolt(0, ARC.half, ARC.spring, 0.26, 0.1, false) })
		G.at(T(0, 0, gz), () => { lattice(0, ARC.half, ARC.spring - 1.8, ARC.spring, 0, 4, 1, 0.41); const o = P.open, y0 = BAND[1], h = (ARC.spring - 1.8 - y0) / 9
			for (let j = 0; j < 9; j++) G.pane([-o, y0 + j * h, 0], [o, y0 + j * h, 0], [o, y0 + j * h + h, 0], [-o, y0 + j * h + h, 0], { size: [2 * o, 3 * h], at: [0, j % 3 * h], seed: 0.41, veil: 0.35, light: 0.8 })
			if (fine) { G.as(METAL, BRONZE); for (const x of [-o + 0.04, -0.6, 0.6, o - 0.04]) G.strut([x, y0, 0], [x, y0 + 9 * h, 0], 0.07, 0.07, OUT); for (let j = 0; j < 9; j++) G.strut([-o, y0 + j * h, 0], [o, y0 + j * h, 0], 0.07, 0.07, OUT) } }); G.as(ASHLAR, STONE)
		// the emblem over a garland
		G.as(CUT, TRIM); const e = 26.4; G.geo(new THREE.CylinderGeometry(0.62, 0.66, 0.14, fine ? 28 : 10).rotateX(PI / 2).translate(0, e, P.out + 0.06)); if (fine) { G.geo(new THREE.TorusGeometry(0.56, 0.07, 6, 28).translate(0, e, P.out + 0.14)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; ball(Math.cos(a) * 0.3, e + Math.sin(a) * 0.3, P.out + 0.14, 0.15, 0.06, 0.05, a) } ball(0, e, P.out + 0.15, 0.13, 0.17, 0.08)
			for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 8; ball(s * (0.35 + 1.75 * u), e - 1.05 - 0.28 * Math.sin(u * PI) + 0.12 * u, P.out + 0.03, 0.17, 0.07, 0.06, s * (u - 0.4)) } for (const s of [-1, 1]) ball(s * 2.15, e - 1.15, P.out + 0.03, 0.07, 0.22, 0.05) }
		G.as(CUT, TRIM); G.mould([[-P.half, P.out], [P.half, P.out], [P.half, back], [-P.half, back]], P.crown[0], [[0, 0], [0.1, 0.05], [0.12, 0.4], [0.25, 0.5], [0.5, 0.85], [0.6, 1], [0.6, 1.35], [0.5, 1.6], [-1, 1.65]]); G.as(ROOF, SHEET); G.face([-P.half, P.crown[1] + 0.02, P.out], [P.half, P.crown[1] + 0.02, P.out], [P.half, P.crown[1] + 0.02, back], [-P.half, P.crown[1] + 0.02, back], 6)
		// the band with the name stands out over the door
		G.as(CUT, TRIM); G.mould([[-P.band, 0.3], [-P.band, P.bandOut], [P.band, P.bandOut], [P.band, 0.3]], BAND[0], [[0, 0], [0, 0.72], [0.1, 0.78], [0.25, 0.95], [0.3, 1.14], [0.25, 1.22], [-1.6, 1.32]], { closed: false }); G.quad([-P.band, BAND[0], -0.45], [P.band, BAND[0], -0.45], [P.band, BAND[0], P.bandOut], [-P.band, BAND[0], P.bandOut], [0, -1, 0])
		if (fine) { G.as(PLASTER, 0xfffaf0); const h = 0.52, { strokes, w } = line(K.NAME), f = Math.min(1, (2 * P.band - 0.8) / (w * h)); for (const [a, b, c, d] of strokes) G.strut([(a - w / 2) * h * f, BAND[0] + 0.12 + b * h, P.bandOut], [(c - w / 2) * h * f, BAND[0] + 0.12 + d * h, P.bandOut], 0.1, 0.12, OUT) }
		// the way in: glass over a dark double door with panels, three steps
		G.at(T(0, 0, gz), () => {
			const o = P.open; G.pane([-o, K.DOOR, 0], [o, K.DOOR, 0], [o, BAND[0], 0], [-o, BAND[0], 0], { seed: 0.17, veil: 0, light: 1.5 }); G.as(METAL, BRONZE); if (fine) { for (const x of [-o + 0.04, -0.62, 0.62, o - 0.04]) G.strut([x, 0.3, 0], [x, BAND[0], 0], 0.08, 0.08, OUT); for (const y of [K.DOOR, 4.35, 5.8, BAND[0] - 0.05]) G.strut([-o, y, 0], [o, y, 0], 0.09, 0.08, OUT) }
			G.as(WOOD, DOOR); G.box(-o, o, 0.2, K.DOOR, -0.05, 0.03, 'kb'); if (fine) { for (const x of [-1.03, -0.32, 0.32, 1.03]) for (const [a, b] of [[0.45, 1.2], [1.35, 2.7]]) G.frame(x - 0.22, x + 0.22, a, b, [[0, 0.03], [0.02, 0.07], [0.07, 0.07], [0.09, 0.03]]); G.as(METAL, 0xc09a55); for (const s of [-1, 1]) rod([s * 0.09, 1.05, 0.12], [s * 0.09, 1.65, 0.12], 0.025) }
		})
		G.as(CUT, FOOT); G.box(-P.open, P.open, LOW, 0.2, gz, P.colZ + 0.62, 'kb'); for (let i = 0; i < 4; i++) G.box(-P.half - 0.1 - i * 0.05, P.half + 0.1 + i * 0.05, LOW, 0.05 - i * 0.15, 1.4, 1.85 + i * 0.36, 'kb')
		// the flag on its slanting staff
		{ const y = 10.4, z = zb + 0.2; G.as(METAL, 0xd9d5c8); rod([0.3, y - 0.5, z - 0.4], [0.3, y + 1.9, z + 1.1], 0.03); [0x0092bc, 0xc8313e, 0x3f9c35].forEach((c, i) => { G.as(PLASTER, c); const n = fine ? 6 : 1; for (let k = 0; k < n; k++) { const f = u => [0.3 + 0.1 * Math.sin(u * 5), 0, 0], u = k / n, v = (k + 1) / n, p = (u, j) => { const w = (j / 3), top = [y + 1.8 - 0.85 * w, z + 1.04 - 0.53 * w]; return [f(u)[0] + 0.55 * u, top[0] - 1.05 * u, top[1] - 0.05 * u] }; for (const d of [1, -1]) G.quad(p(u, i + 1), p(v, i + 1), p(v, i), p(u, i), [0.6 * d, 0, 0.8 * d]) } }) }
	}
	// the middle of the back: a stack of wide windows between pilasters, under the same block
	G.at(facing(0, 0, -DEEP - 0.6, PI), () => {
		const h = PORTAL.half, H = [0.9, 5, 8.95, 12.4, 15.9, 19.35, 23].map((y, i) => [-1.7, 1.7, y, y + (i < 2 ? 2.2 : 2.4)]); H[0][2] = 0.1; H[0][3] = 3.2; G.as(ASHLAR, STONE); G.wall(-h, h, LOW, PORTAL.crown[0] + 0.1, H, 0.3, 3)
		H.forEach(([a, b, y, t], i) => { G.pane([a, y, -0.28], [b, y, -0.28], [b, t, -0.28], [a, t, -0.28], { seed: chance(i * 9), veil: 0.4 }); if (fine) { G.as(METAL, 0x6a3a2c); for (const x of [a, a + 1.13, b - 1.13, b]) G.strut([x, y, -0.28], [x, t, -0.28], 0.08, 0.07, OUT); for (const v of [y, y + (t - y) * 0.6, t]) G.strut([a, v, -0.28], [b, v, -0.28], 0.08, 0.07, OUT) } })
		for (const x of [-3.7, -2.5, 2.5, 3.7]) strip(x, 0.6, LOW, PORTAL.crown[0], 0.22); G.as(CUT, TRIM); G.box(-h - 0.4, h + 0.4, BAND[0], BAND[1], 0, 0.8, 'k')
		for (const s of [-1, 1]) { G.as(ASHLAR, STONE); G.face(...(s > 0 ? [[h, LOW, 0], [h, LOW, -1.1], [h, PORTAL.crown[0], -1.1], [h, PORTAL.crown[0], 0]] : [[-h, LOW, -1.1], [-h, LOW, 0], [-h, PORTAL.crown[0], 0], [-h, PORTAL.crown[0], -1.1]]), 3) }
	})

	// ---------- the lawn before it: clipped cones, a hedge along each edge ----------
	{
		const { x: [x0, x1], near, far } = LAWN, g = K.ground
		for (const [x, z, h] of [[-19, 12.6, 2.4], [-13.5, 15.6, 3.6], [-8, 12.4, 4], [4.5, 12.6, 3.4], [11.5, 15.4, 3.8], [17.5, 12.4, 2.8]]) cypress(G, x, z, h, x + 40, g(x, z))
		const hedge = (a, b, z, h, w, seed) => { const n = Math.ceil((b - a) / 1.5); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, y = g((p + q) / 2, z); G.as(LEAF, 0x3f5a2b); G.box(p, q, y - 0.3, y + h, z - w, z + w, 'b'); if (!fine) continue; for (let k = 0; k < 46; k++) { const r = j => chance(seed + i * 50 + k + j * 700), u = p + (q - p) * r(1), top = r(2) < 0.45, v = top ? h : h * r(3), d = top ? (r(4) * 2 - 1) * w : (r(5) < 0.7 ? 1 : -1) * w, l = 0.13; G.as(LEAF, [0x4d6b33, 0x5c7a3c, 0x43602d][k % 3]); G.tri([u - l, y + v, z + d], [u + l, y + v + 0.03, z + d + 0.05], [u, y + v + 0.16, z + d * 1.06], top ? UP : [0, 0.3, Math.sign(d)]) } } }
		hedge(x0, x1, near, 0.6, 0.35, 1); hedge(x0, x1, far, 0.4, 0.3, 2); foliage(G, -1.5, g(-1.5, 14.5) + 0.5, 14.5, 1.2, 0.6, 5, 260); foliage(G, 0.6, g(0.6, 15) + 0.45, 15, 1, 0.55, 6, 240)
	}
}

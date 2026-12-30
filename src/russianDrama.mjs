// Draws the Russian Drama Theatre (measures and sources: russianDramaCore.mjs) with buildKit.mjs. Guesses: the roofs, the back and the yard's
// walls, the far end of the side street's front, the rooms. The poet's head is a rough relief, not a likeness.
import * as THREE from 'three'
import { raise, T, facing, CUT, METAL, PLASTER, ROOF, WOOD } from './buildKit.mjs?v=5'
import { plan } from './cityMosques.mjs?v=4'
import * as K from './russianDramaCore.mjs?v=3'

const PANEL = 0xe3d3a8, CREAM = 0xdfc68c, FOOT = 0x74383a, JOINT = 0x8f8468, FRAME = 0x5b2a24, DOOR = 0x4a1f1a, BRONZE = 0x3c3630, WHITE = 0xf1efe8, SHEET = 0xd9d8d2, STEP = 0xcfc0a4
const { HALF, TOP, BASE, ARCHES, NEST, RECESS, TIERS, GLASS, WING, SIDE } = K, PI = Math.PI

export function russianDrama(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 150, name: 'russian-drama', glass: { warm: 0.5 }, px: 4096 })
}

// a guess, after the small white lamps on the piers: each tier washed from its lamp, the rest left to the street
function flood(x, y, z, n) {
	if (y < BASE || n.y > 0.7) return null
	const front = z > -1.5 && x < 8, side = x < -HALF + 1.4 && z > SIDE.edge; if (!front && !side) return [0.016, 0.014, 0.01]
	let k = 0.018; for (const l of LAMPS) k += 0.26 * Math.max(0, 1 - Math.abs(y - l - 0.5) / 1.5) ** 2; return [k, 0.87 * k, 0.64 * k]
}
const LAMPS = [3.95, 5.65, 7.55]

function draw(G) {
	G.lit(flood)
	const N = G.fine ? 18 : 7, UP = [0, 0, 1]
	// a wall in the plane z with an arch cut out of it from its foot up (c its middle, h half its width, s where it springs), and the arch's
	// sides going back to z2
	const arched = (x0, x1, y0, y1, c, h, s, z, z2) => {
		if (c - h > x0 + 1e-3) G.face([x0, y0, z], [c - h, y0, z], [c - h, y1, z], [x0, y1, z]); if (x1 > c + h + 1e-3) G.face([c + h, y0, z], [x1, y0, z], [x1, y1, z], [c + h, y1, z])
		const p = i => { const a = PI - PI * i / N; return [c + Math.cos(a) * h, s + Math.sin(a) * h, Math.cos(a), Math.sin(a)] }
		for (let i = 0; i < N; i++) { const a = p(i), b = p(i + 1); G.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], y1, z], [a[0], y1, z], UP); G.quad([a[0], a[1], z2], [b[0], b[1], z2], [b[0], b[1], z], [a[0], a[1], z], [-a[2], -a[3], 0], [-b[2], -b[3], 0], [-b[2], -b[3], 0], [-a[2], -a[3], 0]) }
		G.face([c - h, y0, z], [c - h, y0, z2], [c - h, s, z2], [c - h, s, z]); G.face([c + h, y0, z2], [c + h, y0, z], [c + h, s, z], [c + h, s, z2])
	}
	const joints = (X, Y, x0, x1, y0, y1, z) => { if (!G.fine) return; G.as(PLASTER, JOINT); for (const x of X) G.face([x - 0.012, y0, z + 0.007], [x + 0.012, y0, z + 0.007], [x + 0.012, y1, z + 0.007], [x - 0.012, y1, z + 0.007], 9); for (const y of Y) G.face([x0, y - 0.012, z + 0.007], [x1, y - 0.012, z + 0.007], [x1, y + 0.012, z + 0.007], [x0, y + 0.012, z + 0.007], 9) }
	const plinth = (x0, x1, z, skip = 'kb') => { G.as(PLASTER, FOOT); G.box(x0, x1, -0.4, BASE, z - 0.3, z + 0.04, skip) }
	const lamp = (x, y, z) => { G.as(PLASTER, WHITE); const f = G.L.length; G.box(x - 0.075, x + 0.075, y, y + 0.42, z, z + 0.13, 'k'); for (let i = f; i < G.L.length; i += 3) { G.L[i] = 1; G.L[i + 1] = 0.93; G.L[i + 2] = 0.8 } }
	const text = (rows, c, z) => { if (!G.fine) return; G.as(METAL, BRONZE); for (const [t, h, y] of rows) { const { strokes, w } = K.line(t); for (const [a, b, d, e] of strokes) G.strut([c + (a - w / 2) * h, y + b * h, z], [c + (d - w / 2) * h, y + e * h, z], h * 0.17, 0.035, UP) } }
	const sash = (x0, x1, y0, y1, z, cols, rows, o = {}) => { G.pane([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { veil: 0.5, ...o }); G.as(METAL, FRAME); const f = 0.07; G.box(x0, x0 + f, y0, y1, z, z + 0.08, 'k'); G.box(x1 - f, x1, y0, y1, z, z + 0.08, 'k'); G.box(x0, x1, y0, y0 + f, z, z + 0.08, 'k'); G.box(x0, x1, y1 - f, y1, z, z + 0.08, 'k'); if (G.fine) { for (let i = 1; i < cols; i++) { const x = x0 + (x1 - x0) * i / cols; G.box(x - 0.03, x + 0.03, y0, y1, z, z + 0.07, 'ktb') } for (const r of rows) { const y = y0 + (y1 - y0) * r; G.box(x0, x1, y - 0.03, y + 0.03, z, z + 0.07, 'klr') } } }

	// one bay of nested arches between its piers, in the plane z = 0 of the present place; the wall above comes with it
	const bay = (x0, x1, c, { window = false, top = TOP, lift = 0, s = 1 } = {}) => {
		const h = ARCHES.half * s, foot = TIERS[0][1] + lift, a = NEST[0], b = NEST[1]
		G.as(PLASTER, PANEL); arched(x0, x1, foot, top, c, h, ARCHES.spring + lift, 0, RECESS)
		G.as(PLASTER, CREAM); G.face([c - h, 0, 0], [c - h, 0, RECESS], [c - h, foot, RECESS], [c - h, foot, 0]); G.face([c + h, 0, RECESS], [c + h, 0, 0], [c + h, foot, 0], [c + h, foot, RECESS])
		arched(c - h, c + h, 0, ARCHES.spring + lift + h, c, a.half * s, a.spring + lift, RECESS, a.z); arched(c - a.half * s, c + a.half * s, 0, a.spring + lift + a.half * s, c, b.half * s, b.spring + lift, a.z, b.z)
		const [w, y0, y1] = K.WINDOW, H = window ? [[c - w, c + w, y0, y1]] : []; G.wall(c - b.half * s, c + b.half * s, 0, b.spring + lift + b.half * s, H.map(q => q), 0.3); G.at(T(0, 0, b.z), () => {}); if (window) sash(c - w, c + w, y0, y1, b.z - 0.22, 2, [0.72], { seed: (c * 0.37 + 9) % 1 })
	}
	// a pier's lower tiers, each a little further back; x0..x1 its width
	const pier = (x0, x1, lamps = true) => { TIERS.forEach(([y0, y1, z], i) => { G.as(PLASTER, i === 2 ? CREAM : PANEL); G.box(x0, x1, y0, y1, RECESS - 0.1, z, i ? 'kt' : 'kt') }); G.as(PLASTER, PANEL); G.quad([x0, TIERS[0][1], RECESS], [x1, TIERS[0][1], RECESS], [x1, TIERS[0][1], 0], [x0, TIERS[0][1], 0], [0, -1, 0]); plinth(x0 - 0.02, x1 + 0.02, TIERS[2][2]); if (lamps) { const c = (x0 + x1) / 2; lamp(c, LAMPS[2], 0); lamp(c, LAMPS[1], TIERS[0][2]); lamp(c, LAMPS[0], TIERS[1][2]) } }
	// the recess's back wall stands in its own plane: G.wall draws in z = 0
	const wall0 = G.wall; let shift = 0; G.wall = (...q) => shift ? G.at(T(0, 0, shift), () => wall0(...q)) : wall0(...q)
	const inBay = (...q) => { shift = NEST[1].z; bay(...q); shift = 0 }

	// ---------- the front on Xaqani street ----------
	const { n, from, pitch } = ARCHES, P = pitch / 2 - ARCHES.half, first = from + P, last = from + n * pitch
	for (let i = 0; i < n; i++) { const c = K.archX(i); inBay(i ? c - pitch / 2 : first, c + pitch / 2, c, { window: K.WINDOWS.includes(i) }); plinth(c - 1.35, c - 1.18, RECESS); plinth(c + 1.18, c + 1.35, RECESS); plinth(c - 1.2, c + 1.2, NEST[1].z + 0.04); if (i) pier(c - pitch / 2 - P, c - pitch / 2 + P) }
	pier(last - P, last + P); G.as(PLASTER, PANEL); G.face([last, TIERS[0][1], 0], [last + P, TIERS[0][1], 0], [last + P, TOP, 0], [last, TOP, 0]); G.face([last + P, 0, -0.05], [GLASS.from, 0, -0.05], [GLASS.from, TOP, -0.05], [last + P, TOP, -0.05]); G.face([last + P, TIERS[0][1], -0.05], [last + P, TIERS[0][1], 0], [last + P, TOP, 0], [last + P, TOP, -0.05], 9); plinth(last + P, GLASS.from, -0.05); G.as(METAL, 0x55504a); G.box(last + P + 0.35, last + P + 0.85, 1.5, 2.3, -0.05, -0.02, 'k')
	joints(Array.from({ length: 15 }, (_, i) => first + 0.02 + i * pitch / 2).filter(x => x < last + P && x > first + 0.5), [11.55], first, last + P, 10.7, TOP, 0); joints([], [10.62], first, last + P, 0, 0, 0)
	{ const c = K.archX(0), z = NEST[1].z; text(K.FRONT_TEXT, c, z); G.as(METAL, BRONZE) // the poet's head in relief
		const e = (x, y, d, a, b, q, r = 0) => G.geo(new THREE.SphereGeometry(1, G.fine ? 18 : 7, G.fine ? 12 : 5).scale(a, b, q).rotateZ(r).translate(c + x, y, z + d))
		e(0.02, 3.74, 0.14, 0.25, 0.34, 0.25); e(0.02, 3.58, 0.16, 0.2, 0.22, 0.22); e(0.02, 3.38, 0.04, 0.13, 0.2, 0.15); e(0, 4, 0.12, 0.33, 0.2, 0.25, 0.1)
		if (G.fine) { e(0.02, 3.68, 0.38, 0.045, 0.12, 0.08); e(0.02, 3.47, 0.3, 0.1, 0.06, 0.08); e(0.02, 3.56, 0.36, 0.08, 0.016, 0.03); for (const s of [-1, 1]) { e(0.02 + s * 0.11, 3.83, 0.33, 0.1, 0.03, 0.06, s * -0.12); e(0.02 + s * 0.13, 3.64, 0.27, 0.09, 0.1, 0.08); e(0.02 + s * 0.26, 3.68, 0.1, 0.045, 0.1, 0.07) } // hair: long locks swept over to one side
			for (let i = 0; i < 30; i++) { const u = (i % 10) / 9, q = i / 10 | 0, a = PI * (0.13 + 0.74 * u), R = 0.2 + 0.055 * q; e(0.02 + Math.cos(a) * R * 1.12, 3.9 + Math.sin(a) * R * 0.95, 0.3 - 0.085 * q, 0.12, 0.05, 0.08, a + PI / 2 + 0.35 * Math.sin(i * 2.3)) } } }

	// ---------- the corner: its tiers go round both sides ----------
	const back = SIDE.arch + ARCHES.half
	TIERS.forEach(([y0, y1, z], i) => { G.as(PLASTER, i === 2 ? CREAM : PANEL); G.box(-HALF - z, first, y0, y1, back, z, 'kt') }); G.as(PLASTER, PANEL); G.face([-HALF, TIERS[0][1], back], [first, TIERS[0][1], back], [first, TIERS[0][1], 0], [-HALF, TIERS[0][1], 0])
	G.face([-HALF, TIERS[0][1], 0], [first, TIERS[0][1], 0], [first, TOP, 0], [-HALF, TOP, 0]); G.as(PLASTER, FOOT); G.box(-HALF + 0.32, first + 0.02, -0.4, BASE, back - 0.02, -0.32, 'kb')
	joints([-19.1], [8.1, 9.7, 11.55], -HALF, first, TIERS[0][1], TOP, 0); joints([-19.1], [], 0, 0, 4.9, 6.7, -0.12); joints([-19.1], [], 0, 0, 3.3, 4.9, -0.24)
	lamp(first - 0.35, LAMPS[2], 0); lamp(first - 0.35, LAMPS[1], TIERS[0][2]); lamp(first - 0.35, LAMPS[0], TIERS[1][2])

	// ---------- the side street: one arch, then three windows stepping down and back on corbels ----------
	G.at(facing(-HALF, 0, 0, -PI / 2), () => { // x here: along the wall towards the corner, z: out of it
		const { arch: c, edge, bay: w } = SIDE, h = ARCHES.half; inBay(edge, 0, c); plinth(c - h, c + h, NEST[1].z + 0.06); text(K.SIDE_TEXT, c, NEST[1].z); if (G.fine) { G.as(METAL, 0xa98a3c); G.strut([c, 3.68, NEST[1].z], [c, 4.2, NEST[1].z], 0.05, 0.04, UP); G.geo(new THREE.TorusGeometry(0.1, 0.03, 6, 14).translate(c + 0.07, 4, NEST[1].z + 0.03)) }
		pier(edge, c - h, false); joints([-1.6, edge + 0.9], [8.1, 9.7, 11.55], edge, 0, 10.7, TOP, 0); joints([], [10.62], edge, 0, 0, 0, 0); lamp(-3.3, LAMPS[2], 0); lamp(-3.3, LAMPS[1], TIERS[0][2]); lamp(-3.3, LAMPS[0], TIERS[1][2]); lamp(edge + 1, LAMPS[1], TIERS[0][2]); lamp(edge + 1, LAMPS[0], TIERS[1][2])
		G.as(PLASTER, PANEL); G.face([edge, 0, -9], [edge, 0, 0], [edge, TOP, 0], [edge, TOP, -9])
		for (let k = 0; k < 3; k++) {
			const x1 = edge - k * w, x0 = x1 - w, z = SIDE.plane[k], y1 = SIDE.tops[k], y0 = SIDE.feet[k], s = SIDE.sills[k], a = x0 + 0.85, b = a + 1.95, deep = SIDE.wall
			G.at(T(0, 0, z), () => { G.as(PLASTER, PANEL); wall0(x0, x1, y0, y1, [[a, b, s, s + 2.35]], 0.28); sash(a, b, s, s + 2.35, -0.24, 2, [0.7], { seed: 0.23 + k * 0.31 }) }); joints([(x0 + x1) / 2 + 0.3], [s - 0.05, s + 2.45, s + 3.9].filter(v => v < y1), x0, x1, s + 2.5, y1, z)
			G.as(PLASTER, PANEL); G.face([x0, y0, deep], [x0, y0, z], [x0, y1, z], [x0, y1, deep]); G.face([x1, y0, z], [x1, y0, deep], [x1, y1, deep], [x1, y1, z]); G.face([x0, y0, deep], [x1, y0, deep], [x1, y0, z], [x0, y0, z]); G.as(CUT, PANEL); G.face([x0, y1, z], [x1, y1, z], [x1, y1, deep - 0.4], [x0, y1, deep - 0.4], 3); G.as(PLASTER, PANEL); G.face([x1, y1 - 2, deep - 0.4], [x0, y1 - 2, deep - 0.4], [x0, y1, deep - 0.4], [x1, y1, deep - 0.4])
			for (let j = 0; j < 4; j++) for (const x of [x0, x0 + 1.05]) { G.as(PLASTER, PANEL); G.box(x + 0.02 + j * 0.03, x + 0.6 - j * 0.03, y0 - 0.28 * (j + 1), y0 - 0.28 * j, deep, z - (z - deep) * (j + 1) / 5, 'kt') } // the corbels
			G.as(PLASTER, CREAM); G.at(T(0, 0, deep), () => { wall0(x0, x1, 0, y0, [[x0 + 1.9, x0 + 2.85, 0.02, 2.75]], 0.4); G.as(WOOD, DOOR); G.box(x0 + 1.9, x0 + 2.85, 0, 2.75, -0.42, -0.34, 'kb') }); G.as(PLASTER, CREAM); G.box(x0 + 0.1, x0 + 0.55, 0, y0 - 1.1, deep, deep + 0.18, 'kb'); plinth(x0, x0 + 1.9, deep); plinth(x0 + 2.85, x1, deep)
		}
		const x1 = edge - 3 * w, x0 = SIDE.end, z = SIDE.wall, y1 = SIDE.top, H = [[x1 - 1.9, x1 - 1.3, 6.6, 7.3], [x1 - 2.6, x1 - 2, 3.9, 4.6], [x1 - 5.9, x1 - 5.3, 6.4, 7.1], [x1 - 6.6, x1 - 6, 3.7, 4.4], [x1 - 10.2, x1 - 9.6, 6.4, 7.1]], tall = [x0 + 1.2, x0 + 4, 2.6, 8.8]
		G.at(T(0, 0, z), () => { G.as(PLASTER, PANEL); wall0(x0, x1, 0, y1, [...H, tall], 0.3); for (const [a, b, c, d] of H) sash(a, b, c, d, -0.25, 1, [], { seed: 0.4 }); sash(...tall, -0.25, 3, [0.17, 0.33, 0.5, 0.67, 0.83], { size: [2.8, 3.1] }) }); joints(Array.from({ length: 11 }, (_, i) => x1 - 1 - i * 1.8), [2.4, 4.9, 7.5, 9.2], x0, x1, 0.7, y1, z); plinth(x0, x1, z)
	})

	// ---------- the glass front with the doors ----------
	{ const { from: a, to: b, head, top, deep, cols, rows, door: [d0, d1, dh] } = GLASS, w = (b - a) / cols, base = 0.85, h = (head - base) / rows, z = 0.1, open = new Set(['2,9', '4,7'])
		for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
			const x0 = a + i * w, x1 = x0 + w, y0 = base + j * h, y1 = y0 + h; if (y0 < dh - 0.1 && x0 > d0 - 0.1 && x1 < d1 + 0.1) continue
			const o = { at: [(i % 3) * w, (j % 3) * h], size: [3 * w, 3 * h], veil: 0.15, light: 3, seed: ((i / 3 | 0) * 0.37 + (j / 3 | 0) * 0.23 + 0.11) % 1 }, k = G.fine && open.has(i + ',' + j) ? 0.45 : 0; G.pane([x0, y0, z + k], [x1, y0, z + k], [x1, y1, z], [x0, y1, z], o)
			if (k) { G.as(METAL, FRAME); for (const x of [x0 + 0.03, x1 - 0.03]) G.strut([x, y0, z + k], [x, y1, z], 0.06, 0.05, UP); G.box(x0, x1, y0 - 0.03, y0 + 0.03, z + k, z + k + 0.05) }
		}
		G.as(METAL, FRAME); for (let i = 0; i <= cols; i++) { const x = a + i * w, inside = x > d0 + 0.2 && x < d1 - 0.2; G.box(x - 0.035, x + 0.035, inside ? dh : base, head, z, z + 0.07, 'kb') } for (let j = 0; j <= rows; j++) { const y = base + j * h; if (y < dh - 0.1) { G.box(a, d0, y - 0.035, y + 0.035, z, z + 0.07, 'k'); G.box(d1, b, y - 0.035, y + 0.035, z, z + 0.07, 'k') } else G.box(a, b, y - 0.035, y + 0.035, z, z + 0.07, 'k') }
		G.as(PLASTER, FOOT); G.box(a, d0, -0.4, base, -0.2, z + 0.25, 'kb'); G.box(d1, b, -0.4, base, -0.2, z + 0.25, 'kb')
		// the way in: a deep cream porch, six steps, a wide dark door
		const D = -2.6, F = 0.9; G.as(PLASTER, CREAM); G.face([d0, 0, z + 0.1], [d0, 0, D], [d0, dh, D], [d0, dh, z + 0.1]); G.face([d1, 0, D], [d1, 0, z + 0.1], [d1, dh, z + 0.1], [d1, dh, D]); G.face([d0, dh, D], [d1, dh, D], [d1, dh, z + 0.1], [d0, dh, z + 0.1]); G.face([d0, 0, D], [d1, 0, D], [d1, dh, D], [d0, dh, D]); G.box(d0 - 0.12, d0, F * 0.9, dh + 0.12, z, z + 0.14, 'k'); G.box(d1, d1 + 0.12, F * 0.9, dh + 0.12, z, z + 0.14, 'k'); G.box(d0, d1, dh, dh + 0.12, z, z + 0.14, 'k')
		G.as(WOOD, DOOR); G.box(d0 + 0.5, d1 - 0.5, F, 3.5, D, D + 0.08, 'k'); G.as(METAL, 0xb08a4a); if (G.fine) for (const s of [-1, 1]) G.box((d0 + d1) / 2 + s * 0.12 - 0.025, (d0 + d1) / 2 + s * 0.12 + 0.025, F + 0.8, F + 1.6, D + 0.1, D + 0.16)
		G.as(CUT, STEP); for (let i = 0; i < 6; i++) G.box(d0, d1, i ? F * i / 6 : -0.4, F * (i + 1) / 6, D, 0.3 - i * 0.32, 'kblr')
		const f = G.L.length; G.as(PLASTER, WHITE); G.box((d0 + d1) / 2 - 0.5, (d0 + d1) / 2 + 0.5, dh - 0.05, dh, -1.6, -1.3, 't'); for (let i = f; i < G.L.length; i++) G.L[i] = 1
		G.as(PLASTER, PANEL); G.box(a - 0.02, b + 0.02, head + 0.03, top, -deep, 0.14, 'kt'); G.box(a - 0.02, a + 0.35, TOP - 3, head + 0.03, -deep, 0, 'tb'); G.box(b - 0.35, b + 0.02, WING.top - 0.5, head + 0.03, -deep, 0.02, 'tb'); G.face([b, 9, -deep], [a, 9, -deep], [a, top, -deep], [b, top, -deep]); joints([a + 2.2, a + 4.4], [], a, b, head + 0.05, top, 0.14) }

	// ---------- the low wing at the east end: an arch, a door up a flight of steps ----------
	{ const { top, arch, door, floor, deep } = WING, a = GLASS.to, b = HALF, lift = -1.55, z = NEST[1].z, m = arch + 1.15
		inBay(a, m, arch, { top, lift, s: 0.72 }); plinth(arch - 0.98, arch + 0.98, z + 0.05); for (const [x0, x1] of [[a, arch - 0.972], [arch + 0.972, m]]) { TIERS.forEach(([y0, y1, d], i) => { G.as(PLASTER, i === 2 ? CREAM : PANEL); G.box(x0, x1, Math.max(0, y0 + (i === 2 ? 0 : lift)), y1 + lift, RECESS, d, 'k') }); plinth(x0, x1, TIERS[2][2]) }
		G.as(PLASTER, PANEL); const f = TIERS[0][1] + lift; G.face([m, f, 0], [b, f, 0], [b, top, 0], [m, top, 0]); G.face([m, f, RECESS], [b, f, RECESS], [b, f, 0], [m, f, 0]); G.at(T(0, 0, -0.36), () => { G.as(PLASTER, CREAM); wall0(m, b, 0, f, [[door - 0.6, door + 0.6, floor, floor + 2.5]], 0.5); G.pane([door - 0.6, floor, -0.4], [door + 0.6, floor, -0.4], [door + 0.6, floor + 2.5, -0.4], [door - 0.6, floor + 2.5, -0.4], { veil: 0, seed: 0.7 }); G.as(METAL, 0x2a2c2e); G.box(door - 0.04, door + 0.04, floor, floor + 2.5, -0.4, -0.33, 'k'); G.box(door - 0.6, door + 0.6, floor + 2.02, floor + 2.1, -0.4, -0.33, 'k') })
		joints([17.6, 19], [8.9], a, b, 8.4, top, 0); lamp(m - 0.1, LAMPS[2] - 0.6, 0); lamp(a + 0.3, LAMPS[2] - 0.6, 0)
		G.as(CUT, STEP); const x0 = m + 0.05, x1 = b, R = 9; G.box(x0, x1, -0.4, floor, -0.36, 0.9, 'kb'); for (let i = 1; i < R; i++) G.box(x0, x1, -0.4, floor - floor * i / R, 0.9, 0.9 + 0.31 * i, 'kb')
		G.as(METAL, 0xd9dcdd); for (const x of [x0 + 0.08, (x0 + x1) / 2, x1 - 0.08]) { for (const u of G.fine ? [0.35, 0.65, 0.95] : [0.95]) { G.strut([x, floor + u, -0.3], [x, floor + u, 0.95], 0.05, 0.05, [1, 0, 0]); G.strut([x, floor + u, 0.95], [x, u + 0.05, 0.9 + 0.31 * R], 0.05, 0.05, [1, 0, 0]) } G.box(x - 0.03, x + 0.03, floor, floor + 0.97, 0.9, 0.96); G.box(x - 0.03, x + 0.03, 0, 1, 0.87 + 0.31 * R, 0.93 + 0.31 * R) }
		G.as(PLASTER, PANEL); G.face([b, -0.4, 0], [b, -0.4, -deep], [b, top, -deep], [b, top, 0]); G.face([b, -0.4, -deep], [a, -0.4, -deep], [a, top, -deep], [b, top, -deep]) }

	// ---------- the walls round the yard, the roofs ----------
	const E = SIDE.edge, W = -HALF - SIDE.wall, y1 = SIDE.top, wallTo = (p, q, h, holes = 0) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); G.at(facing(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])), () => { const H = []; if (holes) for (let i = 0; i < holes; i++) for (const y of [1.2, 4.4, 7.4]) { const c = l * (i + 0.5) / holes; H.push([c - 0.6, c + 0.6, y, y + 1.6]) } G.as(PLASTER, CREAM); wall0(0, l, -0.4, h, H, 0.25); H.forEach(([a, b, c, d], i) => sash(a, b, c, d, -0.2, 2, [0.7], { seed: (i * 0.618) % 1 })) }) }
	wallTo([2.5, -14], [2.4, -39], y1, 5); wallTo([2.4, -39], [W, -39], y1); wallTo([9.4, -14], [2.5, -14], y1, 2); wallTo([20.3, -15.6], [20.25, -37], 9, 5); wallTo([20.25, -37], [9.3, -37], 9, 2); wallTo([9.3, -37], [9.4, -14], 9, 5)
	const flat = (x0, x1, z0, z1, y, edge = 0.5) => { G.as(ROOF, 0x9c9a94); G.face([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 5); if (edge) { G.as(PLASTER, PANEL); G.face([x1, y, z0], [x0, y, z0], [x0, y + edge, z0], [x1, y + edge, z0], 5); G.face([x0, y, z1], [x1, y, z1], [x1, y + edge, z1], [x0, y + edge, z1], 5); G.face([x0, y, z0], [x0, y, z1], [x0, y + edge, z1], [x0, y + edge, z0], 5); G.face([x1, y, z1], [x1, y, z0], [x1, y + edge, z0], [x1, y + edge, z1], 5) } }
	const rim = (x0, x1, z0, z1, y, t = 0.3) => { G.as(CUT, PANEL); for (const [a, b, c, d] of [[x0, x1, z0, z0 - t], [x0, x1, z1 + t, z1], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1]]) G.face([a, y, c], [b, y, c], [b, y, d], [a, y, d], 5) }
	flat(-HALF + 0.3, GLASS.from - 0.02, -0.3, E + 0.3, TOP - 0.8, 0.8); rim(-HALF, GLASS.from, 0, E, TOP); G.as(PLASTER, PANEL); G.face([GLASS.from, y1 - 1, E], [-HALF, y1 - 1, E], [-HALF, TOP, E], [GLASS.from, TOP, E])
	flat(GLASS.to, HALF - 0.3, -0.3, -WING.deep + 0.3, WING.top - 0.5); rim(GLASS.to, HALF, 0, -WING.deep, WING.top); G.as(CUT, SHEET); G.face([GLASS.from - 0.02, GLASS.top, 0.14], [GLASS.to + 0.02, GLASS.top, 0.14], [GLASS.to + 0.02, GLASS.top, -GLASS.deep], [GLASS.from - 0.02, GLASS.top, -GLASS.deep], 5)
	flat(2.45, GLASS.from, E, -14, y1 - 0.4, 0.4); flat(9.35, 20.27, -14, -37, 8.6, 0.4); rim(9.35, 20.27, -14, -37, 9)
	{ const x0 = W, x1 = 2.45, m = (x0 + x1) / 2, r = y1 + 1.1; G.as(ROOF, SHEET); for (const [a, b] of [[x0, m], [m, x1]]) G.face([a, a === m ? r : y1, E], [b, b === m ? r : y1, E], [b, b === m ? r : y1, -39], [a, a === m ? r : y1, -39], 3); G.as(PLASTER, CREAM); G.tri([x1, y1, -39], [x0, y1, -39], [m, r, -39], [0, 0, -1]); G.as(METAL, 0xa7a9a8); for (const z of [-14, -21, -28]) G.box(m - 1, m + 1, r - 0.2, r + 0.9, z - 0.8, z + 0.8, 'b') }
	G.wall = wall0
}

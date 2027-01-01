// Draws the tall house with the two dark oriels (measures and sources: orielTowerCore.mjs) with buildKit.mjs.
// Guesses: the back, what the oriels hide beside them, the roof over the mansard, the evening light.
import * as THREE from 'three'
import { raise, T, facing, ASHLAR, BANDED, CUT, CLAD, METAL, PAVED, PLASTER, ROOF } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import { line } from './letters.mjs?v=5'
import * as K from './orielTowerCore.mjs?v=1'

const { HALF, DEEP, STEP, PLINTH, BAND, FLOORS, WIN, SHOULDER, CORNICE, INSET, ARCHES, ARCH, PORTAL, MIDDLE, DOOR, ORIEL, STRIPS, STRIP, BALCONY, PIERS, SUNK, SIDE, FIELD, ARCHED, HOOD, LOWER, floor, sill } = K
const STONE = 0xe1c7a3, TRIM = 0xe9d4ae, PINK = 0xd8b59c, GRANITE = 0x7d574b, DARK = 0x574643, TILE = 0x7c302b, FRAME = 0x3f2f2a, IRON = 0x24221f, BLUE = 0x1857b8, LOW = -2
const OUT = [0, 0, 1], UP = [0, 1, 0], PI = Math.PI, chance = i => { const v = Math.sin(i * 12.9898 + 7.3) * 43758.5453; return v - Math.floor(v) }, rows = (a, b = FLOORS) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const along = (p, q) => ({ m: facing(p[0], 0, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), l: Math.hypot(q[0] - p[0], q[1] - p[1]) })

export function orielTower(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 190, name: 'oriel-tower', glass: { tint: 0x55656f, warm: 0.45 }, px: 4096 })
}

// a guess: the granite storey is washed from under its cornice, the walls faintly from the ledge over it
function flood(x, y, z, n) {
	if (n.y > 0.8 && y > CORNICE[1]) return null; if (z < -DEEP + 0.5) return [0.015, 0.013, 0.01]
	if (y < BAND[1]) { const k = z > -0.6 ? 0.06 + 0.3 * Math.max(0, y / BAND[0]) ** 2 : 0.05; return [k, 0.74 * k, 0.45 * k] }
	const k = 0.03 + 0.26 * Math.max(0, 1 - (y - BAND[1]) / 11) ** 2 + 0.14 * Math.max(0, 1 - Math.abs(y - CORNICE[0]) / 5) ** 2; return [k, 0.8 * k, 0.52 * k]
}

function draw(G) {
	G.lit(flood); const fine = G.fine, N = fine ? 12 : 5
	const ball = (x, y, z, a, b, c, r = 0) => G.geo(new THREE.SphereGeometry(1, 6, 4).scale(a, b, c).rotateZ(r).translate(x, y, z)), ringAt = (x, y, z, r, t, k = 16) => G.geo(new THREE.TorusGeometry(r, t, 5, fine ? k : 8).translate(x, y, z))
	const arcAt = (c, h, s, i, n = N) => { const a = PI - PI * i / n; return [c + Math.cos(a) * h, s + Math.sin(a) * h, Math.cos(a), Math.sin(a)] }
	// what stands over the springing line s of round-headed openings at C: wall up to y1, and the arches' undersides
	const heads = (x0, x1, y1, C, h, s, deep) => {
		const E = [x0, ...C.flatMap(c => [c - h, c + h]), x1]; for (let i = 0; i < E.length; i += 2) if (E[i + 1] > E[i] + 1e-3) G.face([E[i], s, 0], [E[i + 1], s, 0], [E[i + 1], y1, 0], [E[i], y1, 0], 3)
		for (const c of C) for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1); G.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], y1, 0], [a[0], y1, 0], OUT); G.quad([a[0], a[1], -deep], [b[0], b[1], -deep], [b[0], b[1], 0], [a[0], a[1], 0], [-a[2], -a[3], 0], [-b[2], -b[3], 0], [-b[2], -b[3], 0], [-a[2], -a[3], 0]) }
	}
	const jambs = (c, h, foot, s, deep) => { G.quad([c - h, foot, -deep], [c - h, foot, 0], [c - h, s, 0], [c - h, s, -deep], [1, 0, 0]); G.quad([c + h, foot, 0], [c + h, foot, -deep], [c + h, s, -deep], [c + h, s, 0], [-1, 0, 0]); G.quad([c - h, foot, 0], [c + h, foot, 0], [c + h, foot, -deep], [c - h, foot, -deep], UP) }
	const arched = (x0, x1, y0, y1, C, h, foot, s, deep) => { G.wall(x0, x1, y0, s, C.map(c => [c - h, c + h, foot, s + 1]), 0.001, 3); heads(x0, x1, y1, C, h, s, deep); for (const c of C) jambs(c, h, foot, s, deep) }
	const halfMoon = (c, h, s, z, o) => { for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1); G.pane([a[0], s, z], [b[0], s, z], [b[0], b[1] + 1e-3, z], [a[0], a[1] + 1e-3, z], { ...o, at: [a[0] - c + h, 0.3] }) } }
	const hood = (c, r, s, w, d) => { for (let i = 0; i < N; i++) { const a = arcAt(c, r, s, i), b = arcAt(c, r, s, i + 1), e = arcAt(c, r + w, s, i), f = arcAt(c, r + w, s, i + 1), n = (q, k) => [q[2] * k, q[3] * k, 0], at = (q, z) => [q[0], q[1], z]; G.quad(at(a, d), at(b, d), at(f, d), at(e, d), OUT); G.quad(at(e, 0), at(f, 0), at(f, d), at(e, d), n(e, 1), n(f, 1), n(f, 1), n(e, 1)); G.quad(at(a, 0), at(b, 0), at(b, d), at(a, d), n(a, -1), n(b, -1), n(b, -1), n(a, -1)) } }
	const bars = z => (p, q, w = 0.07) => G.strut([p[0], p[1], z], [q[0], q[1], z], w, 0.07, OUT)
	// a dark window of three lights, the outer ones with a bar high up
	const light = (c, h, y0, y1, z, seed, { door = false } = {}) => {
		G.pane([c - h, y0, z], [c + h, y0, z], [c + h, y1, z], [c - h, y1, z], { size: [2 * h, y1 - y0], seed, veil: 0.6 }); if (!fine) return; G.as(METAL, FRAME); const b = bars(z)
		for (const x of [c - h + 0.04, c + h - 0.04]) b([x, y0], [x, y1], 0.08); for (const y of [y0 + 0.04, y1 - 0.04]) b([c - h, y], [c + h, y], 0.08); const i = h * 0.52; for (const s of [-1, 1]) b([c + s * i, y0], [c + s * i, y1]); if (door) b([c - h, y1 - 0.6], [c + h, y1 - 0.6]); else for (const s of [-1, 1]) b([c + s * i, y1 - 0.55], [c + s * h, y1 - 0.55])
	}
	// a wrought rail through the points S [x, z]
	const wrought = (S, y0, y1, rich = true) => { G.as(METAL, IRON); for (let i = 1; i < S.length; i++) { const { m, l } = along(S[i - 1], S[i]); G.at(m, () => {
		for (const y of [y0 + 0.08, y1]) G.strut([0, y, 0], [l, y, 0], y === y1 ? 0.06 : 0.035, 0.05, OUT); const n = Math.max(1, Math.round(l / (fine ? 0.17 : 0.7))); for (let k = 0; k <= n; k++) G.strut([l * k / n, y0, 0], [l * k / n, y1, 0], 0.022, 0.022, OUT)
		if (fine && rich && l > 0.7) { const q = Math.max(1, Math.round(l / 0.6)); for (let k = 0; k < q; k++) { const x = (k + 0.5) * l / q; ringAt(x, (y0 + y1) / 2, 0.02, 0.15, 0.016, 8); ringAt(x, y1 - 0.14, 0.02, 0.07, 0.013, 6) } }
	}) } }
	// a balcony on the present wall: a bowed stone slab, an iron rail between stone posts with balls; plain: a straight one, no posts
	const balcony = (c, y, h, d, plain = false) => {
		const P = plain ? [[c - h, 0], [c - h, d], [c + h, d], [c + h, 0]] : [[c - h - 0.2, 0], [c - h - 0.2, d * 0.5], [c - h * 0.72, d * 0.62], [c - h * 0.36, d * 0.94], [c, d], [c + h * 0.36, d * 0.94], [c + h * 0.72, d * 0.62], [c + h + 0.2, d * 0.5], [c + h + 0.2, 0]]
		const S = !fine && !plain ? [P[0], P[1], [c, d], P[7], P[8]] : P; G.as(CUT, TRIM); for (const [t, n] of [[y, 1], [y - 0.36, -1]]) for (let i = 1; i < S.length; i++) G.quad([S[i - 1][0], t, S[i - 1][1]], [S[i][0], t, S[i][1]], [S[i][0], t, 0], [S[i - 1][0], t, 0], [0, n, 0])
		G.mould(S, y - 0.36, [[-0.16, 0], [-0.1, 0.1], [-0.02, 0.16], [0, 0.22], [0, 0.36]], { closed: false, caps: false }); const rail = y + 0.95
		if (plain) { wrought(S.map(([x, z]) => [x + Math.sign(c - x) * 0.05, Math.max(0.02, z - 0.06)]), y, rail); return }
		const e = c - h - 0.08, f = c + h + 0.08; for (const x of [e, f]) { G.as(CUT, TRIM); G.box(x - 0.1, x + 0.1, y, rail - 0.08, 0, d * 0.48, 'b'); G.box(x - 0.14, x + 0.14, rail - 0.08, rail, 0, d * 0.52); if (fine) ball(x, rail + 0.13, d * 0.38, 0.13, 0.15, 0.13) }
		wrought([[e + 0.1, d * 0.5], ...S.slice(2, -2).map(([x, z]) => [x, z - 0.06]), [f - 0.1, d * 0.5]], y, rail - 0.05)
	}
	const sign = (t, c, y, h, z, hex) => { if (!fine) return; G.as(METAL, hex); const { strokes, w } = line(t); for (const [a, b, d, e] of strokes) G.strut([c + (a - w / 2) * h, y + b * h, z], [c + (d - w / 2) * h, y + e * h, z], h * 0.17, 0.03, OUT) }

	// ---------- the granite storey ----------
	// one arched bank window: three lights, five rows, a fan over them round a small half moon; a moulded surround with a leaf for a keystone
	const bank = (c, seed, board) => {
		const { half: h, foot, spring: s } = ARCH, z = -0.34, size = [2 * h, s - foot]; G.pane([c - h, foot, z], [c + h, foot, z], [c + h, s, z], [c - h, s, z], { size, seed, veil: 0.3, light: 1.6 }); halfMoon(c, h, s, z, { size, seed, veil: 0 })
		G.as(CUT, GRANITE); hood(c, h, s, 0.36, 0.12); for (const k of [-1, 1]) G.box(c + k * (h + 0.18) - 0.18, c + k * (h + 0.18) + 0.18, PLINTH, s, 0, 0.12, 'kb')
		if (fine) { hood(c, h + 0.24, s, 0.12, 0.2); for (const k of [-1, 1]) G.box(c + k * (h + 0.3) - 0.06, c + k * (h + 0.3) + 0.06, PLINTH, s, 0, 0.2, 'kb'); G.as(METAL, 0x7a4038); const b = bars(z); for (const x of [-1, -0.34, 0.34, 1]) b([c + x * (h - 0.03), foot], [c + x * (h - 0.03), s], 0.07); for (let j = 0; j < 6; j++) b([c - h, foot + (s - foot) * j / 5], [c + h, foot + (s - foot) * j / 5]); for (let i = 0; i < N; i++) { b(arcAt(c, h - 0.03, s, i), arcAt(c, h - 0.03, s, i + 1)); b(arcAt(c, h * 0.42, s, i), arcAt(c, h * 0.42, s, i + 1), 0.09) } for (const i of [1, 2, 3, 4]) b(arcAt(c, h * 0.42, s, i, 5), arcAt(c, h, s, i, 5)) }
		const k = s + h; G.as(CUT, 0x9a8f86); G.box(c - 0.17, c + 0.17, k + 0.02, BAND[0] + 0.02, 0, 0.3, 'kt'); if (fine) { ball(c, k + 0.3, 0.3, 0.17, 0.2, 0.1); ball(c, k + 0.62, 0.3, 0.2, 0.12, 0.12); for (const s of [-1, 1]) ball(c + s * 0.12, k + 0.14, 0.28, 0.07, 0.14, 0.08, s * 0.4) }
		if (board) { G.as(METAL, BLUE); G.box(c - h + 0.02, c + h - 0.02, 4.2, 4.85, z + 0.08, z + 0.2, 'k'); sign('ABB', c, 4.35, 0.36, z + 0.2, 0xf2f4f7) }
	}
	// a fluted column on a tall foot; its capital has scrolls (the middle portal) or leaves
	const column = (x, z, leaves) => {
		const r = 0.36, f = 2.05, t = BAND[0] - 0.55, y0 = f + 0.34; G.as(CUT, GRANITE); G.turn(x, z, fine ? [[r * 1.4, f], [r * 1.45, f + 0.12], [r * 1.18, f + 0.2], [r * 1.24, f + 0.28], [r * 1.02, y0]] : [[r * 1.3, f], [r, y0]], 20)
		if (fine) { const k = 20, at = (a, y, e) => { const q = (r * (1 - 0.13 * (y - y0) / (t - y0))) * (e ? 1 : 0.89); return [x + Math.cos(a) * q, y, z + Math.sin(a) * q] }; for (let i = 0; i < k * 2; i++) { const a = i * PI / k, b = (i + 1) * PI / k, m = (a + b) / 2; G.quad(at(a, y0, i % 2), at(b, y0, (i + 1) % 2), at(b, t, (i + 1) % 2), at(a, t, i % 2), [Math.cos(m - (i % 2 ? -0.5 : 0.5)), 0, Math.sin(m - (i % 2 ? -0.5 : 0.5))]) } } else G.turn(x, z, [[r, y0], [r * 0.87, t]], 20)
		G.turn(x, z, [[r * 0.95, t], [r * 0.98, t + 0.05], [r * 0.85, t + 0.08], [r * 1.25, t + 0.42]], 16); G.box(x - r * 1.35, x + r * 1.35, t + 0.42, t + 0.56, z - r * 1.35, z + r * 1.35); if (!fine) return
		if (leaves) { for (let i = 0; i < 8; i++) { const a = i * PI / 4; for (const [q, y, s] of [[1.02, 0.17, 0.11], [1.2, 0.36, 0.1]]) ball(x + Math.cos(a + (s < 0.11 ? PI / 8 : 0)) * r * q, t + y, z + Math.sin(a + (s < 0.11 ? PI / 8 : 0)) * r * q, s * 0.8, s * 1.2, s * 0.8) } } else for (const s of [-1, 1]) for (const k of [-1, 1]) { ringAt(x + s * r * 1.1, t + 0.27, z + k * r * 1.05, 0.1, 0.045, 10); ball(x + s * r * 1.1, t + 0.27, z + k * r * 1.05, 0.06, 0.06, 0.05) }
	}
	const portal = ({ at: c, half, out, cols }, board) => {
		const d = DOOR, { half: h } = d; G.as(CUT, GRANITE); const X = cols.length > 1 ? [cols[0] - 0.52, cols[1] + 0.52] : [cols[0] - 0.55, cols[0] + 0.55]
		for (const s of [-1, 1]) { const a = s > 0 ? c + X[0] : c - X[1], b = s > 0 ? c + X[1] : c - X[0]; G.box(a, b, LOW, 1.86, 0, out - 0.02, 'kb'); G.box(a - 0.08, b + 0.08, LOW, 0.75, 0, out + 0.08, 'kb'); G.box(a - 0.1, b + 0.1, 1.86, 2.05, 0, out + 0.08, 'k'); for (const x of cols) { G.as(CUT, GRANITE); G.box(c + s * x - 0.36, c + s * x + 0.36, 2.05, BAND[0], 0, 0.14, 'kb'); column(c + s * x, out - 0.46, cols.length === 1) } }
		// the door: two dark leaves, a board over them, pilasters, a gable, a round window with a wedge under it
		G.as(METAL, FRAME); G.box(c - h, c + h, PLINTH, d.top, -0.34, -0.28, 'kb'); for (const s of [-1, 1]) G.pane([c + s * 0.48 - 0.34, PLINTH + 0.3, -0.26], [c + s * 0.48 + 0.34, PLINTH + 0.3, -0.26], [c + s * 0.48 + 0.34, d.top - 0.12, -0.26], [c + s * 0.48 - 0.34, d.top - 0.12, -0.26], { size: [0.68, 1.7], seed: chance(c + s), veil: 0, light: 1.5 })
		G.as(METAL, board ? BLUE : 0x6d6a66); G.box(c - h, c + h, d.top, d.sign, -0.34, -0.14, 'kb'); if (board) sign('ABB', c, d.top + 0.28, 0.42, -0.14, 0xf2f4f7)
		G.as(CUT, GRANITE); for (const s of [-1, 1]) { G.box(c + s * (h + 0.19) - 0.19, c + s * (h + 0.19) + 0.19, PLINTH, d.sign, 0, 0.2, 'kb'); if (fine) G.box(c + s * (h + 0.19) - 0.23, c + s * (h + 0.19) + 0.23, d.sign - 0.22, d.sign - 0.08, 0, 0.26, 'k') }
		const w = h + 0.62, [g0, g1] = d.gable; G.box(c - h - 0.42, c + h + 0.42, d.sign, g0 - 0.12, 0, 0.24, 'k'); G.box(c - w, c + w, g0 - 0.12, g0 + 0.04, 0, 0.44, 'k'); G.tri([c - w, g0, 0.2], [c + w, g0, 0.2], [c, g1, 0.2], OUT); for (const s of [-1, 1]) G.strut([c + s * w, g0 + 0.08, 0], [c, g1 + 0.06, 0], 0.17, 0.44, OUT)
		ringAt(c, d.eye, 0.04, 0.6, 0.12, 22); if (fine) { ringAt(c, d.eye, 0.1, 0.5, 0.05, 22); G.box(c - 0.13, c + 0.13, g1 + 0.1, d.eye - 0.42, 0, 0.26, 'k'); G.box(c - 0.2, c + 0.2, d.eye - 0.62, d.eye - 0.42, 0, 0.3, 'k') } G.pane(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c + a * 0.4, d.eye + b * 0.4, 0.03]), { size: [0.8, 0.8], seed: 0.3, veil: 0 }); G.as(METAL, 0x2b2c30); G.geo(new THREE.CircleGeometry(0.58, fine ? 20 : 8).translate(c, d.eye, 0.02))
	}
	{ const C = [...ARCHES.map(c => -c).reverse(), ...ARCHES], D = [-PORTAL.at, 0, PORTAL.at], { half: h, foot, spring: s } = ARCH; G.as(BANDED, PINK)
		G.wall(-HALF, HALF, LOW, s, [...C.map(c => [c - h, c + h, foot, s + 1]), ...D.map(c => [c - DOOR.half, c + DOOR.half, PLINTH, DOOR.sign])], 0.35, 3); heads(-HALF, HALF, BAND[0] + 0.1, C, h, s, 0.35); for (const c of C) jambs(c, h, foot, s, 0.35)
		C.forEach((c, i) => bank(c, chance(i + 3), c > 5 && c < 11)); portal(MIDDLE, true); portal({ ...PORTAL, at: -PORTAL.at }, false); portal(PORTAL, false) }
	// carried along the front with the portals' breaks: the plinth, the entablature, the terrace on it with its rail
	const breaks = d => { const P = [[-HALF, 0]]; for (const q of [{ ...PORTAL, at: -PORTAL.at }, MIDDLE, PORTAL]) P.push([q.at - q.half, 0], [q.at - q.half, q.out], [q.at + q.half, q.out], [q.at + q.half, 0]); P.push([HALF, 0]); return P.map(([x, z]) => [x, z + d]) }, open = { closed: false }, F = breaks(0)
	G.as(CUT, GRANITE); G.box(-HALF, HALF, LOW, PLINTH, 0, 0.42, 'kb'); for (const S of [[[HALF, 0.42], [HALF, -3]], [[-HALF, -3], [-HALF, 0.42]]]) G.mould(S, LOW, [[0.06, 0], [0.06, -LOW + 0.5], [0, -LOW + 0.56]], open)
	const ENT = [[0, 0], [0.06, 0], [0.06, 0.16], [0.1, 0.18], [0.1, 0.42], [0.18, 0.48], [0.26, 0.58], [0.5, 0.64], [0.54, 0.74], [0.6, 0.85], [-0.2, 0.9]]
	G.mould([[-HALF, -3], ...F, [HALF, -3]], BAND[0], ENT, open); for (const q of [{ ...PORTAL, at: -PORTAL.at }, MIDDLE, PORTAL]) { G.face([q.at - q.half, BAND[0], 0], [q.at + q.half, BAND[0], 0], [q.at + q.half, BAND[0], q.out], [q.at - q.half, BAND[0], q.out]); G.as(PAVED, 0xb9a48c); G.box(q.at - q.half, q.at + q.half, BAND[1] - 0.1, BAND[1] + 0.02, 0, q.out, 'kb'); G.as(CUT, GRANITE) }
	{ const R = F.map(([x, z]) => [Math.max(-HALF + 0.1, Math.min(HALF - 0.1, x)), z + 0.22]); wrought([[-HALF + 0.1, -0.1], ...R, [HALF - 0.1, -0.1]], BAND[1], BAND[1] + 1.05, false); G.as(CUT, GRANITE); if (fine) for (const [x, z] of R) G.box(x - 0.09, x + 0.09, BAND[1], BAND[1] + 1.12, z - 0.09, z + 0.09, 'b') }

	// ---------- the street front over it ----------
	const top = CORNICE[0] + 0.1, edge = ORIEL.at - ORIEL.back // the beige wall ends where the loggia strip beside the oriel begins
	for (const s of [-1, 1]) {
		const X = (a, b) => s > 0 ? [a, b] : [-b, -a], seed = s > 0 ? 300 : 500
		// two strips of loggias in tall arches; the outer one ends at the shoulder, a balcony bay stands back over it
		STRIPS.forEach((c0, j) => {
			const c = s * c0, h = STRIP.half, [x0, x1] = j ? X(ORIEL.at + ORIEL.back - 0.6, HALF) : X(c0 - h - 0.55, edge + 0.6), y0 = BAND[1] - 0.1; G.as(ASHLAR, STONE); arched(x0, x1, y0, SHOULDER, [c], h, BAND[1], STRIP.spring, 1.35)
			G.as(CUT, TRIM); hood(c, h, STRIP.spring, 0.3, 0.14); for (const k of [-1, 1]) G.box(c + k * (h + 0.15) - 0.15, c + k * (h + 0.15) + 0.15, BAND[1], STRIP.spring, 0, 0.1, 'kb'); if (fine) for (const k of [-1, 1]) G.box(c + k * (h + 0.16) - 0.24, c + k * (h + 0.16) + 0.24, STRIP.spring - 0.25, STRIP.spring + 0.05, 0, 0.24, 'k')
			for (const r of rows(1, ARCHED)) { const y = floor(r), t = r < ARCHED ? floor(r + 1) - 0.45 : STRIP.spring; light(c, h, y + 0.02, t, -1.3, chance(seed + r * 3 + j), { door: true }); if (r === ARCHED) halfMoon(c, h, t, -1.3, { size: [2 * h, h], seed: 0.4, veil: 0 }); if (r === 1) continue; G.as(CUT, TRIM); G.box(c - h, c + h, y - 0.45, y, -1.35, -0.06, 'klr'); wrought([[c - h, -0.14], [c + h, -0.14]], y, y + 0.95) }
			// over the shoulder
			const z = j ? -STEP : 0; G.at(T(0, 0, z), () => { G.as(ASHLAR, STONE); const H = rows(8).map(r => [c - 1.1, c + 1.1, floor(r) + 0.05, sill(r) + WIN]); G.wall(x0, x1, SHOULDER - 0.1, top, H, 0.3, 3); for (const r of rows(8)) { light(c, 1.1, floor(r) + 0.05, sill(r) + WIN, -0.26, chance(seed + r * 5 + j + 40), { door: true }); if (r > 8 || !j) balcony(c, floor(r) + 0.02, 1.35, 0.9, true) } })
			if (j) { G.as(CUT, TRIM); G.box(x0, x1, SHOULDER - 0.02, SHOULDER + 0.14, -STEP - 0.1, 0.16, 'k'); G.as(ASHLAR, STONE); { const e = s > 0 ? x0 : x1; G.quad([e, SHOULDER, -STEP], [e, SHOULDER, 0], [e, top, 0], [e, top, -STEP], [s, 0, 0]) } wrought([[c - h, 0.02], [c + h, 0.02]], SHOULDER + 0.14, SHOULDER + 1) }
		})
		// the beige wall with its one row of balconies, a little sunk between the strips and the granite piers
		{ const [x0, x1] = X(PIERS[1], STRIPS[0] - STRIP.half - 0.55), c = s * BALCONY, h = 0.95; G.at(T(0, 0, SUNK), () => { G.as(ASHLAR, STONE); G.wall(x0, x1, BAND[1] - 0.1, top, rows(1).map(r => [c - h, c + h, r > 1 ? floor(r) + 0.05 : sill(r), sill(r) + WIN]), 0.3, 3)
			for (const r of rows(1)) { light(c, h, r > 1 ? floor(r) + 0.05 : sill(r), sill(r) + WIN, -0.26, chance(seed + r * 7 + 90), { door: r > 1 }); if (r > 1) balcony(c, floor(r) + 0.02, 1.15, 0.85); if (fine) { G.as(CUT, TRIM); G.frame(c - h, c + h, r > 1 ? floor(r) + 0.05 : sill(r), sill(r) + WIN, [[0.02, 0], [0.02, 0.05], [0.16, 0.07], [0.18, 0]]) } } })
			const e = s * (STRIPS[0] - STRIP.half - 0.55); G.as(ASHLAR, STONE); const q = s > 0 ? [SUNK, 0] : [0, SUNK]; G.face([e, BAND[1] - 0.1, q[0]], [e, BAND[1] - 0.1, q[1]], [e, top, q[1]], [e, top, q[0]]) }
		// between the granite piers: loggias
		{ const c = s * PIERS[1] / 2, h = PIERS[1] / 2 - 0.3; for (const r of rows(1)) { const y = floor(r), t = floor(r + 1) - 0.4; light(c, h, y + 0.02, t, -1.5, chance(seed + r * 11 + 130), { door: true }); G.as(CUT, TRIM); G.box(c - h - 0.05, c + h + 0.05, t, t + 0.4, -1.55, -0.35, 'klr'); G.as(PLASTER, STONE); for (const k of [-1, 1]) { const x = c + k * (h + 0.02), q = k > 0 ? [-0.3, -1.55] : [-1.55, -0.3]; G.face([x, y, q[k > 0 ? 0 : 0]], [x, y, q[1]], [x, t, q[1]], [x, t, q[0]]) } wrought([[c - h, -0.45], [c + h, -0.45]], y, y + 0.95) } }
	}
	for (const x of [-PIERS[1], 0, PIERS[1]]) { G.as(CLAD, GRANITE); G.box(x - 0.36, x + 0.36, BAND[1], CORNICE[0] - 0.4, -1.5, 0, 'kb'); if (fine) { G.as(CUT, GRANITE); G.box(x - 0.16, x + 0.16, BAND[1], CORNICE[0] - 0.4, 0, 0.1, 'kb') } }

	// ---------- the two oriels: five dark sides with glass between granite posts, hung over the portals ----------
	for (const s of [-1, 1]) G.at(T(s * ORIEL.at, 0, 0), () => {
		const { back: b, front: f, out: d, foot: [y0, y1], top: t } = ORIEL, S = [[-b, 0], [-f, d], [f, d], [b, 0]], scale = k => S.map(([x, z]) => [x * k, z * k]), lo = scale(0.3); G.as(ASHLAR, STONE); G.face([-b, BAND[1] - 0.1, -0.01], [b, BAND[1] - 0.1, -0.01], [b, y1, -0.01], [-b, y1, -0.01], 3)
		G.as(CUT, DARK); const mid = scale(0.72), ym = y0 + (y1 - y0) * 0.45; for (const [A, ya, B, yb] of [[lo, y0, mid, ym], [mid, ym, S, y1 - 0.5]]) for (let i = 1; i < 4; i++) { const p = A[i - 1], q = A[i], u = B[i], v = B[i - 1], n = new THREE.Vector3(-(u[1] - v[1]), -1, u[0] - v[0]).normalize(); G.quad([p[0], ya, p[1]], [q[0], ya, q[1]], [u[0], yb, u[1]], [v[0], yb, v[1]], [n.x, n.y, n.z]) } G.face([lo[0][0], y0, 0], [lo[3][0], y0, 0], [lo[2][0], y0, lo[2][1]], [lo[1][0], y0, lo[1][1]])
		G.mould(S, y1 - 0.5, [[0, 0], [0.12, 0.05], [0.16, 0.2], [0.1, 0.34], [0.14, 0.44], [0, 0.5]], open)
		for (let i = 1; i < 4; i++) { const { m, l } = along(S[i - 1], S[i]); G.at(m, () => {
			const e = i === 2 ? 0.2 : 0.34, n = i === 2 ? 1 : 2, w = (l - 2 * e - (n - 1) * 0.3) / n, H = rows(2).flatMap(r => Array.from({ length: n }, (_, k) => [e + k * (w + 0.3), e + k * (w + 0.3) + w, floor(r) + 0.55, floor(r + 1) - 0.25])); G.as(CLAD, DARK); G.wall(0, l, y1 - 0.02, t, H, 0.14, 3)
			H.forEach(([a, c, y, u], k) => { G.pane([a, y, -0.12], [c, y, -0.12], [c, u, -0.12], [a, u, -0.12], { size: [c - a, u - y], seed: chance(k + i * 70 + s * 9), veil: 0.35 }); if (fine) { G.as(METAL, FRAME); const q = bars(-0.12); q([a, y + 1.5], [c, y + 1.5], 0.08); for (const x of [a + 0.03, c - 0.03]) q([x, y], [x, u], 0.06) } })
			if (fine) { G.as(CUT, DARK); for (const x of [0.07, l - 0.07]) G.box(x - 0.1, x + 0.1, y1, t, 0, 0.07, 'ktb') }
		}) }
		G.as(CUT, DARK); G.mould(S, t, [[0, 0], [0.14, 0.04], [0.16, 0.5], [0.3, 0.62], [0.6, 0.95], [0.75, 1.05], [0.78, 1.45], [0.9, 1.6], [0.9, 1.95], [-0.3, 2.1]], open); G.face([S[0][0], t + 2.08, -2], [S[0][0], t + 2.08, 0.1], [S[1][0], t + 2.08, d], [S[1][0], t + 2.08, -2]); G.face([-f, t + 2.08, -2], [-f, t + 2.08, d], [f, t + 2.08, d], [f, t + 2.08, -2]); G.face([f, t + 2.08, -2], [f, t + 2.08, d], [b, t + 2.08, 0.1], [b, t + 2.08, -2])
	})

	// ---------- the two side fronts, alike: u runs from the street corner to the back ----------
	const side = s => {
		const { m, l } = s > 0 ? along([HALF, 0], [HALF, -DEEP]) : along([-HALF, -DEEP], [-HALF, 0]), U = u => s > 0 ? u : l - u, span = (a, b) => s > 0 ? [a, b] : [l - b, l - a], seed = s > 0 ? 700 : 900
		G.at(m, () => {
			const [L, M, R] = SIDE, tall = [L, R], low = SIDE.map(([c, h]) => [U(c) - h, U(c) + h, ...LOWER]); G.as(BANDED, PINK); G.wall(...span(0, 3), LOW, BAND[0] + 0.1, [], 0.3, 3); G.as(ASHLAR, STONE); G.wall(...span(3, l), LOW, BAND[1], low, 0.3, 3); for (const [a, b, y0, y1] of low) light((a + b) / 2, (b - a) / 2, y0, y1, -0.26, chance(a + seed))
			if (fine) { G.as(CUT, TRIM); for (const [a, b, y0, y1] of low) { G.frame(a, b, y0, y1, [[0.02, 0], [0.02, 0.05], [0.2, 0.08], [0.24, 0]]); G.box(a - 0.3, b + 0.3, y0 - 0.22, y0 - 0.06, 0, 0.14, 'k') } }
			// walls: up to the shoulder the whole depth, over it from STEP back
			const rect = [], head = ([c, h]) => { const y = sill(ARCHED) + 0.25, s = y + WIN - h - 0.25; return { y, s } }
			for (const [i, [c, h]] of SIDE.entries()) for (const r of rows(1)) { if (i !== 1 && r === ARCHED) continue; const open = i === 1 ? r > 1 : r > 8; rect.push([U(c) - h, U(c) + h, open ? floor(r) + 0.05 : sill(r), sill(r) + WIN, i, r]) }
			const upper = span(STEP, l), whole = span(0, l), A = head(L), lowR = rect.filter(q => q[5] < ARCHED), h7 = rect.filter(q => q[5] === ARCHED), up = rect.filter(q => q[5] > ARCHED)
			G.as(ASHLAR, STONE); G.wall(...whole, BAND[1] - 0.1, floor(ARCHED), lowR, 0.3, 3); G.wall(...upper, SHOULDER, top, up, 0.3, 3)
			{ // the storey with the two arched windows
				const e = [span(0, M[0] - M[1] - 1), span(M[0] - M[1] - 1, M[0] + M[1] + 1), span(M[0] + M[1] + 1, l)]; G.wall(...e[1], floor(ARCHED), SHOULDER, h7, 0.3, 3); for (const [q, w] of [[e[0], L], [e[2], R]]) { const g = head(w); arched(...q, floor(ARCHED), SHOULDER, [U(w[0])], w[1], g.y, g.s, 0.3) }
			}
			for (const [a, b, y0, y1, i, r] of rect) { const c = (a + b) / 2, h = (b - a) / 2, open = y0 < sill(r); light(c, h, y0, y1, -0.26, chance(seed + r * 13 + i * 5), { door: open }); if (open) balcony(c, floor(r) + 0.02, h + 0.35, i === 1 ? 0.95 : 0.9, i !== 1); if (fine && (i === 1 || r > 7)) { G.as(CUT, TRIM); G.frame(a, b, y0, y1, [[0.02, 0], [0.02, 0.04], [0.13, 0.05], [0.15, 0]]); if (!open) G.box(a - 0.1, b + 0.1, y0 - 0.14, y0, 0, 0.1, 'k') } }
			// the two tall fields: proud of the wall, a ledge on top, in each an arch over its row of windows with a carved panel under each
			for (const w of tall) {
				const c = U(w[0]), h = w[1], g = head(w), z = { size: [2 * h, WIN], seed: chance(seed + c), veil: 0.4 }; G.pane([c - h, g.y, -0.26], [c + h, g.y, -0.26], [c + h, g.s, -0.26], [c - h, g.s, -0.26], z); halfMoon(c, h, g.s, -0.26, z); if (fine) { G.as(METAL, FRAME); const b = bars(-0.26); for (const k of [-0.5, 0.5]) b([c + k * h, g.y], [c + k * h, g.s + h * 0.85]); b([c - h, g.y + 0.04], [c + h, g.y + 0.04]); for (let i = 0; i < N; i++) b(arcAt(c, h - 0.03, g.s, i), arcAt(c, h - 0.03, g.s, i + 1)) }
				G.as(ASHLAR, STONE); for (const k of [-1, 1]) { const a = k > 0 ? [c + h + 0.72, c + FIELD] : [c - FIELD, c - h - 0.72]; G.box(...a, BAND[1], HOOD - 0.1, 0, 0.16, 'kbt') } G.box(c - h - 0.72, c + h + 0.72, g.s + h + 0.62, HOOD - 0.1, 0, 0.16, 'klrt')
				G.as(CUT, TRIM); for (const k of [-1, 1]) { const x = c + k * (h + 0.4); G.box(x - 0.17, x + 0.17, BAND[1], g.s, 0, 0.12, 'kb'); G.box(x - 0.34, x + 0.34, g.s - 0.12, g.s + 0.06, 0, 0.34, 'k'); if (fine) G.box(x - 0.26, x + 0.26, g.s - 0.32, g.s - 0.2, 0, 0.24, 'k') } hood(c, h + 0.22, g.s + 0.06, 0.36, 0.16); if (fine) hood(c, h + 0.5, g.s + 0.06, 0.12, 0.26); G.box(c - FIELD - 0.16, c + FIELD + 0.16, HOOD - 0.1, HOOD + 0.06, 0, 0.3, 'k')
				if (fine) for (const r of rows(2, ARCHED)) { const y = sill(r) - 0.72; G.frame(c - h + 0.12, c + h - 0.12, y - 0.24, y + 0.24, [[0, 0], [0.02, 0.05], [0.07, 0.05], [0.09, 0]]); ringAt(c, y, 0.02, 0.2, 0.035, 14); for (const k of [-1, 1]) G.box(c + k * (h * 0.55) - h * 0.2, c + k * (h * 0.55) + h * 0.2, y - 0.1, y + 0.1, 0, 0.03, 'k'); G.box(c - h - 0.05, c + h + 0.05, sill(r) - 0.12, sill(r), 0, 0.12, 'k') }
			}
			G.as(CUT, TRIM); G.box(...span(2.9, l), BAND[1] - 0.45, BAND[1] - 0.18, 0, 0.16, 'k'); G.box(...span(2.9, l), BAND[1] - 0.18, BAND[1], 0, 0.3, 'k'); if (fine) { G.as(METAL, 0xd9dad6); for (const [u, r] of [[7.6, 9], [7.7, 11], [12.3, 7], [12.4, 9], [13.3, 10], [8.6, 10]]) G.box(U(u) - 0.4, U(u) + 0.4, floor(r) + 1.5, floor(r) + 2.05, 0.05, 0.38) }
		})
	}
	side(1); side(-1)

	// ---------- the back: rows of plain windows, the middle a little proud ----------
	G.at(along([HALF, -DEEP], [-HALF, -DEEP]).m, () => {
		const l = 2 * HALF, w = 11, part = (a, b, n, z, seed) => G.at(T(0, 0, z), () => { const H = []; for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * (b - a) / n, wide = i % 3 === 1; for (const r of rows(0)) H.push([c - (wide ? 0.45 : 0.75), c + (wide ? 0.45 : 0.75), sill(r), sill(r) + (wide ? 1.3 : WIN - 0.2)]) } G.as(ASHLAR, STONE); G.wall(a, b, LOW, top, H, 0.25, 3); H.forEach(([p, q, y, t], k) => { G.pane([p, y, -0.2], [q, y, -0.2], [q, t, -0.2], [p, t, -0.2], { size: [q - p, t - y], seed: chance(k + seed), veil: 0.5 }); if (!fine) return; G.as(METAL, FRAME); bars(-0.2)([(p + q) / 2, y], [(p + q) / 2, t], 0.06); G.as(CUT, TRIM); G.box(p - 0.1, q + 0.1, y - 0.12, y, 0, 0.1, 'k'); if (k % 7 === 3) { G.as(METAL, 0xd9dad6); G.box(q + 0.15, q + 0.95, y + 0.1, y + 0.65, 0.05, 0.38) } }) })
		part(0, w, 5, 0, 1100); part(w, l - w, 9, 0.5, 1300); part(l - w, l, 5, 0, 1500); G.as(ASHLAR, STONE); G.face([w, LOW, 0], [w, LOW, 0.5], [w, top, 0.5], [w, top, 0]); G.face([l - w, LOW, 0.5], [l - w, LOW, 0], [l - w, top, 0], [l - w, top, 0.5])
	})

	// ---------- the cornice, the red mansard with its dormers, the flat hipped roof on it ----------
	const q = STRIPS[0] - STRIP.half - 0.55, o0 = ORIEL.at - 2, o1 = ORIEL.at + 2, Q = [[0, 0], [0.1, 0.05], [0.14, 0.5], [0.26, 0.6], [0.3, 0.95], [0.62, 1.1], [0.72, 1.3], [0.86, 1.5], [0.86, 1.72], [-0.6, 1.86]]
	const e = ORIEL.at + ORIEL.back - 0.6; G.as(CUT, TRIM)
	G.mould([[-o0, -0.02], [-q, -0.02], [-q, SUNK], [-3.3, SUNK]], CORNICE[0], Q, open); G.mould([[3.3, SUNK], [q, SUNK], [q, -0.02], [o0, -0.02]], CORNICE[0], Q, open); G.mould([[o1, -0.02], [e, -0.02], [e, -STEP], [HALF, -STEP], [HALF, -DEEP], [-HALF, -DEEP], [-HALF, -STEP], [-e, -STEP], [-e, -0.02], [-o1, -0.02]], CORNICE[0], Q, open)
	G.as(CUT, DARK); G.mould([[-3.4, SUNK], [-3.4, 0.12], [3.4, 0.12], [3.4, SUNK]], CORNICE[0] - 0.4, [[0, 0], [0.1, 0.05], [0.14, 0.6], [0.3, 0.75], [0.5, 1.2], [0.62, 1.4], [0.64, 1.8], [0.72, 2], [0.72, 2.24], [-0.6, 2.36]], open); G.face([-3.4, CORNICE[0] - 0.4, -1.6], [3.4, CORNICE[0] - 0.4, -1.6], [3.4, CORNICE[0] - 0.4, 0.12], [-3.4, CORNICE[0] - 0.4, 0.12])
	const y0 = CORNICE[1], [y1, y2] = K.ROOF, x0 = HALF - 0.1, x1 = x0 - INSET, z0 = -STEP - 0.1, z1 = z0 - INSET, b0 = -DEEP + 0.1, b1 = b0 + INSET, t = y1 - y0, k = Math.hypot(t, INSET), ny = INSET / k, no = t / k
	G.as(CUT, TRIM); G.face([-x0, y0 + 0.02, 0.1], [x0, y0 + 0.02, 0.1], [x0, y0 + 0.02, z0 - 0.3], [-x0, y0 + 0.02, z0 - 0.3], 6)
	G.as(ROOF, TILE); G.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], [0, ny, no]); G.quad([x0, y0, b0], [-x0, y0, b0], [-x1, y1, b1], [x1, y1, b1], [0, ny, -no]); for (const s of [-1, 1]) G.quad([s * x0, y0, z0], [s * x0, y0, b0], [s * x1, y1, b1], [s * x1, y1, z1], [s * no, ny, 0])
	{ const r = (z1 + b1) / 2, h = (z1 - b1) / 2, X = x1 - h, n = Math.hypot(y2 - y1, h), a = h / n, b = (y2 - y1) / n; for (const s of [-1, 1]) { const z = r + s * h; G.quad([-x1, y1, z], [x1, y1, z], [X, y2, r], [-X, y2, r], [0, a, s * b]); G.tri(...(s > 0 ? [[x1, y1, z1], [x1, y1, b1], [X, y2, r]] : [[-x1, y1, b1], [-x1, y1, z1], [-X, y2, r]]), [s * b, a, 0]) } G.as(CUT, 0x4a2a28); G.mould([[-x1, b1], [-x1, z1], [x1, z1], [x1, b1]], y1 - 0.1, [[0, 0], [0.12, 0.04], [0.12, 0.2], [-0.1, 0.24]]); G.as(PLASTER, STONE); for (const [x, z] of [[-12, -8], [-5, -14], [6, -8.5], [13, -14]]) { G.box(x - 0.7, x + 0.7, y1, y2 + 1, z - 0.5, z + 0.5, 'b'); G.box(x - 0.85, x + 0.85, y2 + 1, y2 + 1.15, z - 0.65, z + 0.65) } }
	// on a slope seen from the front: a small stone dormer standing on the cornice, a slanting window over it; or an arched glass one
	const dormer = (c, seed) => { const w = 0.55, h = 1.35, y = y0 + 0.05; G.as(CUT, TRIM); G.box(c - w - 0.2, c - w, y, y + h, -1.2, 0.18, 'kb'); G.box(c + w, c + w + 0.2, y, y + h, -1.2, 0.18, 'kb'); G.box(c - w - 0.2, c + w + 0.2, y, y + 0.25, -0.4, 0.22, 'kb'); G.box(c - w - 0.32, c + w + 0.32, y + h, y + h + 0.2, -1.2, 0.34, 'k'); if (fine) { G.tri([c - w - 0.3, y + h + 0.2, 0.28], [c + w + 0.3, y + h + 0.2, 0.28], [c, y + h + 0.62, 0.28], OUT); for (const s of [-1, 1]) { G.strut([c + s * (w + 0.3), y + h + 0.24, 0.06], [c, y + h + 0.64, 0.06], 0.1, 0.3, OUT); ball(c + s * (w + 0.28), y + 0.35, 0.1, 0.12, 0.25, 0.1) } } G.pane([c - w, y + 0.25, -0.02], [c + w, y + 0.25, -0.02], [c + w, y + h, -0.02], [c - w, y + h, -0.02], { size: [1.1, 1.1], seed: chance(seed), veil: 0.4 })
		const at = (v, o) => [y0 + t * v + ny * o, -INSET * v + no * o], [a, za] = at(0.56, 0.08), [b, zb] = at(0.8, 0.08); G.pane([c - 0.4, a, za], [c + 0.4, a, za], [c + 0.4, b, zb], [c - 0.4, b, zb], { size: [0.8, 1.4], seed: chance(seed + 9), veil: 0.2 }); if (fine) { G.as(METAL, 0xd8d6d0); for (const x of [-0.44, 0.44]) G.strut([c + x, a - 0.05, za - 0.05], [c + x, b + 0.05, zb - 0.05], 0.08, 0.12, [0, ny, no]); for (const [p, r] of [[a, za], [b, zb]]) G.strut([c - 0.48, p, r - 0.05], [c + 0.48, p, r - 0.05], 0.08, 0.12, [0, ny, no]) } }
	const moon = (c, r, out) => G.at(T(c, 0, out), () => { const s = y0 + 0.25; G.as(CUT, TRIM); G.box(-r - 0.35, r + 0.35, y0, s, -0.3, 0.1, 'kb'); hood(0, r, s, 0.35, 0.14); for (let i = 0; i < N; i++) { const a = arcAt(0, r + 0.35, s, i), b = arcAt(0, r + 0.35, s, i + 1); G.as(CUT, TRIM); G.quad([a[0], a[1], -3.2], [b[0], b[1], -3.2], [b[0], b[1], 0.14], [a[0], a[1], 0.14], [a[2], a[3], 0], [b[2], b[3], 0], [b[2], b[3], 0], [a[2], a[3], 0]) } halfMoon(0, r, s, 0, { size: [2 * r, r], seed: chance(c), veil: 0.2 }); if (fine) { G.as(METAL, FRAME); const b = bars(0); for (const i of [1, 2, 3, 4]) b([0, s], arcAt(0, r, s, i, 5)); for (let i = 0; i < N; i++) b(arcAt(0, r * 0.45, s, i), arcAt(0, r * 0.45, s, i + 1)); b([-r, s + 0.04], [r, s + 0.04]) } })
	for (const s of [-1, 1]) { moon(s * ORIEL.at, 1.9, z0 + 0.5); moon(s * BALCONY, 1.3, z0 + 0.5) } G.at(T(0, 0, z0), () => { for (const [i, c] of [-20.3, -10.6, 0, 10.6, 20.3].entries()) dormer(c, i + 1600) })
	for (const s of [-1, 1]) { const { m, l } = s > 0 ? along([x0, 0], [x0, -DEEP]) : along([-x0, -DEEP], [-x0, 0]); G.at(m, () => { for (const [i, [c]] of SIDE.entries()) dormer(s > 0 ? c : l - c, i + 1700 + s) }) } G.at(along([x0, b0], [-x0, b0]).m, () => { for (let i = 0; i < 7; i++) dormer((i + 0.5) * 2 * x0 / 7, i + 1800) })

	// ---------- the pavement of red and dark slabs before the granite storey ----------
	{ const h = (x, z) => 0.05 - 0.0089 * (x + 10) - 0.083 * z, z1 = 6, a = [-HALF, HALF], P = (x, z) => [x, h(x, z), z]; G.as(PAVED, 0x927468); for (let i = 0; i < 8; i++) { const p = a[0] + i * HALF / 4, q = p + HALF / 4; G.quad(P(p, z1), P(q, z1), P(q, 0), P(p, 0), UP); G.quad([p, LOW, z1], [q, LOW, z1], P(q, z1), P(p, z1), OUT) } for (const s of [-1, 1]) G.quad([s * HALF, LOW, 0], [s * HALF, LOW, z1], P(s * HALF, z1), P(s * HALF, 0), [s, 0, 0]) // down to a kerb: the bare ground is drawn half a metre under the streets
		if (fine) for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { const c = -21.4 + i * 2.25 + (j ? 1.1 : 0), z = 2 + j * 2.3, r = 0.62; if (c + r > HALF) continue; const D = (x, z, e) => [x, h(x, z) + e, z]; G.as(PAVED, 0x57453f); G.quad(D(c - r, z + r, 0.006), D(c + r, z + r, 0.006), D(c + r, z - r, 0.006), D(c - r, z - r, 0.006), UP); G.as(PAVED, 0xc8a878); G.quad(D(c - r / 2, z, 0.012), D(c, z + r / 2, 0.012), D(c + r / 2, z, 0.012), D(c, z - r / 2, 0.012), UP) } }
}

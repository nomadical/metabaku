// Draws the house with the round loggias (measures and sources: loggiaHouseCore.mjs) with buildKit.mjs.
// Guesses: the side street's front and the stair alley's (drawn plainer than the avenue's), the court, the roof's slopes, the evening light.
import * as THREE from 'three'
import { baseOf } from './terrain.mjs?v=17'
import { raise, T, facing, ASHLAR, BANDED, CUT, METAL, PLASTER, PAVED, ROOF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import { line } from './letters.mjs?v=5'
import * as K from './loggiaHouseCore.mjs?v=1'

const { PLAN, SHORT, LONG, PITCH, BAYS, BAND, ENTAB, STRING, CORNICE, RAIL, SHOP, NOBLE, SECOND, THIRD, LOGGIA } = K
const STONE = 0xe8cfac, TRIM = 0xeed9ba, FOOT = 0xd2b994, FRAME = 0x4a3a30, WHITE = 0xe9e6de, IRON = 0x24221f, SHEET = 0x9a9d9c, YARD = 0xd2c09c, LOW = -2.4
const OUT = [0, 0, 1], UP = [0, 1, 0], PI = Math.PI, chance = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) }
const along = (p, q) => ({ m: facing(p[0], 0, p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), l: Math.hypot(q[0] - p[0], q[1] - p[1]) })

export function loggiaHouse(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const y = ground ? ground(...xz(...spec.level)) - baseOf(ground, spec.ring.map(p => proj(...p))) : 0 // below the outline's base too: the ground rises behind, the shops stand on the avenue
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 170, name: 'loggia-house', glass: { tint: 0x5b6468, warm: 0.4 }, px: 4096 })
}

// a guess: washed from the ledges, brightest just over each
function flood(x, y, z, n) {
	if (n.y > 0.8 && y > CORNICE[1]) return null; if (z < -11 || (n.z < -0.5 && z < -2)) return [0.02, 0.017, 0.012]
	let k = 0.05; for (const [f, h] of [[BAND[1], 3.6], [ENTAB[1], 3.2], [CORNICE[0] - 1.2, 2.2]]) { const t = y - f; if (t > -0.1 && t < h) k += 0.34 * (1 - Math.max(0, t) / h) ** 2 } return [k, 0.8 * k, 0.48 * k]
}

function draw(G) {
	G.lit(flood); const fine = G.fine, N = fine ? 12 : 5
	const ball = (x, y, z, a, b, c, r = 0) => G.geo(new THREE.SphereGeometry(1, 6, 4).scale(a, b, c).rotateZ(r).translate(x, y, z))
	const ringAt = (x, y, z, r, t, k = 14) => G.geo(new THREE.TorusGeometry(r, t, 5, k).translate(x, y, z))
	const arcAt = (c, h, s, i) => { const a = PI - PI * i / N; return [c + Math.cos(a) * h, s + Math.sin(a) * h, Math.cos(a), Math.sin(a)] }
	// a wall in the plane z = 0 with round-headed openings at C, all alike, their sides going back
	const arched = (x0, x1, y0, y1, C, h, foot, s, deep) => {
		G.wall(x0, x1, y0, s, C.map(c => [c - h, c + h, foot, s + 1]), 0.001, 3); const E = [x0, ...C.flatMap(c => [c - h, c + h]), x1]; for (let i = 0; i < E.length; i += 2) if (E[i + 1] > E[i] + 1e-3) G.face([E[i], s, 0], [E[i + 1], s, 0], [E[i + 1], y1, 0], [E[i], y1, 0], 3)
		for (const c of C) {
			for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1); G.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], y1, 0], [a[0], y1, 0], OUT); G.quad([a[0], a[1], -deep], [b[0], b[1], -deep], [b[0], b[1], 0], [a[0], a[1], 0], [-a[2], -a[3], 0], [-b[2], -b[3], 0], [-b[2], -b[3], 0], [-a[2], -a[3], 0]) }
			G.quad([c - h, foot, -deep], [c - h, foot, 0], [c - h, s, 0], [c - h, s, -deep], [1, 0, 0]); G.quad([c + h, foot, 0], [c + h, foot, -deep], [c + h, s, -deep], [c + h, s, 0], [-1, 0, 0]); G.quad([c - h, foot, 0], [c + h, foot, 0], [c + h, foot, -deep], [c - h, foot, -deep], UP)
		}
	}
	// a round-headed window: a pane, its frame, a bar across, one down the middle under it
	const sash = (c, h, foot, s, z, hex, seed) => {
		const o = { size: [2 * h, s + h - foot], seed, veil: 0.5 }; G.pane([c - h, foot, z], [c + h, foot, z], [c + h, s, z], [c - h, s, z], o)
		for (let i = 0; i < N; i++) { const a = arcAt(c, h, s, i), b = arcAt(c, h, s, i + 1); G.pane([a[0], s, z], [b[0], s, z], [b[0], b[1] + 1e-3, z], [a[0], a[1] + 1e-3, z], { ...o, at: [a[0] - c + h, s - foot] }) }
		if (!fine) return; G.as(METAL, hex); const bar = (p, q, w = 0.07) => G.strut([p[0], p[1], z], [q[0], q[1], z], w, 0.07, OUT); for (const x of [c - h + 0.03, c + h - 0.03]) bar([x, foot], [x, s]); bar([c - h, foot + 0.03], [c + h, foot + 0.03]); bar([c - h, s - 0.25], [c + h, s - 0.25], 0.08); bar([c, foot], [c, s - 0.25], 0.05); for (let i = 0; i < N; i++) bar(arcAt(c, h - 0.03, s, i), arcAt(c, h - 0.03, s, i + 1))
	}
	const hood = (c, r, s, w, d) => { for (let i = 0; i < N; i++) { const a = arcAt(c, r + w / 2, s, i), b = arcAt(c, r + w / 2, s, i + 1); G.strut([a[0], a[1], 0], [b[0], b[1], 0], w, d, OUT) } }
	const capital = (x, z, y0, y1, r) => { G.turn(x, z, [[r, y0], [r * 1.12, y0 + 0.05], [r * 0.98, y0 + 0.1], [r * 1.35, y1 - 0.14]], 14); G.box(x - r * 1.45, x + r * 1.45, y1 - 0.14, y1, z - r * 1.45, z + r * 1.45); if (fine) for (const s of [-1, 1]) for (const k of [-1, 1]) ball(x + s * r * 1.05, y1 - 0.24, z + k * r * 1.05, r * 0.34, r * 0.4, r * 0.34) }
	const column = (x, z, y0, y1, r) => { G.as(CUT, TRIM); G.box(x - r * 1.4, x + r * 1.4, y0, y0 + 0.16, z - r * 1.4, z + r * 1.4, 'b'); G.turn(x, z, fine ? [[r * 1.36, y0 + 0.16], [r * 1.36, y0 + 0.24], [r * 1.1, y0 + 0.3], [r, y0 + 0.38], [r, y0 + (y1 - y0) * 0.4], [r * 0.88, y1 - 0.6]] : [[r, y0 + 0.16], [r * 0.9, y1 - 0.6]], 18); capital(x, z, y1 - 0.6, y1, r * 0.9) }
	// a pilaster; carved: a stem with leaves up its middle
	const pilaster = (x, w, y0, y1, d, carved) => {
		G.as(CUT, TRIM); G.box(x - w / 2, x + w / 2, y0, y1, 0, d, 'k'); G.box(x - w / 2 - 0.06, x + w / 2 + 0.06, y0, y0 + 0.3, 0, d + 0.06, 'kb'); G.box(x - w / 2 - 0.08, x + w / 2 + 0.08, y1 - 0.16, y1, 0, d + 0.1, 'kt'); G.box(x - w / 2 - 0.03, x + w / 2 + 0.03, y1 - 0.62, y1 - 0.54, 0, d + 0.04, 'k'); if (!fine) return
		for (const s of [-1, 0, 1]) ball(x + s * w * 0.36, y1 - 0.32, d + 0.03, 0.09, 0.17, 0.07, s * -0.4)
		if (carved) { const a = y0 + 0.7, b = y1 - 1; for (let i = 0; i < 9; i++) { const y = a + (b - a) * i / 8, s = i % 2 ? 1 : -1; ball(x + s * 0.09, y, d, 0.12, 0.065, 0.06, s * 0.7); ball(x - s * 0.08, y + 0.13, d, 0.055, 0.055, 0.055) } ball(x, a - 0.15, d, 0.13, 0.13, 0.07) }
	}
	// a stone parapet of turned balusters from p to q, both [x, z]
	const balusters = (p, q, y0, y1, ends = true) => { const { m, l } = along(p, q); G.at(m, () => {
		G.as(CUT, TRIM); G.box(0, l, y0, y0 + 0.12, -0.13, 0.13, 'lrb'); G.box(-0.02, l + 0.02, y1 - 0.13, y1, -0.16, 0.16); if (ends) for (const x of [0.12, l - 0.12]) G.box(x - 0.14, x + 0.14, y0, y1 - 0.1, -0.14, 0.14, 'tb')
		if (!fine) { G.face([0, y0, 0.04], [l, y0, 0.04], [l, y1 - 0.1, 0.04], [0, y1 - 0.1, 0.04]); return } const a = ends ? 0.3 : 0.05, n = Math.max(1, Math.round((l - 2 * a) / 0.24)), h = y1 - y0 - 0.25
		for (let i = 0; i < n; i++) G.turn(a + (i + 0.5) * (l - 2 * a) / n, 0, [[0.05, 0], [0.085, h * 0.28], [0.04, h * 0.62], [0.065, h]], 6, y0 + 0.12)
	}) }
	const console_ = (x, y, h, d, w = 0.32) => { G.as(CUT, TRIM); G.box(x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.14, y, 0, d, 'kt'); const n = fine ? 6 : 2; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, f = t => d * 0.92 * (1 - t) ** 0.6 + 0.08; G.box(x - w / 2, x + w / 2, y - 0.14 - h * t1, y - 0.14 - h * t0, 0, f((t0 + t1) / 2), i === n - 1 ? 'kt' : 'k') } if (fine) for (const s of [-1, 1]) { ball(x + s * w / 2, y - 0.34, d * 0.62, 0.04, 0.16, 0.16); ball(x + s * w / 2, y - 0.1 - h * 0.85, 0.14, 0.04, 0.1, 0.1) } }
	// a wrought balcony rail through the points S [x, z]
	const wrought = (S, y0, y1) => { G.as(METAL, IRON); for (let i = 1; i < S.length; i++) { const { m, l } = along(S[i - 1], S[i]); G.at(m, () => {
		for (const y of [y0 + 0.06, y1]) G.strut([0, y, 0], [l, y, 0], y === y1 ? 0.06 : 0.035, 0.05, OUT); const n = Math.max(1, Math.round(l / (fine ? 0.15 : 0.6))); for (let k = 0; k <= n; k++) G.strut([l * k / n, y0, 0], [l * k / n, y1, 0], 0.02, 0.02, OUT)
		if (fine) { G.strut([0, y1 - 0.22, 0], [l, y1 - 0.22, 0], 0.025, 0.03, OUT); const q = Math.max(1, Math.round(l / 0.75)); for (let k = 0; k < q; k++) { const x = (k + 0.5) * l / q, y = (y0 + y1) / 2 - 0.05; ringAt(x, y, 0.03, 0.15, 0.018, 10); for (const s of [-1, 1]) ringAt(x + s * 0.2, y - 0.17, 0.03, 0.08, 0.015, 8); ball(x, y, 0.04, 0.05, 0.05, 0.03) } }
	}) } }
	const sign = (t, c, y, h, z, hex) => { if (!fine) return; G.as(METAL, hex); const { strokes, w } = line(t); for (const [a, b, d, e] of strokes) G.strut([c + (a - w / 2) * h, y + b * h, z], [c + (d - w / 2) * h, y + e * h, z], h * 0.16, 0.03, OUT) }

	// ---------- one shop front: frame, dark sign board, awning; shop: 'b', 't', 'v' for whose it is, '' an ordinary window ----------
	const shopFront = (c, shop, h = SHOP.half) => {
		const { foot, top, sign: [s0, s1] } = SHOP, z = -0.3; G.pane([c - h, foot, z], [c + h, foot, z], [c + h, top, z], [c - h, top, z], { size: [2 * h, top - foot], seed: chance(c * 7), veil: shop ? 0 : 0.6, light: shop ? 2 : 1 }); G.as(METAL, shop === 'b' ? 0x6a4526 : FRAME)
		for (const x of [c - h + 0.04, c + h - 0.04]) G.box(x - 0.05, x + 0.05, foot, top, z, z + 0.1, 'k'); G.box(c - h, c + h, top - 0.1, top, z, z + 0.1, 'k'); G.box(c - h, c + h, foot, foot + 0.12, z, z + 0.1, 'k'); if (!fine) return
		G.as(CUT, TRIM); G.frame(c - h, c + h, foot, top, [[0.02, 0], [0.02, 0.06], [0.16, 0.09], [0.2, 0]]); G.box(c - h - 0.22, c + h + 0.22, s1 + 0.04, s1 + 0.2, 0, 0.2, 'k'); G.box(c - h - 0.12, c + h + 0.12, top + 0.22, s1 + 0.04, 0, 0.07, 'k'); G.as(CUT, FOOT); G.box(c - h - 0.1, c + h + 0.1, LOW, foot - 0.02, 0, 0.12, 'kb')
		if (!shop) return; const dark = shop === 't' ? 0xcfc2a4 : 0x25201c; G.as(METAL, dark); G.box(c - h + 0.05, c + h - 0.05, s0, s1, 0.07, 0.11, 'k'); if (shop !== 'v') sign(shop === 'b' ? 'BVLGARI' : 'TIFFANY', c, s0 + 0.15, 0.26, 0.11, shop === 'b' ? 0xc8a368 : 0x6b5a3a)
		if (shop === 'b') { G.as(PLASTER, 0xb9682c); G.box(c - h - 0.18, c + h + 0.18, top + 0.04, top + 0.2, 0.05, 0.5) } if (shop === 't') { G.as(PLASTER, 0x6fc3bd); const x0 = c - h - 0.05, x1 = c + h + 0.05, a = [top + 0.1, 0.1], b = [top - 0.85, 1.15]; for (const s of [1, -1]) { G.quad([x0, b[0], b[1]], [x1, b[0], b[1]], [x1, a[0], a[1]], [x0, a[0], a[1]], [0, 0.74 * s, 0.67 * s]); G.quad([x0, b[0] - 0.2, b[1]], [x1, b[0] - 0.2, b[1]], [x1, b[0], b[1]], [x0, b[0], b[1]], [0, 0, s]); for (const x of [x0, x1]) G.tri(...(s * (x === x0 ? -1 : 1) > 0 ? [[x, b[0], b[1]], [x, a[0], a[1]], [x, b[0], a[1]]] : [[x, b[0], b[1]], [x, b[0], a[1]], [x, a[0], a[1]]]), [s * (x === x0 ? -1 : 1), 0, 0]) } }
	}
	// a carved wreath between two shops
	const wreath = x => { if (!fine) return; G.as(CUT, TRIM); ringAt(x, 3.05, 0.05, 0.27, 0.075, 16); ball(x, 3.05, 0.02, 0.17, 0.17, 0.05); ball(x, 3.55, 0.05, 0.22, 0.13, 0.09); ball(x, 3.78, 0.05, 0.1, 0.14, 0.08); for (const s of [-1, 1]) { ball(x + s * 0.24, 3.62, 0.04, 0.13, 0.07, 0.06, s * 0.6); ball(x + s * 0.17, 2.58, 0.04, 0.07, 0.2, 0.06, s * 0.35) } ball(x, 2.35, 0.04, 0.09, 0.2, 0.07) }

	// ---------- a bay from the pavement to the cornice, x0..x1 wide, c its middle ----------
	const bay = (x0, x1, c, { shop = '', door = false, stone = false, plain = false, seed = 0 } = {}) => {
		const n = NOBLE, s = SECOND, t = THIRD, h = SHOP.half, W = [c - n.off, c + n.off]
		G.as(BANDED, STONE); G.wall(x0, x1, LOW, BAND[0], [[c - h, c + h, SHOP.foot, SHOP.top]], 0.32, 3)
		if (door) { // two columns, a carved panel over a yellow door
			G.as(WOOD, 0xa8742c); G.box(c - h, c + h, SHOP.foot, SHOP.top, -0.3, -0.2, 'kb'); if (fine) for (const k of [-0.5, 0.5]) for (const [a, b] of [[0.5, 1.4], [1.55, 3.2]]) G.frame(c + k - 0.3, c + k + 0.3, a, b, [[0, -0.2], [0.03, -0.15], [0.08, -0.15], [0.1, -0.2]]); for (const k of [-1, 1]) column(c + k * 1.3, 0.24, 0.1, SHOP.top + 0.2, 0.17); G.as(CUT, TRIM); G.box(c - 1.6, c + 1.6, SHOP.top + 0.2, SHOP.top + 0.42, 0, 0.5, 'k'); G.box(c - 1.5, c + 1.5, SHOP.top + 0.42, 4.75, 0, 0.14, 'k'); if (fine) for (let i = -3; i < 4; i++) ball(c + i * 0.33, 4.35, 0.14, i ? 0.17 : 0.13, i ? 0.08 : 0.2, 0.06, i * 0.3); G.as(CUT, FOOT); G.box(c - 1.6, c + 1.6, LOW, 0.1, 0, 0.55, 'kb')
		} else shopFront(c, shop)
		G.as(ASHLAR, STONE); arched(x0, x1, BAND[1] - 0.1, ENTAB[0] + 0.05, W, n.half, n.sill, n.spring, 0.34); W.forEach((w, i) => sash(w, n.half, n.sill, n.spring, -0.3, seed % 3 ? FRAME : WHITE, chance(seed * 5 + i)))
		G.as(CUT, TRIM); G.box(c - 1.6, c + 1.6, n.sill - 0.16, n.sill, 0, 0.16, 'k')
		if (fine) { // both windows' own mouldings on small columns, the great arch round them, an eye between
			for (const w of W) hood(w, n.half + 0.02, n.spring, 0.13, 0.1); for (const x of [c - 2 * n.off, c, c + 2 * n.off]) { G.turn(x, 0.03, [[0.13, n.sill], [0.1, n.sill + 0.16], [0.09, n.spring - 0.34], [0.12, n.spring - 0.3], [0.16, n.spring - 0.08]], 10); G.box(x - 0.18, x + 0.18, n.spring - 0.08, n.spring + 0.04, 0, 0.2, 'k') }
			if (!plain) { hood(c, n.arch, n.at, 0.24, 0.16); hood(c, n.arch - 0.12, n.at, 0.07, 0.08); ringAt(c, n.eye, 0.03, 0.22, 0.055); G.box(c - 0.15, c + 0.15, n.at + n.arch - 0.06, n.at + n.arch + 0.5, 0, 0.26, 'k'); ball(c, n.at + n.arch + 0.2, 0.27, 0.11, 0.16, 0.07) }
		} else if (!plain) hood(c, n.arch, n.at, 0.24, 0.16)
		const V = [c - s.off, c + s.off]; G.as(ASHLAR, STONE); arched(x0, x1, ENTAB[1] - 0.1, STRING, V, s.half, s.sill, s.spring, 0.3); V.forEach((w, i) => sash(w, s.half, s.sill, s.spring, -0.26, WHITE, chance(seed * 7 + i + 40))); G.as(CUT, TRIM); for (const w of V) { hood(w, s.half + 0.03, s.spring, 0.15, 0.1); if (fine) for (const k of [-1, 1]) G.box(w + k * (s.half + 0.1) - 0.08, w + k * (s.half + 0.1) + 0.08, s.sill, s.spring, 0, 0.08, 'kt') } G.box(c - 1.35, c + 1.35, s.sill - 0.14, s.sill, 0, 0.14, 'k')
		G.as(ASHLAR, STONE); G.wall(x0, x1, STRING, CORNICE[0] + 0.1, V.map(w => [w - t.half, w + t.half, t.sill, t.top]), 0.28, 3); V.forEach((w, i) => { const a = w - t.half, b = w + t.half; G.pane([a, t.sill, -0.24], [b, t.sill, -0.24], [b, t.top, -0.24], [a, t.top, -0.24], { size: [b - a, t.top - t.sill], seed: chance(seed * 9 + i + 80), veil: 0.5 }); if (fine) { G.as(METAL, seed % 2 ? FRAME : WHITE); for (const x of [a + 0.03, w, b - 0.03]) G.strut([x, t.sill, -0.24], [x, t.top, -0.24], 0.06, 0.06, OUT); for (const y of [t.sill + 0.03, t.top - 0.03]) G.strut([a, y, -0.24], [b, y, -0.24], 0.06, 0.06, OUT); G.as(CUT, TRIM); G.frame(a, b, t.sill, t.top, [[0.02, 0], [0.02, 0.05], [0.12, 0.07], [0.14, 0]]) } })
		G.as(CUT, TRIM); G.box(c - 1.3, c + 1.3, t.sill - 0.13, t.sill, 0, 0.13, 'k')
		if (stone) for (const y of [SECOND.sill - 0.45, THIRD.sill - 0.45]) { G.as(CUT, TRIM); G.box(c - 1.5, c + 1.5, y - 0.2, y, 0, 1.05, 'k'); G.box(c - 1.42, c + 1.42, y - 0.34, y - 0.2, 0, 0.92, 'kt'); for (const k of [-1.1, 1.1]) console_(c + k, y - 0.3, 0.5, 0.7, 0.22); balusters([c - 1.38, 0.92], [c + 1.38, 0.92], y, y + 0.95); balusters([c - 1.38, 0.05], [c - 1.38, 0.92], y, y + 0.95, false); balusters([c + 1.38, 0.92], [c + 1.38, 0.05], y, y + 0.95, false) }
	}
	const order = (x, carved = true) => { pilaster(x, 0.46, BAND[1], ENTAB[0], 0.16, carved); pilaster(x, 0.42, ENTAB[1], CORNICE[0], 0.12, false) }
	const ironBalcony = (x0, x1, d, C) => { const y = BAND[1] + 0.1; G.as(CUT, TRIM); G.box(x0, x1, y - 0.18, y, 0, d, 'k'); G.box(x0 + 0.08, x1 - 0.08, y - 0.3, y - 0.18, 0, d - 0.1, 'kt'); for (const c of C) console_(c, y - 0.26, 0.95, d * 0.75); wrought([[x0 + 0.05, 0.05], [x0 + 0.05, d - 0.06], [x1 - 0.05, d - 0.06], [x1 - 0.05, 0.05]], y, y + 1) }

	// ---------- the long front ----------
	const mid = i => (BAYS[i - 1] + BAYS[i]) / 2, SHOPS = ['b', 'b', 'b', '', 'v', 'v', 't', 't', 't']
	BAYS.forEach((c, i) => { bay(i ? mid(i) : 0, i < 8 ? mid(i + 1) : LONG, c, { shop: SHOPS[i], door: i === K.DOOR, stone: K.STONE.includes(i), seed: i + 1 }); if (i) { order(mid(i), i !== 8); if (i !== K.DOOR && i !== K.DOOR + 1) wreath(mid(i)) } }); order(LONG - 0.3)
	ironBalcony(BAYS[3] - 1.35, BAYS[3] + 1.35, 0.75, [BAYS[3] - 1.1, BAYS[3] + 1.1]); ironBalcony(mid(7) + 0.35, LONG - 0.15, 1.1, [mid(7) + 0.7, mid(8), LONG - 0.5])

	// ---------- the short front: one bay, then the loggia bowed out over the corner ----------
	const S = along(PLAN.south, PLAN.bend), L = LOGGIA.cols, [P0, , , P3] = L, bow = (d = 0, n = fine ? 16 : 6) => { // the bow through the four columns, d further out
		const m = (P0[0] + P3[0]) / 2, w = (P3[0] - P0[0]) / 2, g = 0.93, R = (w * w + g * g) / 2 / g, a = Math.asin(w / R); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [m + Math.sin(t) * (R + d), g - R + Math.cos(t) * (R + d)] })
	}
	const place = ([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(S.m); return [v.x, v.z] }
	const deck = (y, A, B, up) => { for (let i = 1; i < A.length; i++) G.quad([A[i - 1][0], y, A[i - 1][1]], [A[i][0], y, A[i][1]], [B[i][0], y, B[i][1]], [B[i - 1][0], y, B[i - 1][1]], [0, up ? 1 : -1, 0]) }
	G.at(S.m, () => {
		bay(0, P0[0], K.Z, { shop: 'b', seed: 12 }); order(0.35); order(P0[0] - 0.55, false); order(SHORT - 0.02, false)
		for (let i = 1; i < 4; i++) { const { m, l } = along(L[i - 1], L[i]); G.at(m, () => { G.as(BANDED, STONE); G.wall(0, l, LOW, BAND[0] + 0.4, [[l / 2 - 0.85, l / 2 + 0.85, SHOP.foot, SHOP.top]], 0.32, 3); shopFront(l / 2, 'b', 0.85) }) }
		const B = LOGGIA.back, x0 = P0[0], x1 = P3[0], c = (x0 + x1) / 2, A = bow(), flat = A.map(p => [p[0], B])
		// first floor: an iron balcony on four consoles, columns, three round-headed windows behind
		const y = BAND[1] + 0.1, E = bow(1.05); G.as(CUT, TRIM); deck(y, E, E.map(p => [p[0], B]), true); deck(y - 0.32, bow(0.95), bow(-0.2), false); G.mould(E, y - 0.32, [[-0.12, 0], [-0.02, 0.1], [0, 0.18], [0.05, 0.22], [0.05, 0.32]], { closed: false }); wrought([[E[0][0], 0.05], ...bow(0.98, fine ? 8 : 4), [E.at(-1)[0], 0.05]], y, y + 1); L.forEach(([x, z], i) => G.at(along([x - (i - 1.5) * 0.02, z], [x + 1, z - (i - 1.5) * 0.35]).m, () => console_(0, y - 0.3, 1.15, 0.95, 0.4)))
		const room = (f, t) => { G.as(PLASTER, 0xe0caa8); G.face([x0, f, 0], [x0, f, B], [x0, t, B], [x0, t, 0]); G.face([x1, f, B], [x1, f, 0], [x1, t, 0], [x1, t, B]); deck(t, A, flat, false) }
		room(y, ENTAB[0] + 0.05); G.at(T(0, 0, B), () => { G.as(PLASTER, 0xe0caa8); const C = [c - 2.45, c, c + 2.45]; arched(x0, x1, y, ENTAB[0] + 0.1, C, 0.78, y + 0.12, 8.9, 0.25); C.forEach((w, i) => sash(w, 0.78, y + 0.12, 8.9, -0.2, FRAME, 0.3 + i * 0.2)) })
		for (const [x, z] of L) column(x, z - 0.1, y, ENTAB[0] + 0.02, 0.27)
		// the two floors over it share tall columns; a parapet on each floor
		const y2 = ENTAB[1], y3 = STRING + 0.2; G.as(CUT, TRIM); deck(y2 + 0.05, bow(0.4), flat, true); room(y2, CORNICE[0] + 0.05); deck(y3, A, flat, true); deck(y3 - 0.45, A, flat, false); G.mould(bow(-0.1), y3 - 0.45, [[0, 0], [0.12, 0.02], [0.12, 0.3], [0.18, 0.34], [0.18, 0.45], [0, 0.47]], { closed: false, caps: false })
		G.at(T(0, 0, B), () => { G.as(PLASTER, 0xe0caa8); const H = [y2 + 0.1, y3 + 0.1].flatMap(f => [c - 2.3, c, c + 2.3].map(w => [w - 0.55, w + 0.55, f, f + 2.5])); G.wall(x0, x1, y2, CORNICE[0] + 0.1, H, 0.2, 3); H.forEach(([a, b, f, t], i) => { G.pane([a, f, -0.18], [b, f, -0.18], [b, t, -0.18], [a, t, -0.18], { size: [b - a, t - f], seed: chance(i + 200), veil: 0.4 }); if (fine) { G.as(METAL, WHITE); for (const x of [a + 0.04, (a + b) / 2, b - 0.04]) G.strut([x, f, -0.18], [x, t, -0.18], 0.07, 0.06, OUT) } }) })
		for (let i = 0; i < 4; i++) { const [x, z] = L[i]; G.as(CUT, TRIM); G.box(x - 0.38, x + 0.38, y2, LOGGIA.rail2, z - 0.45, z + 0.32, 'b'); column(x, z - 0.08, LOGGIA.rail2, CORNICE[0] + 0.02, 0.26); if (!i) continue; const [u, v] = L[i - 1]; balusters([u + 0.38, v + 0.05], [x - 0.38, z + 0.05], y2 + 0.35, LOGGIA.rail2); G.box(Math.min(u, x), Math.max(u, x), y2, y2 + 0.05, -0.2, 0, 'kb'); balusters([u + 0.2, v - 0.05], [x - 0.2, z - 0.05], y3, LOGGIA.rail3, false) }
		G.as(CUT, TRIM); G.mould(bow(0.12), y2, [[0, 0], [0.22, 0], [0.22, 0.3], [0, 0.36]], { closed: false }); if (fine) for (const [x, z] of L) { ringAt(x, ENTAB[0] + 0.5, z + 0.22, 0.2, 0.05, 12); ball(x, ENTAB[0] + 0.5, z + 0.24, 0.12, 0.16, 0.1) }
	})

	// the pavement up to the walls
	{ const F = [PLAN.south, ...L.map(place), PLAN.north], E = [[-13.3, -4], [-8.2, -1.6], [-5.1, 0.3], [-2.1, 1.5], [0.3, 1.8], [35.9, 1.8]], h = (x, out) => (out ? -0.12 : 0.08) - 0.007 * Math.max(0, x - 8); G.as(PAVED, 0xbdb6a8)
		for (let i = 1; i < F.length; i++) { const n = i === F.length - 1 ? 6 : 1, mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], P = (p, out) => [p[0], h(p[0], out), p[1]]; for (let k = 0; k < n; k++) { const a = mix(F[i - 1], F[i], k / n), b = mix(F[i - 1], F[i], (k + 1) / n), c = mix(E[i - 1], E[i], (k + 1) / n), d = mix(E[i - 1], E[i], k / n); G.quad(P(a), P(b), P(c, 1), P(d, 1), UP); const l = Math.hypot(c[0] - d[0], c[1] - d[1]); G.quad([d[0], LOW, d[1]], [c[0], LOW, c[1]], P(c, 1), P(d, 1), [-(c[1] - d[1]) / l, 0, (c[0] - d[0]) / l]) } } }

	// ---------- the sides, plainer; the court ----------
	const flank = (p, q, n, seed) => { const { m, l } = along(p, q); G.at(m, () => { const w = l / n; for (let i = 0; i < n; i++) { bay(i * w, (i + 1) * w, (i + 0.5) * w, { plain: true, seed: seed + i }); if (i) order(i * w, false) } order(0.35); order(l - 0.35) }) }
	flank(PLAN.southBack, PLAN.south, 5, 20); flank(PLAN.north, PLAN.northBack, 4, 30)
	{ const R = [PLAN.northBack, ...PLAN.court, PLAN.southBack]; for (let i = 1; i < R.length; i++) { const { m, l } = along(R[i - 1], R[i]); G.at(m, () => { const n = Math.max(1, Math.round(l / 3.3)), H = []; for (let k = 0; k < n; k++) for (const y of [1.2, 6.6, 13, 17]) { const c = (k + 0.5) * l / n; H.push([c - 0.55, c + 0.55, y, y + 1.9]) } G.as(PLASTER, YARD); G.wall(0, l, LOW, CORNICE[1], H, 0.2, 3); H.forEach(([a, b, y, t], k) => { G.pane([a, y, -0.18], [b, y, -0.18], [b, t, -0.18], [a, t, -0.18], { size: [1.1, 1.9], seed: chance(k + i * 60), veil: 0.5 }); if (fine) { G.as(METAL, WHITE); G.strut([(a + b) / 2, y, -0.18], [(a + b) / 2, t, -0.18], 0.07, 0.06, OUT) } }) }) } }

	// ---------- carried round the three fronts: foot, ledges, cornice on brackets, parapet with crests; the roof ----------
	const front = d => [PLAN.southBack, PLAN.south, ...bow(d).map(place), PLAN.north, PLAN.northBack], open = { closed: false }
	G.as(CUT, FOOT); G.mould([PLAN.southBack, PLAN.south, ...L.map(place), PLAN.north, PLAN.northBack], LOW, [[0.08, 0], [0.08, -LOW + 0.18], [0, -LOW + 0.24]], open)
	G.as(CUT, TRIM); G.mould(front(0), BAND[0], [[0, 0], [0.1, 0.03], [0.14, 0.24], [0.26, 0.32], [0.26, 0.44], [0, 0.52]], open); G.mould(front(0), ENTAB[0], [[0, 0], [0.1, 0], [0.1, 0.2], [0.16, 0.24], [0.16, 0.66], [0.3, 0.76], [0.52, 0.94], [0.58, 1.08], [0.54, 1.14], [0, 1.22]], open)
	G.mould([PLAN.southBack, PLAN.south, place(P0)], STRING - 0.1, [[0, 0], [0.12, 0.05], [0.14, 0.2], [0, 0.26]], open); G.mould([PLAN.bend, PLAN.north, PLAN.northBack], STRING - 0.1, [[0, 0], [0.12, 0.05], [0.14, 0.2], [0, 0.26]], open)
	G.mould(front(0), CORNICE[0], [[-0.1, 0], [0.12, 0], [0.14, 0.4], [0.2, 0.46], [0.2, 0.95], [0.3, 1], [1, 1.08], [1.02, 1.32], [1.12, 1.4], [1.24, 1.66], [1.24, 1.78], [-0.6, 1.95]], open)
	{
		const F = front(0), y = CORNICE[1]; for (let i = 1; i < F.length; i++) { const { m, l } = along(F[i - 1], F[i]), curved = l < 2; if (fine) G.at(m, () => { G.as(CUT, TRIM); const n = Math.max(1, Math.round(l / 0.62)); for (let k = 0; k < n; k++) { const x = (k + 0.5) * l / n; G.box(x - 0.11, x + 0.11, CORNICE[0] + 0.66, CORNICE[0] + 1.04, 0.15, 0.88, 'kt') } })
			if (curved && !fine) continue; const flankSide = i === 1 || i === F.length - 1, { m: Q } = along(F[i - 1], F[i]); G.at(Q, () => {
				const z = 0.25, n = curved ? 1 : Math.max(1, Math.round(l / PITCH)); for (let k = 0; k < n; k++) { const a = k * l / n, b = (k + 1) * l / n; balusters([a + (curved ? 0 : 0.35), z], [b - (curved ? 0 : 0.35), z], y, RAIL, false) } if (curved) return
				for (let k = 0; k <= n; k++) { const x = Math.min(l - 0.35, Math.max(0.35, k * l / n)); G.as(CUT, TRIM); G.box(x - 0.36, x + 0.36, y, RAIL + 0.14, z - 0.26, z + 0.26, 'b'); if (flankSide) continue; G.box(x - 0.5, x + 0.5, RAIL + 0.14, RAIL + 0.26, z - 0.3, z + 0.3); if (fine) { ball(x, RAIL + 0.55, z, 0.27, 0.34, 0.2); for (const s of [-1, 1]) { ball(x + s * 0.36, RAIL + 0.4, z, 0.2, 0.15, 0.17, s * -0.5); ball(x + s * 0.6, RAIL + 0.28, z, 0.14, 0.1, 0.14) } } }
			}) }
		// crests over the loggia's columns
		G.at(S.m, () => { for (const [x, z] of [...L.slice(1, 3)]) { G.as(CUT, TRIM); G.box(x - 0.36, x + 0.36, y, RAIL + 0.2, z + 0.05, z + 0.58, 'b'); if (fine) { ball(x, RAIL + 0.5, z + 0.3, 0.27, 0.34, 0.2); for (const s of [-1, 1]) ball(x + s * 0.36, RAIL + 0.32, z + 0.3, 0.2, 0.15, 0.17, s * -0.5) } } })
		// sheet roof: a slope up from behind the parapet to a ridge, down to the court
		const up = (a, b, c, d, h0, h1, h2, h3) => { const p = [[a[0], h0, a[1]], [b[0], h1, b[1]], [c[0], h2, c[1]], [d[0], h3, d[1]]], u = p[1].map((v, i) => v - p[0][i]), w = p[3].map((v, i) => v - p[0][i]), e = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = Math.hypot(...e) * Math.sign(e[1] || 1); G.quad(...p, e.map(v => v / q)) }
		G.as(ROOF, SHEET); const e = y - 0.15, r = y + 1.75, A = PLAN.south, D = PLAN.southBack, [c1, c2, c3, c4] = PLAN.court, r1 = [31, -5.5], r2 = [0.5, -7], r3 = [31.4, -17.7], r4 = [2, -21]
		up(PLAN.bend, PLAN.north, r1, r2, e, e, r, r); up(A, PLAN.bend, r2, r2, e, e, r, r); up(D, A, r2, r4, e, e, r, r); up(PLAN.north, PLAN.northBack, r3, r1, e, e, r, r); up(c2, c3, r2, r1, e, e, r, r); up(c1, c2, r1, r3, e, e, r, r); up(c3, c4, r4, r2, e, e, r, r); up(D, r4, c4, c4, e, r, e, e); up(PLAN.northBack, c1, r3, r3, e, e, r, r)
		G.at(S.m, () => { G.as(ROOF, SHEET); deck(e, bow(0.3), bow(0.3).map(p => [p[0], -0.05]), true) })
	}
}

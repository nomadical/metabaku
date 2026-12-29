// Draws the house with five tall arches on Nizami (layout and sources: tallArchesCore.mjs) with the parts of reliefKit.mjs:
// rusticated piers cut in two, pairs of scrolled brackets carrying pairs of flat pilasters, stepped arches round iron
// windows two storeys high, and an attic window under a flat hood over each.
import * as THREE from 'three'
import * as K from './tallArchesCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, scroll, pierce, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=1'

const S = SKIN, BRONZE = 0x2b2622, rnd = (a, b) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// bays: the shops (nizamiCore.mjs); shop(x0, x1, y0, y1, kind), sign: the glass and the lettering of the shop windows (nizami.mjs).
// -> reliefKit.mjs' finish()
export function buildTallArches({ at, y, shop, sign, bays }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	draw(near, panes, shop, sign, bays); draw(far, [], () => {}, () => {}, bays)
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [K.Y.pier, K.Y.pilaster, 5.2] }); house.group.name = 'tall-arches'; return house
}
// bands round an arched opening, each standing further out; P: [away from it, away from it, out], ...; foot: where they start
function bands(G, h, foot, P) {
	const r = (h.x1 - h.x0) / 2, c = (h.x0 + h.x1) / 2, y = h.y1 - h.rise, n = G.fine ? 22 : 10
	const ring = d => { const out = foot === null ? [] : [[c - r - d, foot, -1, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), q = [Math.cos(a), Math.sin(a) * r / h.rise], L = Math.hypot(...q), rise = h.rise + d; out.push([c + Math.cos(a) * (r + d), y + Math.sin(a) * rise, q[0] / L, q[1] / L]) } if (foot !== null) out.push([c + r + d, foot, 1, 0]); return out }
	let back = S - 0.02
	for (const [d0, d1, out] of P) {
		const a = ring(d0), b = ring(d1), z = S + out
		for (let i = 1; i < a.length; i++) {
			const [p, q, s, t] = [a[i - 1], a[i], b[i], b[i - 1]]
			G.quad([p[0], p[1], z], [q[0], q[1], z], [s[0], s[1], z], [t[0], t[1], z], [0, 0, 1])
			G.quad([p[0], p[1], back], [q[0], q[1], back], [q[0], q[1], z], [p[0], p[1], z], [-p[2], -p[3], 0], undefined, [-q[2], -q[3], 0], [-q[2], -q[3], 0].map((v, k) => k < 2 ? -[p[2], p[3]][k] : 0))
			G.quad([t[0], t[1], S - 0.02], [s[0], s[1], S - 0.02], [s[0], s[1], z], [t[0], t[1], z], [t[2], t[3], 0])
		}
		back = z
	}
}
// a moulding round a block that stands d m out of the wall: P as for G.mould, but at the sides it stands out as far as it
// does in front of the block, and reaches back to the wall
function round(G, x0, x1, y, P, d, back = S - 0.02) {
	for (let j = 1; j < P.length; j++) {
		const [a, b] = [P[j - 1], P[j]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], sa = Math.max(0, a[0] - d), sb = Math.max(0, b[0] - d)
		G.quad([x0 - sa, y + a[1], S + a[0]], [x1 + sa, y + a[1], S + a[0]], [x1 + sb, y + b[1], S + b[0]], [x0 - sb, y + b[1], S + b[0]], [0, n[1], n[0]])
		for (const [x, s] of [[x0, -1], [x1, 1]]) G.quad([x + s * sa, y + a[1], back], [x + s * sa, y + a[1], S + a[0]], [x + s * sb, y + b[1], S + b[0]], [x + s * sb, y + b[1], back], [s * n[0], n[1], 0])
	}
}
const bar = (G, x0, x1, y0, y1, z = 0.08, d = 0.09) => G.box(x0, x1, y0, y1, z, z + d)

function draw(G, panes, shop, sign, list) {
	const Y = K.Y, E = K.END, w = K.PIER, holes = K.bays.flatMap(b => [b.shop, b.tall])
	pierce(G, K.STRIP, holes, Y.cornice)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -0.6, -0.1], [x, -0.6, S], [x, Y.cornice, S], [x, Y.cornice, -0.1], [s, 0, 0])
	G.box(0, E, Y.cornice - 0.02, Y.cornice + 0.36, -0.6, S - 0.03)
	G.as(CARVED, BASE); { let x = 0; for (const b of [...K.bays.map(b => b.shop), { x0: E, x1: E }]) { G.mould(x, b.x0, -0.6, [[0.09, 0], [0.09, 0.86], [0.05, 0.91], [0, 0.93]], false); x = b.x1 } }

	for (const b of K.bays) {
		const { x, i } = b, a = b.shop.x0, e = b.shop.x1, L = K.piers[i] + w / 2, R = K.piers[i + 1] - w / 2, it = list[i], door = it.door
		// ---- the shop window under its flat arch ----
		G.as(CARVED, TRIMS); bands(G, b.shop, 0.33, [[0.17, 0.25, 0.1], [0.25, 0.42, 0.16], [0.42, 0.6, 0.22]])
		const foot = door ? 0.05 : 0.42, T = 2.62, m = door ? 0.62 : 0
		if (door) { shop(a, x - m, 0.42, 3.98, it.kind); shop(x - m, x + m, foot, 3.98, it.kind); shop(x + m, e, 0.42, 3.98, it.kind) } else shop(a, e, foot, 3.98, it.kind)
		G.as(METAL, IRON); bar(G, a, a + 0.06, foot, 3.4); bar(G, e - 0.06, e, foot, 3.4); bar(G, a, e, T - 0.04, T + 0.04)
		if (door) for (const s of [-1, 1]) { bar(G, x + s * m - 0.035, x + s * m + 0.035, 0, T); bar(G, x + s * 0.02 - 0.018, x + s * 0.02 + 0.018, 0.04, T); G.box(x + s * 0.1 - 0.013, x + s * 0.1 + 0.013, 0.85, 1.55, 0.18, 0.21) }
		else if (i % 2) bar(G, x - 0.025, x + 0.025, foot, T)
		for (const [p, q] of door ? [[a, x - m], [x + m, e]] : [[a, e]]) { bar(G, p, q, 0.42, 0.48); G.as(CARVED, BASE); G.mould(p, q, -0.6, [[-0.02, 0], [-0.02, 0.9], [0.03, 0.93], [0.03, 1], [-0.22, 1.02]], false); G.as(METAL, IRON) }
		if (door) { G.as(CARVED, BASE); G.box(x - m, x + m, -0.6, 0.03, 0, S + 0.02) }
		if (it.name) sign(a + 0.22, e - 0.22, T + 0.1, T + 0.6, 0.2, it)
		// a bracket for a keystone, the ledge it seems to carry
		scroll(G, x, Y.ledge + 0.02, 0.36, 0.62, 0.2); G.as(CARVED, TRIMS); G.mould(L, R, Y.ledge, [[0, 0], [0.05, 0.01], [0.05, 0.07], [0.1, 0.1], [0.15, 0.17], [0.15, 0.23], [0, 0.26]], false); G.mould(L, R, Y.sill - 0.2, [[0, 0], [0.04, 0.02], [0.09, 0.06], [0.09, 0.14], [0.06, 0.17], [-0.2, 0.2]], false)
		// ---- the tall window ----
		G.as(CARVED, TRIMS); bands(G, b.tall, Y.sill, [[0.17, 0.25, 0.09], [0.25, 0.36, 0.15], [0.36, 0.44, 0.2]])
		{
			const h = b.tall, r = (h.x1 - h.x0) / 2, spring = h.y1 - h.rise, inner = 0.62, z = 0.13, path = (R, y, n) => Array.from({ length: n + 1 }, (_, k) => { const q = Math.PI * (1 - k / n); return [x + Math.cos(q) * R, y + Math.sin(q) * R, z] })
			for (const [y0, y1, k] of [[Y.sill, Y.floor, 0], [Y.floor, h.y1, 5]]) [h.x0, x - inner, x + inner, h.x1].forEach((q, j, X) => { if (j) panes.push([X[j - 1], q, y0, y1, 0.1, i * 1.7 + k + 1.2 + j * 0.002, h.x0, h.x1, y0, y1]) })
			G.as(METAL, BRONZE); for (const s of [-1, 1]) { bar(G, x + s * (r - 0.035) - 0.035, x + s * (r - 0.035) + 0.035, Y.sill, spring); bar(G, x + s * inner - 0.032, x + s * inner + 0.032, Y.sill, spring + 0.1) }
			bar(G, h.x0, h.x1, Y.sill, Y.sill + 0.07); bar(G, h.x0, h.x1, Y.floor - 0.09, Y.floor + 0.09, 0.07, 0.12); bar(G, h.x0, h.x1, spring - 0.6, spring - 0.55)
			const n = G.fine ? 20 : 8, k = G.fine ? 5 : 4; G.geo(tube(path(r - 0.035, spring, n), 0.04, n, k)); G.geo(tube(path(inner, spring + 0.1, n), 0.032, n, k))
			for (const q of [0.2, 0.5, 0.8].map(t => t * Math.PI)) G.geo(tube([[x + Math.cos(q) * inner, spring + 0.1 + Math.sin(q) * inner, z], [x + Math.cos(q) * r, spring + Math.sin(q) * r, z]], 0.026, 1, k))
		}
		// ---- the cornice over it, the attic window under its hood ----
		G.as(CARVED, TRIMS); G.mould(L, R, Y.cap - 0.1, [[0, 0], [0.04, 0.01], [0.04, 0.14], [0.08, 0.16], [0.08, 0.3], [0.12, 0.33], ...curve(0.13, 0.36, 0.26, 0.48, -1, 4), [0.3, 0.5], [0.3, 0.58], [0, 0.65]], false)
		{
			const h = b.attic, l = h.x0 - 0.5, q = h.x1 + 0.5, B = -0.7
			G.as(CARVED, STONE); G.box(l, q, Y.cornice, h.y0, B, S); G.box(l, h.x0, h.y0, h.y1, B, S); G.box(h.x1, q, h.y0, h.y1, B, S); G.box(l, q, h.y1, Y.hood + 0.1, B, S)
			panes.push([h.x0, h.x1, h.y0, h.y1, -0.12, i * 0.37 + 0.8, h.x0, h.x1, h.y0, h.y1]); G.as(METAL, BRONZE); for (const t of [0, 1, 2, 3]) { const c = h.x0 + 0.03 + (h.x1 - h.x0 - 0.06) * t / 3; G.box(c - 0.03, c + 0.03, h.y0, h.y1, -0.1, -0.02) } for (const y of [h.y0 + 0.03, h.y1 - 0.03]) G.box(h.x0, h.x1, y - 0.03, y + 0.03, -0.1, -0.02)
			G.as(CARVED, TRIMS); for (const s of [-1, 1]) { const c = s < 0 ? h.x0 - 0.24 : h.x1 + 0.24; G.box(c - 0.17, c + 0.17, h.y0 - 0.2, h.y1, S - 0.02, S + 0.17); G.mould(c - 0.17, c + 0.17, h.y0 - 0.22, [[0, 0], [0.05, 0], [0.05, 0.14], [0, 0.18]], true, S + 0.17); G.mould(c - 0.17, c + 0.17, h.y1 - 0.13, [[0, 0], [0.03, 0.02], [0.07, 0.08], [0.07, 0.13], [0, 0.13]], true, S + 0.17) }
			round(G, l, q, Y.hood - 0.07, [[-0.02, 0], [0.17, 0], [0.2, 0.01], [0.2, 0.13], [0.25, 0.16], ...curve(0.27, 0.19, 0.4, 0.31, -1, 4), [0.52, 0.33], [0.52, 0.44], [0.58, 0.5], [0.58, 0.56], [-0.75, 0.66]], 0.42, -0.7)
		}
	}

	K.piers.forEach((c, i) => {
		// ---- the pier: a plinth, courses with deep joints, cut in two down the middle ----
		G.as(CARVED, BASE); round(G, c - w / 2, c + w / 2, -0.6, [[0.36, 0], [0.36, 0.8], [0.33, 0.87], [0.26, 0.9], [0, 0.92]], 0.26)
		G.as(CARVED, STONE, 0.6); G.box(c - w / 2 + 0.03, c + w / 2 - 0.03, 0.3, Y.pier, S - 0.02, S + 0.13)
		const n = 15, H = (Y.pier - 0.32) / n
		for (let k = 0; k < n; k++) for (const s of [-1, 1]) { G.as(CARVED, STONE, 0.93 + 0.12 * rnd(i * 7 + s, k)); const a = s < 0 ? c - w / 2 : c + 0.035, b = s < 0 ? c - 0.035 : c + w / 2, y = 0.32 + k * H; if (G.fine) round(G, a + 0.02, b - 0.02, y + 0.03, [[0.12, 0], [0.24, 0], [0.26, 0.02], [0.26, H - 0.09], [0.24, H - 0.07], [0.12, H - 0.07]], 0.24); else G.box(a, b, y + 0.03, y + H - 0.03, S + 0.1, S + 0.25) }
		G.as(CARVED, TRIMS); round(G, c - w / 2, c + w / 2, Y.pier - 0.02, [[0.2, 0], [0.28, 0.01], [0.32, 0.06], [0.32, 0.13], [0.2, 0.16]], 0.26)
		// ---- two scrolls under the slab, the pedestal on it ----
		G.as(CARVED, STONE); G.box(c - w / 2, c + w / 2, Y.pier + 0.12, Y.slab + 0.05, S - 0.02, S + 0.2)
		G.at(new THREE.Matrix4().makeTranslation(0, 0, 0.18), () => { for (const s of [-1, 1]) scroll(G, c + s * 0.36, Y.slab + 0.02, 0.4, 0.86, 0.42) })
		G.as(CARVED, TRIMS); round(G, c - w / 2, c + w / 2, Y.slab, [[0.2, 0], [0.42, 0.02], [0.42, 0.1], [0.47, 0.13], ...curve(0.49, 0.15, 0.6, 0.26, 1, 4), [0.64, 0.28], [0.64, 0.38], [0, 0.42]], 0.46)
		const p = w / 2 - 0.1; G.as(CARVED, STONE); G.box(c - p, c + p, Y.foot, Y.pilaster - 0.12, S - 0.02, S + 0.4); G.as(CARVED, TRIMS); round(G, c - p, c + p, Y.foot, [[0.4, 0], [0.47, 0], [0.47, 0.1], [0.4, 0.15]], 0.4); G.frame(c - p + 0.17, c + p - 0.17, Y.foot + 0.32, Y.pilaster - 0.3, [[0.08, 0], [0.07, 0.035], [0.02, 0.035], [0, 0.0]], false, S + 0.4); round(G, c - p, c + p, Y.pilaster - 0.16, [[0.4, 0], [0.43, 0.01], [0.49, 0.07], [0.49, 0.13], [0, 0.17]], 0.4)
		// ---- the pair of pilasters, one capital over both ----
		G.as(CARVED, STONE); G.box(c - p + 0.06, c + p - 0.06, Y.pilaster, Y.cap, S - 0.02, S + 0.12)
		for (const s of [-1, 1]) { const q = c + s * (p / 2 + 0.03), h = p / 2 - 0.07; G.as(CARVED, TRIMS); G.box(q - h, q + h, Y.pilaster, Y.cap + 0.05, S + 0.1, S + 0.27); round(G, q - h, q + h, Y.pilaster, [[0.27, 0], [0.32, 0], [0.32, 0.12], [0.3, 0.17], [0.27, 0.19]], 0.27) }
		G.as(CARVED, TRIMS); round(G, c - p, c + p, Y.cap, [[0.12, 0], [0.31, 0.01], [0.31, 0.07], [0.28, 0.1], [0.28, 0.24], ...curve(0.3, 0.27, 0.42, 0.4, -1, 4), [0.46, 0.42], [0.46, 0.5], [0, 0.55]], 0.28)
		G.as(CARVED, STONE); G.box(c - p + 0.05, c + p - 0.05, Y.cornice - 0.05, Y.step - 0.2, -0.6, S + 0.24); G.as(CARVED, TRIMS); round(G, c - p + 0.05, c + p - 0.05, Y.step - 0.24, [[0.24, 0], [0.29, 0.02], [0.35, 0.1], [0.4, 0.12], [0.4, 0.2], [-0.6, 0.26]], 0.24, -0.6)
		// ---- its lights: two that shine down the pier, two up the pilasters ----
		G.as(METAL, 0x26272a); for (const s of [-1, 1]) { const q = c + s * 0.34; G.box(q - 0.07, q + 0.07, Y.pilaster + 0.01, Y.pilaster + 0.15, S + 0.34, S + 0.46); if (!G.fine) continue; G.geo(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 12).rotateX(-0.45).translate(q, Y.pier - 0.02, S + 0.42)); G.box(q - 0.015, q + 0.015, Y.pier + 0.04, Y.pier + 0.08, S + 0.28, S + 0.42) }
	})
	if (!G.fine) return
	{ const c = K.piers[5]; G.as(PAINTED, 0x33363a); G.box(c - 0.62, c - 0.16, 2.72, 2.98, S + 0.24, S + 0.275); G.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20).rotateX(Math.PI / 2).translate(c - 0.39, 3.0, S + 0.262)) } // the house's number
	G.as(PAINTED, 0xb9ab8f); for (const x of [0.2, E - 0.2]) { G.geo(new THREE.CylinderGeometry(0.055, 0.055, Y.cap - 0.2, 10).translate(x, Y.cap / 2, S + 0.1)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.3, 10).translate(x, Y.cap - 0.1, S + 0.13)); G.geo(tube([[x, 0.3, S + 0.1], [x, 0.15, S + 0.13], [x, 0.08, S + 0.3]], 0.055, 6, 9)) }
}

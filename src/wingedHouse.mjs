// Draws the house at N. Rəfibəyli 24 (layout and sources: wingedHouseCore.mjs) with the parts of reliefKit.mjs: grooved
// stone from the paving to the cornice, open arches with stone rails before a café, and on the cut corner two winged women
// under a balcony, with a small gable of busts over it all.
import * as THREE from 'three'
import * as K from './wingedHouseCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, scroll, pierce, bands, pediment, cooler, joinery, foliage, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=1'
import { sheet, lathe } from './xaqani.mjs?v=1'

const S = SKIN, Y = K.Y, TINT = { [STONE]: 0xcdac84, [TRIMS]: 0xd4b691, [BASE]: 0xb49270 }, FIGURE = 0xc9aa86, PIPE = 0xd8c8a4, DARK = 0x2a2019
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), rnd = (a, b = 0) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// shop(side, x0, x1, y0, y1, z, kind), sign(side, x0, x1, y0, y1, z, name, look): glass and lettering, x along that wall
// (nizami.mjs). -> reliefKit.mjs' finish()
export function buildWingedHouse({ at, y, shop, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = [], none = () => {}
	near.tint = far.tint = TINT; draw(near, panes, shop, sign); draw(far, [], none, none)
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.3, Y.f2, 9], deep: 4.7 }); house.group.name = 'winged-house'; return house
}

// ---- parts ----
// an iron rail of crossed bars with a flower in the middle of each length
function lattice(G, x0, x1, y, z) {
	const H = 0.95, bar = (a, b, r) => G.geo(tube([a, b], r, 1, G.fine ? 4 : 3)); G.as(METAL, IRON)
	const run = (a, b, L) => { // from a to b, both [x, z]
		const p = (t, h) => [a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t], n = Math.max(2, Math.round(L / (G.fine ? 0.17 : 0.42))), up = 0.66, lo = 0.1, k = up / (L / n)
		bar(p(0, H), p(1, H), 0.024); bar(p(0, H - 0.1), p(1, H - 0.1), 0.012); bar(p(0, 0.08), p(1, 0.08), 0.014)
		const span = Math.max(1, Math.round(k)) // one bar climbs over so many fields
		for (let i = -span; i < n; i++) for (const s of [0, 1]) { const u0 = Math.max(0, -i / span), u1 = Math.min(1, (n - i) / span); if (u1 - u0 < 0.05) continue; const h = u => lo + up * (s ? 1 - u : u) + 0.03; bar(p((i + u0 * span) / n, h(u0)), p((i + u1 * span) / n, h(u1)), G.fine ? 0.008 : 0.013) }
		const posts = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= posts; i++) bar(p(i / posts, 0), p(i / posts, H + 0.02), 0.019)
		if (G.fine) for (let i = 0; i < posts; i++) { const c = p((i + 0.5) / posts, 0.46), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); G.at(T(...c).multiply(new THREE.Matrix4().makeRotationY(turn)), () => { G.geo(new THREE.SphereGeometry(0.035, 7, 5)); for (let j = 0; j < 7; j++) { const q = j / 7 * Math.PI * 2; G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.038, 0.022, 0.014).rotateZ(q).translate(Math.cos(q) * 0.062, Math.sin(q) * 0.062, 0)) } }) }
	}
	run([x0, z], [x1, z], x1 - x0); run([x0, S], [x0, z], z - S); run([x1, S], [x1, z], z - S)
}
function slab(G, b) { // a thick stone shelf, moulded at its edge
	const y = b.f === 2 ? Y.f2 : Y.f3, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, o = b.out
	G.as(CARVED, TRIMS); G.mould(x0 + 0.12, x1 - 0.12, y - 0.34, [[0, 0], [o - 0.2, 0], [o - 0.18, 0.05], ...curve(o - 0.16, 0.07, o - 0.05, 0.17, -1, 4), [o - 0.02, 0.18], [o, 0.21], [o, 0.31], [o - 0.02, 0.34], [0, 0.34]]); lattice(G, x0 + 0.03, x1 - 0.03, y, S + o - 0.1)
}
// a woman of stone in a pleated robe, her wings folded back against the wall, growing out of a bank of leaves; y: where the balcony's
// underside rests on her
function winged(G, x, y, side) {
	const n = G.fine ? 28 : 9, seg = G.fine ? 1 : 2.4, q = (a, b, c, r, sx = 1, sy = 1, sz = 1, turn = 0) => G.geo(new THREE.SphereGeometry(r, Math.max(5, Math.round(12 / seg)), Math.max(4, Math.round(9 / seg))).scale(sx, sy, sz).rotateZ(turn).translate(a, b, c))
	G.at(T(x, y, S + 0.14), () => {
		G.as(CARVED, FIGURE, 1.05); G.box(-0.3, 0.3, -0.12, 0, -0.16, 0.5); G.box(-0.25, 0.25, -0.2, -0.12, -0.16, 0.42)
		G.at(T(0, -0.62, 0.17).multiply(new THREE.Matrix4().makeRotationX(0.42)).multiply(T(0, 0.6, -0.17)), () => { // she looks down at the street
			q(0, -0.42, 0.25, 0.15, 0.84, 1.14, 0.95); q(0, -0.385, 0.18, 0.185, 0.98, 1, 0.92); q(0, -0.6, 0.08, 0.17, 1.05, 1.5, 0.6) // her head; her hair, parted, falling behind her neck
			if (G.fine) { q(0, -0.435, 0.392, 0.024, 0.8, 1.7, 1); q(0, -0.5, 0.378, 0.03, 1.15, 0.45, 0.6); q(0, -0.555, 0.355, 0.04, 1, 0.8, 0.8); for (const s of [-1, 1]) { q(s * 0.055, -0.395, 0.372, 0.03, 1.2, 0.5, 0.6); q(s * 0.07, -0.47, 0.345, 0.045, 0.9, 1, 0.7); for (let i = 0; i < 6; i++) q(s * (0.06 + 0.024 * i), -0.27 - i * i * 0.0075 - i * 0.012, 0.33 - i * 0.034, 0.046, 1.15, 0.8, 0.8, -s * 0.5); for (let i = 0; i < 7; i++) q(s * (0.15 + 0.008 * i), -0.44 - i * 0.052, 0.19 - i * 0.008, 0.055, 0.9, 1, 1) } }
		})
		G.geo(new THREE.CylinderGeometry(0.055, 0.075, 0.2, 10).translate(0, -0.62, 0.18))
		// the robe, from her shoulders down: pleats run the whole way
		const R = [[0.09, -0.62, 0.7], [0.24, -0.68, 0.6], [0.275, -0.76, 0.62], [0.26, -0.92, 0.78], [0.2, -1.12, 0.8], [0.215, -1.3, 0.8], [0.255, -1.5, 0.86], [0.235, -1.74, 0.9], [0.2, -1.95, 0.95]], ring = ([r, h, d]) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, f = r * (1 + (G.fine ? 0.045 * Math.sin(a * 14) * Math.min(1, (-h - 0.62) * 2.4) : 0)); return [Math.sin(a) * f, h, 0.12 + Math.cos(a) * f * d] })
		for (let i = 1; i < R.length; i++) sheet(G, ring(R[i - 1]), ring(R[i]), p => [p[0], 0.05, p[2] - 0.12])
		for (const s of [-1, 1]) G.geo(tube([[s * 0.25, -0.75, 0.12], [s * 0.31, -0.98, 0.14], [s * 0.24, -1.16, 0.27], [s * 0.06, -1.13, 0.34]], 0.062, G.fine ? 12 : 4, G.fine ? 8 : 4)) // her sleeves, her hands met before her
		G.geo(new THREE.TorusGeometry(0.2, 0.024, 5, G.fine ? 22 : 8).scale(1, 0.8, 1).rotateX(Math.PI / 2).translate(0, -1.13, 0.12))
		// the wings: rows of feathers, the long ones outermost, one lying over the next
		for (const s of [-1, 1]) {
			for (const [row, count, long] of G.fine ? [[0, 9, 0.86], [1, 8, 0.6], [2, 7, 0.36]] : [[0, 5, 0.86]]) for (let i = 0; i < count; i++) {
				const t = i / (count - 1), turn = 0.12 + t * 1.75, l = long * (1 - 0.42 * t); G.as(CARVED, FIGURE, 0.94 + 0.12 * rnd(i, row)) // from nearly upright by her head to hanging by her side
				G.geo(new THREE.SphereGeometry(1, G.fine ? 9 : 5, G.fine ? 7 : 4).scale(G.fine ? 0.088 : 0.15, l / 2, 0.034).translate(0, l / 2, 0).rotateZ(-s * turn).translate(s * (0.24 + 0.05 * t), -0.9 - 0.16 * t, 0.005 + row * 0.04 - i * 0.002))
			}
			G.as(CARVED, FIGURE); G.geo(tube([[s * 0.2, -0.86, 0.1], [s * 0.34, -0.66, 0.12], [s * 0.36, -0.42, 0.08], [s * 0.3, -0.2, 0.04]], 0.05, G.fine ? 12 : 4, G.fine ? 7 : 4)) // the wing's arm
		}
		// the leaves she rises from, row under row like scales, drawing in to a tip
		for (let r = 0; r < 6; r++) { const w = [0.27, 0.31, 0.3, 0.25, 0.18, 0.1][r], h = -1.72 - r * 0.145, m = G.fine ? [7, 8, 7, 6, 5, 3][r] : 3; for (let i = 0; i < m; i++) { const a = (i / (m - 1) - 0.5) * 2.8 + (r % 2 ? 0.12 : -0.12); G.as(CARVED, FIGURE, 0.92 + 0.16 * rnd(i, r + 5)); G.at(T(Math.sin(a) * w, h, 0.02 + Math.cos(a) * w * 0.9).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(0.42)), () => { G.geo(new THREE.SphereGeometry(1, G.fine ? 9 : 5, G.fine ? 7 : 4).scale(0.105, 0.16, 0.034)); if (G.fine) { G.geo(new THREE.SphereGeometry(1, 6, 5).scale(0.016, 0.14, 0.02).translate(0, 0, 0.03)); G.geo(new THREE.SphereGeometry(0.036, 7, 5).scale(1.7, 0.8, 1).translate(0, -0.145, 0.035)) } }) } }
		G.as(CARVED, FIGURE); q(0, -2.5, 0.02, 0.09, 0.9, 1.3, 0.9)
	})
}
function bust(G, x, y, z, turn) { // a curly-headed boy, down to the shoulders
	G.at(T(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn)).scale(new THREE.Vector3(1.35, 1.35, 1.35)), () => {
		const b = (r, a, h, c, sx = 1, sy = 1, sz = 1) => G.geo(new THREE.SphereGeometry(r, G.fine ? 12 : 6, G.fine ? 9 : 4).scale(sx, sy, sz).translate(a, h, c)); G.as(CARVED, TRIMS)
		G.box(-0.24, 0.24, 0, 0.1, -0.16, 0.16); b(0.27, 0, 0.18, 0, 1, 0.72, 0.6); G.geo(new THREE.CylinderGeometry(0.075, 0.1, 0.16, 9).translate(0, 0.4, 0)); b(0.165, 0, 0.58, 0.015, 0.9, 1.08, 0.96); if (!G.fine) return
		b(0.026, 0, 0.565, 0.175); for (const s of [-1, 1]) b(0.05, s * 0.075, 0.535, 0.12); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = 0.62 + 0.13 * (i / 26), r = 0.16 * Math.sqrt(1 - (i / 27) ** 2); if (Math.cos(a) > 0.55 && h < 0.68) continue; b(0.045, Math.sin(a) * r, h, Math.cos(a) * r * 0.95) }
	})
}
function stoneRail(G, x0, x1, z) { // turned balusters between a foot and a coping
	G.as(CARVED, TRIMS); G.box(x0, x1, 0.06, 0.2, z - 0.12, z + 0.12); G.box(x0, x1, 0.82, 0.88, z - 0.1, z + 0.1); G.box(x0, x1, 0.88, 0.96, z - 0.14, z + 0.14)
	const n = Math.round((x1 - x0) / 0.24); for (let i = 0; i < n; i++) G.geo(lathe([[0.075, 0.2], [0.075, 0.25], [0.04, 0.28], [0.085, 0.4], [0.075, 0.5], [0.038, 0.66], [0.036, 0.73], [0.07, 0.77], [0.07, 0.82]], G.fine ? 12 : 5).translate(x0 + (x1 - x0) * (i + 0.5) / n, 0, z))
}
const free = (H, y0, y1, pad) => { // the wall between the openings, side by side
	const edge = [0, K.on(1, 0), K.on(2, 0), K.END], out = []
	for (let k = 0; k < 3; k++) { let x = edge[k] + (k ? 0.02 : 0); for (const h of [...H.filter(h => h.y0 - pad < y1 && h.y1 + pad > y0 && h.x > edge[k] && h.x < edge[k + 1]), { x0: edge[k + 1] - 0.02 + pad, x1: 0 }]) { if (h.x0 - pad - x > 0.1) out.push([x, h.x0 - pad]); x = h.x1 + pad } }
	return out
}
function courses(G, H, y0, y1, n, out, pad) { // stone laid in bands with a groove between two
	const h = (y1 - y0) / n; for (let k = 0; k < n; k++) for (const [a, b] of free(H, y0 + k * h, y0 + (k + 1) * h, pad)) { G.as(CARVED, STONE, 0.95 + 0.1 * rnd(k, Math.round(a * 3))); const y = y0 + k * h; G.mould(a, b, y, [[0, 0.015], [out * 0.8, 0.02], [out, 0.04], [out, h - 0.04], [out * 0.8, h - 0.02], [0, h - 0.015]], false) }
}

function draw(G, panes, shop, sign) {
	const low = K.ground, up = K.windows, M = K.MID, E = K.END, near = G.fine, side = [0, K.on(1, 0), K.on(2, 0)], inside = h => h.kind === 'open' || h.kind === 'rail' || h.kind === 'corner'
	pierce(G, K.STRIP, [...low.map(h => ({ ...h, back: inside(h) ? -0.45 : 0 })), ...up], Y.top - 0.1)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -0.6, -0.1], [x, -0.6, S], [x, Y.top - 0.1, S], [x, Y.top - 0.1, -0.1], [s, 0, 0])

	// ---- the ground floor ----
	for (const [a, b] of free(low, 0, 0.5, 0.02)) { G.as(CARVED, BASE); G.mould(a, b, -1.2, [[0.14, 0], [0.14, 1.62], [0.1, 1.7], [0, 1.72]], false) }
	courses(G, low, 0.55, 3.98, 7, 0.07, 0.27)
	for (const h of low) { G.as(CARVED, TRIMS); bands(G, h, h.y1 - h.rise, [[0.2, 0.27, 0.11]]); scroll(G, h.x, h.y1 + 0.38, 0.22, 0.42, 0.2); for (const s of [-1, 1]) G.mould(...(s < 0 ? [h.x0 - 0.26, h.x0] : [h.x1, h.x1 + 0.26]), h.y1 - h.rise - 0.1, [[0.05, 0], [0.12, 0.03], [0.12, 0.09], [0.07, 0.12]]) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.frieze - 0.12, [[0, 0], [0.05, 0.02], [0.05, 0.07], [0.02, 0.1], [0, 0.1]], false)
	for (const h of low) if (h.side !== 1) { // a panel of linked rings over each arch
		const w = h.x1 - h.x0 + 0.1, a = h.x - w / 2, b = h.x + w / 2; G.as(CARVED, TRIMS); G.frame(a, b, Y.frieze + 0.07, Y.ledge - 0.09, [[0.05, 0], [0.05, 0.035], [0, 0.035], [-0.02, 0]], false); const n = Math.round(w / 0.17); if (near) for (let i = 0; i < n; i++) G.geo(new THREE.TorusGeometry(0.078, 0.02, 4, 12).scale(0.92, 2.05, 1).translate(a + (i + 0.5) * w / n, (Y.frieze + Y.ledge) / 2, S + 0.012))
	}
	G.as(CARVED, TRIMS); G.mould(0, E, Y.ledge, [[0, 0], [0.05, 0.02], [0.07, 0.08], ...curve(0.1, 0.09, 0.24, 0.24, -1, 4), [0.3, 0.26], [0.3, 0.36], [0.26, 0.4], [0, 0.46]], false)
	if (near) for (let x = 0.1; x < E - 0.1; x += 0.2) G.box(x, x + 0.1, Y.ledge + 0.03, Y.ledge + 0.12, S, S + 0.12)
	for (const h of low) {
		const o = side[h.side], a = h.x0 - o, b = h.x1 - o, spring = h.y1 - h.rise
		if (h.side) continue
		const Z = 0.06, top = h.kind === 'way' ? 2.5 : 2.55 // glass, a board over it and more glass in the arch
		G.as(CARVED, BASE); G.box(h.x0, h.x1, -1, 0.08, 0, S + 0.12); shop(0, a, b, 0.1, h.y1, Z, 'food'); G.as(METAL, IRON)
		for (const x of h.kind === 'way' ? [h.x0, h.x, h.x1 - 0.05] : [h.x0, h.x0 + (h.x1 - h.x0) * 0.33, h.x0 + (h.x1 - h.x0) * 0.67, h.x1 - 0.05]) G.box(x, x + 0.05, 0.08, h.y1 - (x > h.x0 && x < h.x1 - 0.06 ? 0 : h.rise), 0.07, 0.15); G.box(h.x0, h.x1, 0.08, 0.16, 0.07, 0.15); G.box(h.x0, h.x1, top - 0.06, top, 0.07, 0.15)
		if (h.kind === 'shop') sign(0, a + 0.04, b - 0.04, top, top + 0.46, 0.2, h.d < 5 ? 'Entrée' : '', 'gilt'); if (h.kind === 'market') sign(0, a + 0.04, b - 0.04, top, top + 0.42, 0.2, 'MARKET', 'market')
	}
	{ // the corner door and the terrace: floors, ceilings, walls, the café's own glass at the back
		const room = (x0, x1, deep, y1) => { const B = -deep; G.as(CARVED, BASE); G.box(x0, x1, -0.6, 0.06, B, S - 0.02); G.as(WALL, STONE); for (const [a, b] of [[x0, x0 + 0.16], [x1 - 0.16, x1]]) G.box(a, b, -0.3, y1 + 0.1, B, -0.02); G.as(CARVED, STONE, 0.8); G.quad([x0, y1, B], [x1, y1, B], [x1, y1, -0.05], [x0, y1, -0.05], [0, -1, 0]); return B }
		const d = K.DOOR, cx = M - side[1], B1 = room(M - d.w / 2 - 0.15, M + d.w / 2 + 0.15, d.deep, 4.25); shop(1, cx - 0.85, cx + 0.85, 0.08, 2.5, B1 + 0.1, 'food'); panes.push([M - 0.85, M + 0.85, 3, 4.2, B1 + 0.1, 5.1, M - 0.85, M + 0.85, 3, 4.2])
		G.as(METAL, DARK); for (const x of [-0.93, -0.03, 0.87]) G.box(M + x, M + x + 0.06, 0.06, 4.2, B1 + 0.1, B1 + 0.2); for (const y of [0.06, 2.42, 3.0]) G.box(M - 0.93, M + 0.93, y, y + 0.07, B1 + 0.1, B1 + 0.2); G.as(METAL, 0xb9b6ae); for (const s of [-1, 1]) G.box(M + s * 0.13 - 0.015, M + s * 0.13 + 0.015, 0.85, 1.55, B1 + 0.2, B1 + 0.25); G.as(PAINTED, 0x8a6d2c); G.box(M - 0.87, M + 0.87, 2.49, 3.0, B1 + 0.1, B1 + 0.23); sign(1, cx - 0.86, cx + 0.86, 2.49, 3.0, B1 + 0.23, 'Entrée', 'gilded')
		const L = K.LOGGIA, x0 = K.on(2, L.d0), x1 = K.on(2, L.d1), B2 = room(x0, x1, L.deep, 4.25), back = [[1.95, 1.5], [4.2, 1.7], [6.3, 1.7], [8.7, 2.1]]
		// the back wall: arches of glass again
		G.as(WALL, STONE, 0.95); let x = x0; for (const [c, w] of [...back.map(([d, w]) => [K.on(2, d), w]), [x1 + 1, 2]]) { G.box(x, Math.min(x1, c - w / 2), 0, 4.25, B2, B2 + 0.2); x = c + w / 2 }
		for (const [d, w] of back) { const c = K.on(2, d), r = w / 2, y0 = 2.75, n = near ? 16 : 6, A = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [c - Math.cos(a) * r, y0 + Math.sin(a) * 0.85, B2 + 0.2] }); G.as(WALL, STONE, 0.95); sheet(G, A, A.map(p => [p[0], 4.25, p[2]]), [0, 0, 1]); shop(2, d - r, d + r, 0.08, 3.6, B2 + 0.08, 'food'); G.as(METAL, DARK); for (const e of [-r, -0.03, r - 0.06]) G.box(c + e, c + e + 0.06, 0.06, e === -0.03 ? 3.58 : 2.8, B2 + 0.08, B2 + 0.18); for (const y of [0.06, 2.45]) G.box(c - r, c + r, y, y + 0.07, B2 + 0.08, B2 + 0.18) }
		// a lamp in every bay, tables with chairs
		for (const h of low) if (h.side === 2) { G.as(METAL, IRON); G.box(h.x - 0.01, h.x + 0.01, 3.62, 4.25, -1.06, -1.04); G.as(GLOWING, 0xf3d9a4); G.geo(new THREE.SphereGeometry(0.15, near ? 14 : 6, near ? 10 : 4).scale(1, 1.15, 1).translate(h.x, 3.48, -1.05)) }
		for (const [d, z] of [[4.15, -0.85], [5.9, -1.25], [8.2, -0.95], [9.2, -1.45]]) { const c = K.on(2, d); G.as(PAINTED, 0x5a3a22); G.geo(new THREE.CylinderGeometry(0.33, 0.33, 0.04, near ? 20 : 8).translate(c, 0.8, z)); G.as(METAL, IRON); G.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6).translate(c, 0.42, z)); G.geo(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 12).translate(c, 0.08, z)); for (const s of [-1, 1]) { const q = c + s * 0.6; G.as(PAINTED, 0x7b4a2a); G.box(q - 0.19, q + 0.19, 0.5, 0.54, z - 0.19, z + 0.19); G.box(q + s * 0.17 - 0.015, q + s * 0.17 + 0.015, 0.54, 0.96, z - 0.18, z + 0.18); if (near) for (const e of [-0.16, 0.16]) for (const f of [-0.16, 0.16]) G.box(q + e - 0.014, q + e + 0.014, 0.06, 0.5, z + f - 0.014, z + f + 0.014) } if (near) { G.as(PAINTED, 0xf0ece2); G.geo(lathe([[0.02, 0.82], [0.034, 0.82], [0.045, 0.89], [0.04, 0.89], [0.02, 0.83]], 10).translate(c + 0.1, 0, z + 0.08)); G.geo(new THREE.CylinderGeometry(0.075, 0.06, 0.012, 14).translate(c - 0.11, 0.828, z - 0.05)) } }
		for (const h of low) if (h.kind === 'rail') stoneRail(G, h.x0, h.x1, 0.05)
		for (const h of low) if (h.kind === 'open' || h.kind === 'corner') { G.as(CARVED, BASE); G.box(h.x0 - 0.15, h.x1 + 0.15, -1, 0.03, S - 0.05, S + 0.42) }
		// what closes the plan's gaps under the sky
		G.as(PAINTED, 0x8d8778); G.box(x0 - 0.1, x1 + 0.1, 14.55, 14.72, B2 - 0.1, S); G.box(M - d.w / 2 - 0.1, M + d.w / 2 + 0.1, 14.55, 14.72, B1 - 0.1, S)
	}

	// ---- the two storeys over it ----
	courses(G, up, Y.f2 + 0.72, 9.18, 9, 0.045, 0.24); courses(G, up, Y.f3 + 0.62, 12.62, 7, 0.045, 0.22)
	up.forEach((o, i) => {
		joinery(G, panes, o, i + 3); const w = o.x1 - o.x0, two = o.f === 2, foot = two ? Y.f2 + 0.1 : Y.f3 + 0.14
		G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, [[0.2, 0], [0.2, 0.075], [0.13, 0.085], [0.12, 0.05], [0.02, 0.05], [0, 0]], true)
		if (!o.door) { G.mould(o.x0 - 0.24, o.x1 + 0.24, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.12, 0.05], [0.12, 0.11], [-0.16, 0.13]]); G.frame(o.x0 + 0.05, o.x1 - 0.05, foot + 0.12, o.y0 - 0.24, [[0.06, 0], [0.05, 0.04], [0, 0.04], [-0.03, 0]], false) }
		if (two) { // a straight hood on two carved blocks, a key between them
			const y = o.y1 + 0.2; for (const s of [-1, 1]) scroll(G, o.x + s * (w / 2 + 0.09), y + 0.34, 0.15, 0.36, 0.17); G.as(CARVED, TRIMS); for (let k = -1; k < 2; k++) G.box(o.x + k * 0.26 - 0.06, o.x + k * 0.26 + 0.06, y + 0.06, y + 0.3, S - 0.02, S + 0.09); G.mould(o.x0 - 0.26, o.x1 + 0.26, y + 0.33, [[0, 0], [0.1, 0.02], [0.13, 0.07], ...curve(0.15, 0.08, 0.27, 0.17, -1, 3), [0.27, 0.23], [0, 0.29]])
		}
	})
	G.as(CARVED, TRIMS); G.mould(0, E, 9.2, [[0, 0], [0.04, 0.01], [0.05, 0.07], [0.02, 0.1], [0.02, 0.32], [0.1, 0.36], [0.24, 0.42], [0.28, 0.44], [0.28, 0.53], [0.2, 0.57], [0, 0.62]], false)
	G.mould(0, E, 12.66, [[0, 0], [0.06, 0.02], [0.09, 0.08], [0.09, 0.13], [0, 0.17]], false)
	// brackets under the string course and, larger and in pairs, under the cornice
	for (let k = 0; k < 3; k++) { const L = K.LEN[k], n = Math.round(L / 0.95); for (let i = 0; i < n; i++) scroll(G, side[k] + (i + 0.5) * L / n, 9.6, 0.15, 0.36, 0.2); const m = Math.round(L / 1.25); for (let i = 0; i < m; i++) for (const s of k === 1 ? [0] : [-0.16, 0.16]) scroll(G, side[k] + (i + 0.5) * L / m + s, Y.cornice + 0.1, 0.17, 0.62, 0.36) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice + 0.08, [[0, 0], [0.4, 0.02], [0.42, 0.09], ...curve(0.44, 0.1, 0.6, 0.26, -1, 5), [0.66, 0.28], [0.66, 0.4], [0.62, 0.45], [0.1, 0.62], [0.1, 1.2], [0.14, 1.22], [0.14, 1.3], [-0.2, 1.32]], false)
	for (const b of K.balconies) { slab(G, b); if (b.side === 0 || b.f === 3) for (const s of [-1, 1]) scroll(G, b.x + s * (b.w / 2 - 0.35), (b.f === 2 ? Y.f2 : Y.f3) - 0.34, 0.26, 0.8, b.out - 0.35) }

	// ---- the corner ----
	for (const x of K.FIGURES) winged(G, x, Y.f2 - 0.34, Math.sign(x - M))
	for (const s of [-1, 1]) for (const [y0, y1] of [[Y.f2 + 0.05, 9.15], [Y.f3 + 0.1, 12.6]]) { const x = M + s * 1.62, n = 8, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { G.as(CARVED, TRIMS, 0.96 + 0.08 * rnd(i, s)); G.mould(x - 0.36, x + 0.36, y0 + i * h, [[0.05, 0.01], [0.12, 0.035], [0.12, h - 0.035], [0.05, h - 0.01]]) } if (y0 < 8 && near) { G.as(CARVED, TRIMS); for (const r of [0.05, 0.12, 0.19]) G.geo(new THREE.TorusGeometry(r, 0.022, 5, 22).translate(x, 8.35, S + 0.135)) } }
	{ // a carved panel over the upper door, the gable, two boys and an urn
		G.as(CARVED, TRIMS); G.frame(M - 0.85, M + 0.85, 12.9, 13.3, [[0.05, 0], [0.05, 0.04], [0, 0.04], [-0.02, 0]], false); if (near) for (let i = -4; i < 5; i++) G.geo(new THREE.TorusGeometry(0.085, 0.024, 4, 12, 4.8).rotateZ(i * 0.9).translate(M + i * 0.17, 13.1 + 0.03 * (i % 2), S + 0.02))
		G.box(M - 2.3, M + 2.3, Y.top - 0.6, Y.top + 0.02, -0.4, S + 0.16); G.at(T(0, 0, 0.12), () => pediment(G, M, Y.top - 0.05, 4.5, 0.82, 0.34)); G.as(CARVED, TRIMS); G.box(M - 0.26, M + 0.26, Y.top + 0.8, Y.top + 1.12, -0.1, S + 0.36)
		G.geo(lathe([[0.02, 0], [0.12, 0], [0.13, 0.05], [0.06, 0.12], [0.06, 0.2], [0.19, 0.34], [0.21, 0.46], [0.13, 0.56], [0.15, 0.62], [0.05, 0.76], [0.06, 0.82], [0.01, 0.95]], near ? 18 : 7).translate(M, Y.top + 1.12, S + 0.1)); for (const s of [-1, 1]) { G.as(CARVED, TRIMS); G.box(M + s * 1.25 - 0.3, M + s * 1.25 + 0.3, Y.top + 0.3, Y.top + 0.72, -0.1, S + 0.36); bust(G, M + s * 1.25, Y.top + 0.72, S + 0.12, s * 0.35) }
	}

	// ---- what has come since: pipes, coolers, lamps, plaques, pots ----
	for (const [x, y1] of [[K.on(2, 0.3), 13.5], [K.on(0, K.LEN[0] - 0.3), 13.5], [K.on(2, 11.15), 13.5]]) { G.as(PAINTED, PIPE); G.geo(tube([[x, y1, S + 0.5], [x, y1 - 0.45, S + 0.14], [x, 9.95, S + 0.12], [x, 9.6, S + 0.38], [x, 9.15, S + 0.38], [x, 8.8, S + 0.12], [x, 5.9, S + 0.12], [x, 5.55, S + 0.4], [x, 5.05, S + 0.38], [x, 4.7, S + 0.17], [x, 0.35, S + 0.2], [x + 0.08, 0.1, S + 0.34]], 0.055, near ? 70 : 24, near ? 8 : 4)); if (near) for (const y of [1.6, 3.4, 7.2, 11.4]) G.geo(new THREE.TorusGeometry(0.062, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.14)) }
	for (const [x, y, k] of [[K.on(2, 6.78), 7.0, 2], [K.on(2, 6.78), 7.72, 0], [M - 1.45, 11.6, 2], [K.off(0, 2.6), 7.9, 1], [K.off(0, 4.75), 7.6, 0], [K.off(0, 9.1), 11.5, 1]]) cooler(G, x, y, k)
	G.as(PAINTED, 0x6d6657); if (near) for (const h of low) for (const x of [h.x0 - 0.42, ...(h.kind === 'market' ? [] : [h.x1 + 0.42])]) if (h.side !== 1 && x > 0.2 && x < E - 0.5) { G.box(x - 0.13, x + 0.13, 3.72, 3.8, S + 0.06, S + 0.3) }
	{ const o = side[2]; sign(2, 0.36, 1.06, 2.25, 2.62, S + 0.11, 'N. Rəfibəyli 24', 'plaque'); sign(0, K.LEN[0] - 1.12, K.LEN[0] - 0.42, 2.7, 2.95, S + 0.11, 'Rəsul Rza küçəsi', 'street') }
	for (const [x, z, k] of [[K.on(2, 3.15), 0.75, 1], [K.on(2, 7.1), 0.75, 2], [M - 1.7, 0.85, 3]]) { G.as(PAINTED, 0x24262a); G.geo(lathe([[0.02, 0], [0.19, 0], [0.26, 0.46], [0.29, 0.47], [0.29, 0.54], [0.22, 0.54]], near ? 18 : 7).translate(x, 0, z)); G.as(METAL, 0x5b4028); G.box(x - 0.02, x + 0.02, 0.5, 0.75, z - 0.02, z + 0.02); foliage(G, near ? 420 : 160, k, (a, b, c) => { const u = a * 6.283, v = Math.acos(2 * b - 1), r = 0.34 * Math.cbrt(0.35 + 0.65 * c); return [x + Math.cos(u) * Math.sin(v) * r, 1.02 + Math.cos(v) * r * 1.15, z + Math.sin(u) * Math.sin(v) * r] }, 0.05) }
}

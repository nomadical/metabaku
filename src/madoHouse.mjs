// Draws the four-storey house over the café Mado and the narrow one beside it (layout and sources: madoHouseCore.mjs) with the
// parts of the house of scrolls, which is one work with them; its own are the columned doorway under a broken pediment with a
// cartouche, the glazed balcony and the glass terrace on the roof.
import * as THREE from 'three'
import * as K from './madoHouseCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { TINT, potted, stoneRail } from './grooved.mjs?v=1'
import { lathe } from './xaqani.mjs?v=1'
import { street, storeys, pipe } from './scrollHouse.mjs?v=1'
import { builder, finish, scroll, tube, curve, column, cooler, foliage, STONE, TRIMS, IRON, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=1'

const S = SKIN, Y = K.Y, STEEL = 0x6f7c8c, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RZ = a => new THREE.Matrix4().makeRotationZ(a)
// sign(wall, x0, x1, y0, y1, z, name, look), x along that wall -> as reliefKit.mjs' finish()
export function buildMadoHouse({ at, y, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, sign); draw(far, [], () => {})
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.2, Y.f2, 9], deep: 4.3 }); house.group.name = 'mado-house'; return house
}
// the doorway: a column on either side, half a pediment on each, a cartouche with leaves between them
function doorway(G, h) {
	const near = G.fine, c = h.x, w = h.w / 2 + 0.3
	for (const s of [-1, 1]) {
		column(G, c + s * w, 0, 4.12, 0.17); G.as(CARVED, TRIMS); const x = c + s * w
		G.box(x - 0.32, x + 0.32, 4.1, 4.34, S, S + 0.44); G.mould(x - 0.32, x + 0.32, 4.34, [[0, 0], [0.04, 0.02], [0.06, 0.08], ...curve(0.07, 0.09, 0.16, 0.18, -1, 3), [0.18, 0.2], [0.18, 0.26], [0, 0.28]], true, S + 0.44)
		G.at(T(x + s * 0.5, 4.62, 0).multiply(RZ(s * -0.5)), () => { const [a, b] = s < 0 ? [0, 0.86] : [-0.86, 0]; G.box(a, b, 0, 0.12, S, S + 0.5); G.box(a, b, 0.12, 0.2, S, S + 0.6); G.box(a, b, 0.2, 0.25, S, S + 0.64) }) // the slope, broken off short of the middle
		G.tri([x + s * 0.42, 4.6, S + 0.2], [x - s * 0.3, 4.6, S + 0.2], [x - s * 0.3, 5, S + 0.2], [0, 0, 1])
	}
	const z = S + 0.3, y = 5.05; G.as(CARVED, TRIMS)
	G.box(c - 0.36, c + 0.36, 4.3, 5.7, S, z - 0.02); G.geo(new THREE.SphereGeometry(1, near ? 22 : 7, near ? 16 : 5).scale(0.24, 0.5, 0.15).translate(c, y, z)); if (near) { G.geo(new THREE.TorusGeometry(1, 0.1, 7, 34).scale(0.29, 0.56, 0.6).translate(c, y, z + 0.03)); for (const e of [-0.07, 0.07]) G.box(c + e - 0.018, c + e + 0.018, y - 0.25, y + 0.25, z + 0.12, z + 0.17); G.box(c - 0.07, c + 0.07, y - 0.02, y + 0.02, z + 0.12, z + 0.17) } // two letters twined on the shield
	for (const s of [-1, 1]) {
		const spiral = (cx, cy, r, turns, a0, dir, k) => { const n = near ? 18 : 6; G.geo(tube(Array.from({ length: n + 1 }, (_, i) => { const q = i / n, a = a0 + dir * turns * 6.283 * q, l = r * (1 - 0.8 * q); return [c + s * (cx + Math.cos(a) * l), cy + Math.sin(a) * l, z + 0.06 + 0.06 * q] }), k, near ? 36 : 8, near ? 7 : 3)) }
		spiral(0.3, y + 0.56, 0.19, 1.3, 2.6, -1, 0.042); spiral(0.36, y - 0.42, 0.17, 1.2, 1.2, 1, 0.038)
		G.geo(tube([[c + s * 0.3, y + 0.42, z + 0.05], [c + s * 0.42, y + 0.16, z + 0.08], [c + s * 0.36, y - 0.1, z + 0.08], [c + s * 0.42, y - 0.3, z + 0.05]], 0.05, near ? 20 : 6, near ? 7 : 3))
		if (near) for (let i = 0; i < 7; i++) G.geo(new THREE.SphereGeometry(1, 8, 5).scale(0.045, 0.13, 0.05).rotateZ(s * (-0.5 - i * 0.2)).translate(c + s * (0.5 + 0.05 * Math.sin(i)), y + 0.34 - i * 0.14, z - 0.05)) // leaves down its sides
	}
	scroll(G, c, y + 0.98, 0.34, 0.42, 0.42); G.as(CARVED, TRIMS); if (near) for (let i = -2; i < 3; i++) G.geo(new THREE.SphereGeometry(1, 8, 5).scale(0.045, 0.14, 0.05).rotateZ(-i * 0.45).translate(c + i * 0.075, y - 0.66 + Math.abs(i) * 0.035, z + 0.05))
}
function letters(G, sign, h, name) { // on two rods, clear of the wall
	const near = G.fine; G.as(METAL, 0xa79a7c); for (const y of [3.38, 3.72]) G.geo(new THREE.CylinderGeometry(0.018, 0.018, h.w + 0.1, near ? 8 : 4).rotateZ(Math.PI / 2).translate(h.x, y, S + 0.02))
	const o = K.on(h.side, 0); sign(h.side, h.x - o - 1.6, h.x - o + 1.6, 3.22, 3.88, S + 0.09, name, 'mado')
}
function draw(G, panes, sign) {
	const near = G.fine, E = K.END; street(G, K); storeys(G, K, panes)
	doorway(G, K.ground[K.DOOR]); letters(G, sign, K.ground[0], 'MADO'); letters(G, sign, K.ground[3], 'MADO')
	for (const h of K.ground) if (h.rail) stoneRail(G, h.x0, h.x1, 0.02)
	for (const [i, h] of K.ground.entries()) if (i === 0 || i > 3) scroll(G, h.x, Y.open + 0.06, 0.26, 0.5, 0.24)
	// ---- the balcony someone has glazed: a slab on brackets, a pale parapet, white frames all round
	{ const b = K.BOX, x = K.on(b.side, K.AXES[b.side][b.i]), x0 = x - b.w / 2, x1 = x + b.w / 2, z = S + b.out, F = 0xe9e8e3; G.as(CARVED, TRIMS); G.box(x0, x1, b.y0 - 0.22, b.y0, S - 0.02, z); for (const s of [-1, 1]) scroll(G, x + s * (b.w / 2 - 0.4), b.y0 - 0.2, 0.24, 0.7, b.out - 0.25)
		G.as(PAINTED, 0xd9ccb0); G.box(x0, x1, b.y0, b.y0 + 0.85, S - 0.02, z - 0.04); G.as(PAINTED, 0x9a8f7c); G.box(x0 - 0.1, x1 + 0.1, b.y1, b.y1 + 0.08, S - 0.02, z + 0.12); panes.push([x0 + 0.06, x1 - 0.06, b.y0 + 0.9, b.y1 - 0.05, z - 0.06, 7.7, x0, x1, b.y0 + 0.85, b.y1])
		G.as(PAINTED, F); for (let i = 0; i < 5; i++) { const q = x0 + (b.w - 0.07) * i / 4; G.box(q, q + 0.07, b.y0 + 0.85, b.y1, z - 0.08, z) } for (const y of [b.y0 + 0.85, b.y1 - 0.62, b.y1 - 0.07]) G.box(x0, x1, y, y + 0.07, z - 0.08, z); G.as(PAINTED, 0x6f8591); for (const e of [x0 + 0.03, x1 - 0.03]) G.box(e - 0.01, e + 0.01, b.y0 + 0.9, b.y1 - 0.06, S, z - 0.08) }
	// ---- the terrace on the roof, along the front and the side: grey posts, panes of pale blue glass, a flat roof
	{ const y = Y.top + 0.35, top = y + 2.65, a = 0.4, b = K.on(2, 0) - 0.2, c = K.on(1, 0); G.as(METAL, STEEL); G.box(a, c - 0.02, top, top + 0.2, -4.2, 0.35); G.box(c - 0.02, b, top, top + 0.2, -4.2, 0.35); G.as(PAINTED, 0xd9c8a4); G.quad([a, top - 0.01, -4.2], [c - 0.02, top - 0.01, -4.2], [c - 0.02, top - 0.01, 0.3], [a, top - 0.01, 0.3], [0, -1, 0]); G.quad([c - 0.02, top - 0.01, -4.2], [b, top - 0.01, -4.2], [b, top - 0.01, 0.3], [c - 0.02, top - 0.01, 0.3], [0, -1, 0])
		for (const [p, q, n] of [[a, c - 0.1, 3], [c + 0.1, b, 5]]) for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; G.as(METAL, STEEL); G.box(x - 0.07, x + 0.07, y - 0.4, top, -0.14, 0); if (i < n) { const e = p + (q - p) * (i + 1) / n; G.as(PAINTED, 0x9cc3d2); G.box(x + 0.09, e - 0.09, y - 0.1, y + 0.95, -0.09, -0.06); G.as(METAL, STEEL); G.box(x, e, y + 0.95, y + 1, -0.11, -0.04) } }
		if (near) for (let x = c + 1.8; x < b - 0.5; x += 3.2) { G.as(METAL, IRON); G.box(x - 0.006, x + 0.006, top - 0.55, top, -1.4, -1.388); G.as(GLOWING, 0xffe1ac); G.geo(new THREE.SphereGeometry(0.13, 12, 8).translate(x, top - 0.65, -1.394)) } }
	for (const x of [K.on(1, 0) + 0.2, K.on(2, 0) - 0.05, E - 0.18]) pipe(G, x)
	;[[1, 12.75, 7.1], [1, 4.75, 14.7], [2, 3.7, 7.3], [2, 3.75, 11.2]].forEach(([k, d, y], i) => cooler(G, K.on(k, d), y, i + 6))
	if (near) { G.as(PAINTED, 0xc9b98f); for (const h of K.ground) for (const x of [h.x0 - 0.25, h.x1 + 0.25]) if (h !== K.ground[K.DOOR]) G.box(x - 0.17, x + 0.17, 2.95, 3.03, S + 0.1, S + 0.38) } // long yellowish floodlights
	{ const b = K.balconies[0], z = S + b.out - 0.42; for (const s of [-1, 1]) { const x = b.x + s * (b.w / 2 - 0.6); G.as(PAINTED, 0x9a5638); G.box(x - 0.3, x + 0.3, Y.f2, Y.f2 + 0.2, z - 0.1, z + 0.1); foliage(G, near ? 170 : 50, s + 31, (p, q, r) => [x + (p - 0.5) * 0.62, Y.f2 + 0.2 + q * 0.3, z + (r - 0.5) * 0.26], 0.045) } }
	for (const [i, h] of [[1, 0], [2, 0.1], [3, 0], [5, 0]].entries()) { const g = K.ground[h[0]], x = g.x0 - (h[0] === 1 ? 0.95 : 0.35); G.as(PAINTED, 0xe6e3da); potted(G, x, 1.05, i + 61, 0xe6e3da) } // laurels in white pots
	G.as(CARVED, TRIMS)
}

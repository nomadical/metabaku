// Draws the Sapphire City Hotel and the narrow house beside it on Nizami Street (layout and sources: sapphireHousesCore.mjs)
// with the parts of reliefKit.mjs; their own are the carved doors behind iron, the canopy on its brackets, the glazed bay under
// an open balcony and the café's glass house.
import * as THREE from './three.mjs?v=1'
import { HOTEL as H, LINK as L } from './sapphireHousesCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { TINT, potted } from './grooved.mjs?v=1'
import { front, pierce, curve, tube, scroll, bands, round, balusters, cooler, foliage, plants, joinery, STONE, TRIMS, BASE, IRON, WOOD, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'

const S = SKIN, INKY = 0x17181a, STEEL = 0x3f3a36, DOORS = 0x573619
export const SAPPHIRE_NAMES = [['SAPPHIRE CITY', 'brass'], ...[...'HOTEL'].map(c => [c, 'brass']), ['CASUAL BRASSERIE', 'bare']]
// sign(x0, x1, y0, y1, z, name, look), shop(x0, x1, y0, y1, z, kind): lettering and glass (nizami.mjs) -> as reliefKit.mjs' front()
export function buildSapphire({ at, y, sign }) {
	return front('sapphire', H.STRIP, { tint: { ...TINT, [WOOD]: 0x86502a }, at, y, wash: [4.6, H.Y.f2, 5], paint: (G, panes, on) => hotel(G, panes, on(sign)) })
}
export function buildBrasserie({ at, y, shop, sign }) {
	return front('brasserie', L.STRIP, { tint: { [STONE]: 0xd2b28a, [TRIMS]: 0xdabd98, [BASE]: 0xb4956c, [WOOD]: 0x4b4038 }, at, y, wash: [4.2, L.Y.f2, 4], paint: (G, panes, on) => link(G, panes, on(shop), on(sign)) })
}
const LEDGE = [[0, 0], [0.05, 0.02], [0.07, 0.08], [0.07, 0.15], ...curve(0.1, 0.16, 0.22, 0.27, -1, 4), [0.27, 0.29], [0.27, 0.38], [0.22, 0.42], [0, 0.47]]
// stones laid one on another with a groove between two
function stack(G, a, b, y0, y1, out = 0.07, high = 0.42) {
	const n = Math.max(1, Math.round((y1 - y0) / high)), h = (y1 - y0) / n
	for (let i = 0; i < n; i++) { G.as(CARVED, STONE, 0.96 + 0.07 * (((i * 7 + a * 5) | 0) % 3) / 2); G.mould(a + out, b - out, y0 + i * h, [[0, 0.012], [out * 0.75, 0.018], [out, 0.04], [out, h - 0.04], [out * 0.75, h - 0.018], [0, h - 0.012]]) }
}
const ends = (G, E, top) => { G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -1, -0.1], [x, -1, S], [x, top, S], [x, top, -0.1], [s, 0, 0]) }
const sillOf = (G, o) => { G.as(CARVED, TRIMS); G.mould(o.x0 - 0.2, o.x1 + 0.2, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.13, 0.05], [0.13, 0.11], [-0.16, 0.13]]) }
const slab = (G, x0, x1, y, o) => { G.as(CARVED, TRIMS); round(G, x0 + 0.1, x1 - 0.1, y - 0.28, [[0, 0], [o - 0.18, 0], [o - 0.16, 0.05], ...curve(o - 0.14, 0.06, o - 0.04, 0.14, -1, 4), [o, 0.17], [o, 0.26], [0, 0.28]], o - 0.12) }

// one carved leaf: iron scrolls before the glass above, two panels below
function leaf(G, panes, x0, x1, seed) {
	const near = G.fine, c = (x0 + x1) / 2, z = 0.1, top = 2.28, B = (a, b, p, q, e = z, g = z + 0.07) => G.box(a, b, p, q, e, g); G.as(PAINTED, DOORS, 0.92 + 0.16 * ((seed * 0.37) % 1))
	B(x0, x0 + 0.13, 0.05, top); B(x1 - 0.13, x1, 0.05, top); B(x0 + 0.13, x1 - 0.13, 0.05, 0.24); B(x0 + 0.13, x1 - 0.13, 0.84, 1); B(x0 + 0.13, x1 - 0.13, top - 0.13, top); B(x0 + 0.13, x1 - 0.13, 0.24, 0.84, z, z + 0.025)
	panes.push([x0 + 0.13, x1 - 0.13, 1, top - 0.13, z + 0.02, seed, x0, x1, 0, 3.1])
	if (!near) return
	for (const e of [[x0 + 0.2, x1 - 0.2, 0.31, 0.77]]) { G.frame(...e, [[0.05, 0], [0.04, 0.03], [0, 0.03], [-0.03, 0]], false, z + 0.025); G.box(e[0] + 0.07, e[1] - 0.07, e[2] + 0.07, e[3] - 0.07, z + 0.02, z + 0.055) }
	G.as(METAL, IRON); const w = (x1 - x0) / 2 - 0.13, ring = (x, y, r, turn = 6.283, from = 0) => G.geo(new THREE.TorusGeometry(r, 0.0085, 4, 18, turn).rotateZ(from).translate(x, y, z + 0.055))
	for (const x of [c - w * 0.5, c, c + w * 0.5]) G.box(x - 0.007, x + 0.007, 1, top - 0.13, z + 0.045, z + 0.06)
	for (const y of [1.28, 1.88]) for (const s of [-1, 1]) { ring(c + s * w * 0.46, y, w * 0.4, 5, s > 0 ? 2.6 : -1.2); ring(c + s * w * 0.42, y + 0.02, w * 0.2, 4.4, s > 0 ? 0 : 1.8) }
	ring(c, 1.58, w * 0.42); G.geo(new THREE.SphereGeometry(0.035, 8, 6).translate(c, 1.58, z + 0.06)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; G.geo(new THREE.SphereGeometry(1, 6, 4).scale(w * 0.15, 0.02, 0.01).rotateZ(a).translate(c + Math.cos(a) * w * 0.24, 1.58 + Math.sin(a) * w * 0.24, z + 0.06)) }
}
function doors(G, panes, h, k) {
	const near = G.fine, w = (h.x1 - h.x0 - 0.2) / h.leaves, z = 0.1; G.as(PAINTED, DOORS); for (const [a, b, c, d] of [[h.x0, h.x0 + 0.1, 0, h.y1], [h.x1 - 0.1, h.x1, 0, h.y1], [h.x0, h.x1, 2.28, 2.42], [h.x0, h.x1, h.y1 - 0.12, h.y1]]) G.box(a, b, c, d, 0.05, 0.22)
	for (let i = 0; i < h.leaves; i++) leaf(G, panes, h.x0 + 0.1 + i * w + 0.006, h.x0 + 0.1 + (i + 1) * w - 0.006, k * 5 + i + 3)
	panes.push([h.x0 + 0.1, h.x1 - 0.1, 2.42, h.y1 - 0.12, z, k + 21, h.x0, h.x1, 0, h.y1]) // over them a long pane behind iron waves
	if (near) { G.as(METAL, IRON); const n = Math.round((h.x1 - h.x0) / 0.5), q = (h.x1 - h.x0 - 0.2) / n; for (let i = 0; i < n; i++) { const c = h.x0 + 0.1 + (i + 0.5) * q; for (const s of [-1, 1]) { G.geo(tube([[c - q / 2, 2.71 - s * 0.2, z + 0.05], [c - q * 0.15, 2.71 - s * 0.05, z + 0.05], [c + q * 0.15, 2.71 + s * 0.05, z + 0.05], [c + q / 2, 2.71 + s * 0.2, z + 0.05]], 0.01, 10, 4)); G.geo(new THREE.TorusGeometry(0.075, 0.009, 4, 16, 5).rotateZ(s).translate(c, 2.71 + s * 0.15, z + 0.05)) } } }
	G.as(METAL, 0xa98a4c); for (let i = 1; i < h.leaves; i += 2) for (const s of [-1, 1]) G.box(h.x0 + 0.1 + i * w + s * 0.07 - 0.012, h.x0 + 0.1 + i * w + s * 0.07 + 0.012, 0.95, 1.3, 0.17, 0.22)
	G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, 0.05, 0, S + 0.12)
}
function lantern(G, x, y, z) { // it hangs from y
	const near = G.fine; G.as(METAL, INKY); G.box(x - 0.008, x + 0.008, y - 0.14, y, z - 0.008, z + 0.008); G.geo(new THREE.ConeGeometry(0.14, 0.12, near ? 6 : 4).translate(x, y - 0.18, z)); G.geo(new THREE.CylinderGeometry(0.075, 0.05, 0.04, 6).translate(x, y - 0.5, z)); G.as(GLOWING, 0xffe0a8); G.geo(new THREE.CylinderGeometry(0.105, 0.07, 0.24, near ? 6 : 4).translate(x, y - 0.36, z))
}
function canopy(G, sign) { // black iron: a board with the name, a crest, a sloping top, two tall brackets down the piers
	const { x, w, out, y0, y1 } = H.CANOPY, near = G.fine, a = x - w / 2, b = x + w / 2, z = S + out, bar = (P, r = 0.014, n = 16) => G.geo(tube(P, r, near ? n : Math.ceil(n / 4), near ? 6 : 3))
	G.as(PAINTED, INKY); G.box(a, b, y0, y1, z - 0.05, z); for (const e of [a, b - 0.05]) G.box(e, e + 0.05, y0, y1, S - 0.02, z - 0.05); G.quad([a, y1 + 0.18, S], [b, y1 + 0.18, S], [b, y1, z], [a, y1, z], [0, 0.99, 0.12]); G.quad([a, y0 + 0.08, S], [b, y0 + 0.08, S], [b, y0 + 0.08, z], [a, y0 + 0.08, z], [0, -1, 0])
	G.as(METAL, INKY); for (const y of [y0 - 0.02, y1 - 0.02]) G.box(a - 0.03, b + 0.03, y, y + 0.045, z - 0.02, z + 0.03)
	const n = near ? 46 : 12, c = w / n; for (let i = 0; i < n; i++) { const q = a + (i + 0.5) * c; if (near) { G.geo(new THREE.TorusGeometry(c * 0.4, 0.008, 4, 12, Math.PI).rotateZ(Math.PI).translate(q, y0 - 0.02, z)); G.geo(new THREE.SphereGeometry(0.014, 5, 4).translate(q, y0 - 0.03 - c * 0.4, z)) } else G.box(q - c * 0.3, q + c * 0.3, y0 - 0.07, y0 - 0.02, z - 0.01, z) } // a fringe under the board
	for (const s of [-1, 1]) { const e = x + s * (w / 2 - 0.42); G.box(e - 0.025, e + 0.025, 1.75, y0 + 0.05, S + 0.02, S + 0.06); bar([[e, 1.95, S + 0.05], [e, 2.5, S + 0.12], [e, 3.1, S + 0.5], [e, y0 + 0.02, z - 0.12]], 0.022, 24); bar([[e, 1.75, S + 0.04], [e, 1.62, S + 0.12], [e, 1.72, S + 0.2], [e, 1.83, S + 0.13]], 0.015, 14)
		if (near) for (const [h, d, r] of [[3.25, 0.22, 0.19], [3.32, 0.66, 0.12], [2.75, 0.15, 0.11], [3.4, 1, 0.07], [2.4, 0.09, 0.05]]) { G.geo(new THREE.TorusGeometry(r, 0.012, 5, 22, Math.PI * 1.7).rotateY(Math.PI / 2).translate(e, h, S + d)); G.geo(new THREE.TorusGeometry(r * 0.5, 0.01, 4, 16, Math.PI * 1.5).rotateY(Math.PI / 2).translate(e, h, S + d)) } }
	sign(x - 1.75, x + 1.75, y0 - 0.07, y1 + 0.07, z + 0.012, 'SAPPHIRE CITY', 'brass')
	const p = x - w / 2 + 0.72; G.as(PAINTED, INKY); G.box(p - 0.15, p + 0.15, 1.5, 3.02, S + 0.1, S + 0.13); [...'HOTEL'].forEach((l, i) => sign(p - 0.8, p + 0.8, 2.7 - i * 0.29, 3 - i * 0.29, S + 0.125, l, 'brass'))
	for (const q of [a + 0.12, x, b - 0.12]) lantern(G, q, y0 + (q === x ? 0.08 : -0.03), q === x ? S + 0.75 : z - 0.06)
}
function hotel(G, panes, sign) {
	const near = G.fine, { Y, END: E, ground: low, windows: up } = H; pierce(G, H.STRIP, [...low, ...up], Y.top - 0.15); ends(G, E, Y.top - 0.15)
	// ---- the foot and the banded ground floor, a bracket over every doorway
	{ let x = 0; for (const h of [...low, null]) { const a = h ? h.x0 - 0.16 : E; G.as(CARVED, BASE); G.mould(x, a, -1.2, [[0.14, 0], [0.14, 1.66], [0.1, 1.74], [0, 1.76]], true); stack(G, x + (x ? 0.02 : 0), a - (h ? 0.02 : 0), 0.58, Y.beam - 0.36, 0.09, 0.4); x = h ? h.x1 + 0.16 : E } }
	low.forEach((h, k) => { doors(G, panes, h, k); G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, 0, h.y1, [[0.16, 0], [0.16, 0.06], [0.04, 0.075], [0, 0.03], [0, 0]]); scroll(G, h.x, Y.beam + 0.05, 0.36, 0.6, 0.3); for (const s of [-1, 1]) scroll(G, h.x + s * (h.w / 2 - 0.1), Y.beam + 0.05, 0.2, 0.32, 0.2) })
	G.as(CARVED, TRIMS); G.mould(0, E, Y.beam, [[0, 0], [0.08, 0.01], [0.08, 0.16], [0.12, 0.18], [0.12, 0.24], [0.2, 0.32], [0.2, 0.4], [0, 0.45]], false)
	// ---- three storeys: banded strips by the windows and at the ends, smooth wall with sunk panels between them
	G.mould(0, E, Y.f3 - 0.5, LEDGE, false); G.mould(0, E, Y.f4 - 0.42, LEDGE.map(([a, b]) => [a * 0.7, b * 0.8]), false)
	const parts = [[Y.f2 + 0.08, Y.f3 - 0.54], [Y.f3 + 0.02, Y.f4 - 0.46], [Y.f4 + 0.02, Y.cornice - 0.1]]
	parts.forEach(([y0, y1], k) => {
		const row = up.filter(o => o.f === k + 2); for (const [a, b] of [[0, 0.62], [E - 0.62, E], ...row.flatMap(o => [[o.x0 - 0.82, o.x0 - 0.24], [o.x1 + 0.24, o.x1 + 0.82]])]) stack(G, a, b, y0 + (k ? 0 : 0.6), y1, 0.05)
		G.as(CARVED, TRIMS); for (let i = 1; i < row.length; i++) { const a = row[i - 1].x1 + 1.05, b = row[i].x0 - 1.05; if (b - a > 0.5) G.frame(a, b, y0 + 0.95, y1 - 0.35, [[0.045, 0], [0.04, 0.03], [0, 0.03], [-0.03, 0]], false) }
	})
	G.mould(0, E, Y.f2 + 0.62, [[0, 0], [0.05, 0.01], [0.08, 0.05], [0.08, 0.1], [0, 0.13]], false)
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, f: 2 }, i + 41); G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, [[0.17, 0], [0.17, 0.06], [0.05, 0.075], [0.02, 0.03], [0, 0.03], [0, 0]], true); if (!o.door) sillOf(G, o)
		if (o.f === 2) { G.mould(o.x0 - 0.24, o.x1 + 0.24, o.y1 + 0.18, [[0, 0], [0.05, 0.02], [0.13, 0.09], [0.13, 0.15], [0, 0.19]]); if (!o.door) G.frame(o.x0 - 0.1, o.x1 + 0.1, Y.f2 + 0.12, o.y0 - 0.22, [[0.05, 0], [0.04, 0.035], [0, 0.035], [-0.03, 0]], false) }
		else if (o.hood) { // a curved hood on two small brackets
			const r = o.w / 2 + 0.42, y = o.y1 + 0.3; for (const s of [-1, 1]) scroll(G, o.x + s * (r - 0.02), y + 0.02, 0.2, 0.42, 0.2); G.as(CARVED, TRIMS); G.mould(o.x - r - 0.14, o.x + r + 0.14, y, [[0, 0], [0.1, 0.02], [0.18, 0.07], [0.22, 0.09], [0.22, 0.15], [0, 0.17]]); bands(G, { x0: o.x - r + 0.12, x1: o.x + r - 0.12, y1: y + 0.62, rise: 0.46 }, null, [[0, 0.1, 0.12], [0.1, 0.16, 0.2], [0.16, 0.21, 0.24]]); scroll(G, o.x, y + 0.56, 0.2, 0.34, 0.16)
		} else { scroll(G, o.x, o.y1 + 0.5, 0.26, 0.42, 0.2); G.as(CARVED, TRIMS); for (const s of [-1, 1]) { G.box(o.x + s * 0.33 - 0.17, o.x + s * 0.33 + 0.17, o.y1 + 0.18, o.y1 + 0.26, S, S + 0.1); if (near) G.geo(new THREE.SphereGeometry(1, 10, 6).scale(0.13, 0.075, 0.05).rotateZ(s * -0.35).translate(o.x + s * 0.28, o.y1 + 0.33, S + 0.04)) } }
	})
	for (const b of H.balconies) {
		const y = Y['f' + b.f], z = S + b.out - 0.1; slab(G, b.x0, b.x1, y, b.out); balusters(G, b.x0 + 0.05, b.x1 - 0.05, y, z); plants(G, b.x0 + 0.25, b.x1 - 0.15, y + 0.78, z - 0.04, b.f + (b.i ?? 5))
		if (b.f === 2) { for (const x of [b.x0 + 0.35, b.x1 - 0.35]) scroll(G, x, y - 0.26, 0.42, 0.85, b.out - 0.25) // the long one: two great brackets, rings of petals in its rail
			const n = 9; G.as(METAL, 0x9b8a58); if (near) for (let i = 0; i < n; i++) { const c = b.x0 + (b.x1 - b.x0) * (i + 0.5) / n; for (const r of [0.2, 0.08]) G.geo(new THREE.TorusGeometry(r, 0.012, 5, 22).translate(c, y + 0.5, z + 0.02)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.05, 0.022, 0.012).rotateZ(a).translate(c + Math.cos(a) * 0.14, y + 0.5 + Math.sin(a) * 0.14, z + 0.025)) } } }
	}
	canopy(G, sign)
	// ---- the cornice on its small blocks, the parapet with low posts
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, [[0, 0], [0.06, 0.02], [0.09, 0.09], [0.05, 0.12], [0.05, 0.34], ...curve(0.1, 0.36, 0.22, 0.46, -1, 4), [0.44, 0.49], [0.46, 0.57], ...curve(0.48, 0.58, 0.6, 0.72, -1, 4), [0.65, 0.74], [0.65, 0.84], [0.6, 0.88], [0.08, 0.98], [0.08, 1.24], [0.12, 1.27], [0.12, 1.36], [-0.3, 1.4]], false)
	{ const n = near ? 48 : 24; for (let i = 0; i < n; i++) { const x = (i + 0.5) * E / n; G.box(x - 0.09, x + 0.09, Y.cornice + 0.2, Y.cornice + 0.48, S, S + 0.36) } } for (const x of [0.4, ...H.AXES.map(x => x - 1.6), E - 0.4]) G.box(x - 0.34, x + 0.34, Y.top - 0.4, Y.top + 0.2, S - 0.5, S + 0.18)
	// ---- the terrace on the roof: a steel frame, panes, cream cloth over it
	{ const y = Y.top - 0.05, top = Y.roof, a = 0.45, b = E - 0.45, n = 6, F = 0x2f4038; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; G.as(METAL, F); G.box(x - 0.045, x + 0.045, y - 0.4, top, -0.62, -0.53); G.box(x - 0.04, x + 0.04, top + 0.02, top + 0.1, -4.4, -0.53); if (i < n) panes.push([x + 0.045, x + (b - a) / n - 0.045, y, top, -0.58, 60 + i * 1.7, a, b, y, top]) }
		G.as(METAL, F); for (const h of [y + 0.95, top]) G.box(a, b, h, h + 0.08, -0.62, -0.53); G.as(PAINTED, 0xe5d9bd); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n + 0.05, q = p + (b - a) / n - 0.1; G.quad([p, top + 0.12, -4.4], [q, top + 0.12, -4.4], [q, top + 0.12, -0.5], [p, top + 0.12, -0.5], [0, 1, 0]); G.quad([p, top + 0.11, -4.4], [q, top + 0.11, -4.4], [q, top + 0.11, -0.5], [p, top + 0.11, -0.5], [0, -1, 0]) }
		for (const [x, s] of [[a, -1], [b, 1]]) G.quad([x, y - 0.5, -4.4], [x, y - 0.5, -0.58], [x, top + 0.1, -0.58], [x, top + 0.1, -4.4], [s, 0, 0]) }
	// ---- what has come since
	for (const x of H.PIPES) { G.as(PAINTED, 0xd8c8a4); G.geo(tube([[x, Y.cornice - 0.1, S + 0.4], [x, Y.cornice - 0.6, S + 0.13], [x, Y.f4 + 0.3, S + 0.13], [x, Y.f4 - 0.1, S + 0.34], [x, Y.f4 - 0.8, S + 0.13], [x, Y.f3 + 0.3, S + 0.13], [x, Y.f3 - 0.2, S + 0.4], [x, Y.f3 - 1, S + 0.13], [x, 4.9, S + 0.13], [x, 4.1, S + 0.34], [x, 3.4, S + 0.17], [x, 0.4, S + 0.22], [x + 0.06, 0.1, S + 0.36]], 0.058, near ? 80 : 24, near ? 8 : 4)); if (near) for (const y of [1.7, 3, 6.5, 10.6, 14.4]) G.geo(new THREE.TorusGeometry(0.066, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.14)) }
	G.as(PAINTED, 0x1f2a3a); G.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.02, near ? 20 : 8).rotateX(Math.PI / 2).translate(11.75, 2.6, S + 0.11)) // the number, round and dark
	if (near) { G.as(PAINTED, 0xb49a62); for (const o of up) if (o.f > 2 && !o.door) G.box(o.x - 0.13, o.x + 0.13, o.y0 - 0.36, o.y0 - 0.28, S + 0.05, S + 0.25) } // brass floodlights under the sills
	H.POTS.forEach(([x, z], i) => potted(G, x, z, i + 81, 0xe9e7e0))
	for (const h of low) for (const s of [-1, 1]) { const x = h.x + s * (h.w / 2 + 0.05); G.as(PAINTED, 0xefede6); G.box(x - 0.42, x + 0.42, 0.02, 0.2, S + 0.16, S + 0.42); foliage(G, near ? 90 : 24, x, (p, q, r) => [x + (p - 0.5) * 0.8, 0.2 + q * 0.14, S + 0.18 + r * 0.22], 0.04) } // low white boxes
}

function link(G, panes, shop, sign) {
	const near = G.fine, { Y, END: E, ground: low, windows: up, BAY: B, CREST: C } = L; pierce(G, L.STRIP, [...low, ...up], Y.top - 0.1); ends(G, E, Y.top - 0.1)
	// ---- street level, behind the café's glass
	{ let x = 0; for (const h of [...low, null]) { const a = h ? h.x0 - 0.1 : E; G.as(CARVED, BASE); G.mould(x, a, -1.2, [[0.1, 0], [0.1, 1.66], [0.07, 1.72], [0, 1.74]], true); x = h ? h.x1 + 0.1 : E } }
	for (const h of low) { shop(h.x0, h.x1, 0.06, h.y1, 0.05, 'food'); G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, 0, h.y1, [[0.12, 0], [0.12, 0.04], [0.02, 0.05], [0, 0.02], [0, 0]]); G.as(PAINTED, STEEL); for (const [a, b, c, d] of [[h.x0, h.x0 + 0.06, 0.05, h.y1], [h.x1 - 0.06, h.x1, 0.05, h.y1], [h.x - 0.03, h.x + 0.03, 0.05, h.y1], [h.x0, h.x1, 2.3, 2.36], [h.x0, h.x1, h.y1 - 0.06, h.y1]]) G.box(a, b, c, d, 0.05, 0.13); G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, 0.05, 0, S + 0.05) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.beam, [[0, 0], [0.06, 0.01], [0.09, 0.08], [0.16, 0.14], [0.16, 0.22], [0, 0.27]], false); G.mould(0, E, Y.f3 - 0.42, LEDGE.map(([a, b]) => [a * 0.7, b * 0.8]), false)
	for (const [a, b] of [[0, 0.5], [E - 0.42, E]]) for (const [y0, y1] of [[Y.f2 + 0.05, Y.f3 - 0.46], [Y.f3 + 0.02, Y.cornice - 0.08]]) stack(G, a, b, y0, y1, 0.045)
	// ---- windows under flat arches; over the lower ones a hood with ears
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, f: 2, y1: o.y1 - 0.03 }, i + 71); G.as(CARVED, TRIMS); bands(G, o, o.y0, [[0.02, 0.13, 0.05]]); if (!o.door) { sillOf(G, o); G.frame(o.x0 + 0.02, o.x1 - 0.02, Y['f' + o.f] + (o.f === 2 ? 0.04 : 0.12), o.y0 - 0.2, [[0.04, 0], [0.03, 0.03], [0, 0.03], [-0.03, 0]], false) }
		G.box(o.x - 0.09, o.x + 0.09, o.y1 - 0.02, o.y1 + 0.26, S, S + 0.12) // its keystone
		if (o.f === 2) { const h = { x0: o.x0 - 0.2, x1: o.x1 + 0.2, y1: o.y1 + 0.42, rise: 0.3 }; bands(G, h, null, [[0, 0.07, 0.1], [0.07, 0.14, 0.17]]); for (const s of [-1, 1]) { const x = s < 0 ? h.x0 - 0.07 : h.x1 + 0.07; if (x - 0.12 > 0 && x + 0.12 < E) G.box(x - 0.12, x + 0.12, h.y1 - 0.38, h.y1 - 0.28, S, S + 0.15) } }
	})
	// ---- the glazed bay: a panelled breast, windows on three sides, the balcony on its roof
	{
		const { x0, x1, out, y0, sill, head, y1 } = B, z = S + out, n = 2, side = z - S; G.as(CARVED, TRIMS); G.box(x0, x1, y0, sill, S - 0.02, z); G.box(x0, x1, head, y1, S - 0.02, z); G.geo(new THREE.BoxGeometry(x1 - x0 - 0.5, 0.16, out - 0.25).translate(B.x, y0 - 0.08, S + out / 2 - 0.12))
		G.mould(x0, x1, y0 - 0.06, [[0, 0], [0.06, 0.02], [0.08, 0.07], [0.04, 0.12], [0, 0.14]], true, z); G.mould(x0, x1, sill - 0.05, [[0, 0], [0.08, 0.03], [0.08, 0.09], [0, 0.11]], true, z); G.mould(x0, x1, y1 - 0.22, [[0, 0], [0.05, 0.03], [0.09, 0.12], [0.14, 0.15], [0.14, 0.24], [0, 0.27]], true, z)
		const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w; G.as(CARVED, TRIMS); for (const e of [a, b - 0.13]) G.box(e, e + 0.13, sill, head, z - 0.13, z); G.frame(a + 0.2, b - 0.2, y0 + 0.24, sill - 0.2, [[0.05, 0], [0.04, 0.03], [0, 0.03], [-0.03, 0]], false, z); G.as(PAINTED, WOOD); for (const [p, q, r, s] of [[a + 0.13, a + 0.18, sill + 0.05, head], [b - 0.18, b - 0.13, sill + 0.05, head], [(a + b) / 2 - 0.03, (a + b) / 2 + 0.03, sill + 0.05, head], [a + 0.13, b - 0.13, sill + 0.05, sill + 0.11], [a + 0.13, b - 0.13, head - 0.06, head]]) G.box(p, q, r, s, z - 0.12, z - 0.04); panes.push([a + 0.16, b - 0.16, sill + 0.08, head - 0.03, z - 0.09, 90 + i, x0, x1, sill, head]) }
		for (const [x, s] of [[x0, -1], [x1, 1]]) { G.as(CARVED, TRIMS); G.box(...(s < 0 ? [x, x + 0.1] : [x - 0.1, x]), sill, head, S - 0.02, S + 0.12); G.as(PAINTED, 0x39424a); G.quad([x - s * 0.05, sill + 0.05, S + 0.12], [x - s * 0.05, sill + 0.05, z - 0.13], [x - s * 0.05, head, z - 0.13], [x - s * 0.05, head, S + 0.12], [s, 0, 0]); G.as(PAINTED, WOOD); const m = S + side / 2; G.box(x - s * 0.05 - 0.03, x - s * 0.05 + 0.03, sill, head, m - 0.03, m + 0.03) }
		for (const x of [x0 + 0.1, B.x, x1 - 0.1]) { G.as(PAINTED, 0x8b4b33); G.box(x - 0.24, x + 0.24, sill + 0.06, sill + 0.2, z + 0.02, z + 0.18); foliage(G, near ? 110 : 30, x + 7, (p, q, r) => [x + (p - 0.5) * 0.55, sill + 0.24 - q * 0.42, z + 0.1 + r * 0.14], 0.042); if (near) for (let k = 0; k < 14; k++) { G.as(PAINTED, k % 3 ? 0xa33a63 : 0xc65a86); G.geo(new THREE.SphereGeometry(0.03, 6, 4).translate(x + 0.5 * ((k * 0.618) % 1 - 0.5), sill + 0.26 - 0.36 * ((k * 0.37) % 1), z + 0.2 + 0.05 * ((k * 0.73) % 1))) } }
		balusters(G, x0 + 0.03, x1 - 0.03, Y.f3 + 0.04, z - 0.04)
	}
	// ---- the cornice; over the middle a raised piece on brackets with a row of small blocks
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, [[0, 0], [0.05, 0.02], [0.08, 0.09], [0.03, 0.12], [0.03, 0.36], [0.08, 0.4], [0.16, 0.48], [0.22, 0.5], [0.22, 0.6], [0.18, 0.64], [-0.3, 0.72]], false)
	{ const [a, b] = C, t = Y.crest; G.as(WALL, STONE); G.box(a, b, Y.cornice + 0.1, t - 0.12, -0.2, S + 0.12); G.as(CARVED, TRIMS); G.mould(a, b, Y.cornice + 0.02, [[0, 0], [0.05, 0.02], [0.08, 0.08], [0, 0.12]], true, S + 0.12); G.mould(a, b, t - 0.62, [[0, 0], [0.06, 0.03], [0.1, 0.1], [0.34, 0.24], [0.36, 0.32], [0.44, 0.42], [0.44, 0.52], [0.4, 0.56], [0, 0.62]], true, S + 0.12); G.box(a - 0.1, b + 0.1, t - 0.06, t, -0.2, S + 0.2)
		const n = near ? 17 : 9; for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (b - a) / n; G.box(x - 0.065, x + 0.065, t - 0.68, t - 0.44, S + 0.1, S + 0.36) } for (const x of [a + 0.2, b - 0.2]) scroll(G, x, t - 0.52, 0.24, 0.85, 0.34) }
	cooler(G, E - 0.5, 3.72, 5)
	// ---- the café's glass house: dark steel, a flat roof, its red sign over the doorway (its glass: nizami.mjs)
	{
		const { x0, x1, out, top, door: D } = L.CAFE, r = 0.05, post = (x, z) => G.box(x - r, x + r, -0.4, top, z - r, z + r); G.as(METAL, STEEL)
		const xs = [x0, x0 + (D[0] - x0) / 3, x0 + (D[0] - x0) * 2 / 3, D[0], D[1], x1]; for (const x of xs) post(x, out); for (const x of [x0, x1]) for (const z of [1.5, 2.7]) post(x, z)
		for (const [a, b] of [[x0, D[0]], [D[1], x1]]) G.box(a, b, -0.4, 0.1, out - r, out + r); G.box(D[0], D[1], 2.25, 2.33, out - r, out + r); for (const x of [x0, x1]) G.box(x - r, x + r, -0.4, 0.1, S, out)
		G.box(x0 - 0.15, x1 + 0.15, top, top + 0.24, S, out + 0.2); G.as(PAINTED, 0x8d6a48); G.quad([x0, top - 0.005, S], [x1, top - 0.005, S], [x1, top - 0.005, out], [x0, top - 0.005, out], [0, -1, 0])
		if (near) { G.as(METAL, STEEL); for (const [a, b] of [[x0, D[0]], [D[1], x1]]) { const n = Math.round((b - a) / 0.68); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; G.box(x - 0.012, x + 0.012, 0.1, top, out - 0.02, out + 0.02) } } } // the edges of the folding panes
		const c = (D[0] + D[1]) / 2; G.as(PAINTED, 0xb01f22); G.box(c - 1.15, c + 1.15, 2.42, 2.85, out + 0.02, out + 0.13); sign(c - 1.1, c + 1.1, 2.43, 2.84, out + 0.135, 'CASUAL BRASSERIE', 'bare')
		for (let i = 0; i < 4; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 4; G.as(METAL, IRON); G.box(x - 0.006, x + 0.006, top - 0.5, top, 1.994, 2.006); G.as(GLOWING, 0xffdba0); G.geo(new THREE.SphereGeometry(0.1, near ? 12 : 6, near ? 8 : 4).translate(x, top - 0.56, 2)) }
		for (const x of [D[0] - 0.4, D[1] + 0.4]) { G.as(PAINTED, 0x3f6a34); const h = 0.95, z = out + 0.42; foliage(G, near ? 420 : 130, x, (p, q, s) => { const a = p * 6.283, l = 0.27 * (1 - q) * Math.sqrt(0.4 + 0.6 * s); return [x + Math.cos(a) * l, 0.62 + q * h, z + Math.sin(a) * l] }, 0.045) } // clipped cones in the boxes by the door
	}
}

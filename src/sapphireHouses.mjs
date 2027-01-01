// Draws the Sapphire City Hotel on Nizami Street, its twin with the restaurant Abrau-Durso and the narrow house with the café
// Özsüt (layout and sources: sapphireHousesCore.mjs) with the parts of reliefKit.mjs; their own are the carved doors behind
// iron, the canopy on its brackets, the glazed bay under an open balcony, the restaurant's awnings and the café's terrace.
import * as THREE from './three.mjs?v=1'
import { HOTEL as H, TWIN as W, LINK as L, rails } from './sapphireHousesCore.mjs?v=2'
import { SKIN } from './reliefKitCore.mjs?v=2'
import { drop } from './scrollHouse.mjs?v=4'
import { TINT, potted } from './grooved.mjs?v=4'
import { front, pierce, curve, tube, scroll, bands, round, balusters, cooler, foliage, plants, joinery, STONE, TRIMS, BASE, IRON, WOOD, WALL, CARVED, PAINTED, LEAF, GLOWING, METAL } from './reliefKit.mjs?v=5'

const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), S = SKIN, INKY = 0x17181a, STEEL = 0x3f3a36, DOORS = 0x573619
export const SAPPHIRE_NAMES = [['SAPPHIRE CITY', 'brass'], ...[...'HOTEL'].map(c => [c, 'brass']), ['ABRAU-DURSO', 'bare'], ['ABRAU-DURSO', 'ink'], ['WINE SHOP', 'ink'], ['1870', 'ink'], ['ÖZSÜT', 'ink']]
// sign(x0, x1, y0, y1, z, name, look), shop(x0, x1, y0, y1, z, kind): lettering and glass (nizami.mjs) -> as reliefKit.mjs' front()
export function buildSapphire({ at, y, sign }) {
	return front('sapphire', H.STRIP, { tint: { ...TINT, [WOOD]: 0x86502a }, at, y, wash: [4.6, H.Y.f2, 5], paint: (G, panes, on) => hotel(G, panes, on(sign)) })
}
export function buildAbrau({ at, y, shop, sign }) {
	return front('abrau', W.STRIP, { tint: { ...TINT, [WOOD]: 0x5a3320 }, at, y, wash: [4.6, W.Y.f2, 5], paint: (G, panes, on) => twin(G, panes, on(shop), on(sign)) })
}
export function buildOzsut({ at, y, shop, sign }) {
	return front('ozsut', L.STRIP, { tint: { [STONE]: 0xd2b28a, [TRIMS]: 0xdabd98, [BASE]: 0xb4956c, [WOOD]: 0x4b4038 }, at, y, wash: [4.2, L.Y.f2, 4], paint: (G, panes, on) => link(G, panes, on(shop), on(sign)) })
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
// what the hotel and its twin share; filled(h, k): what stands in an opening at street level
function body(G, panes, K, filled) {
	const near = G.fine, { Y, END: E, ground: low, windows: up } = K, { band = 0.82, hood = 0.42 } = K.close || {}; pierce(G, K.STRIP, [...low, ...up], Y.top - 0.15); ends(G, E, Y.top - 0.15)
	// ---- the foot and the banded ground floor, a bracket over every doorway
	{ let x = 0; for (const h of [...low, null]) { const a = h ? h.x0 - 0.16 : E; G.as(CARVED, BASE); G.mould(x, a, -1.2, [[0.14, 0], [0.14, 1.66], [0.1, 1.74], [0, 1.76]], true); stack(G, x + (x ? 0.02 : 0), a - (h ? 0.02 : 0), 0.58, Y.beam - 0.36, 0.09, 0.4); x = h ? h.x1 + 0.16 : E } }
	low.forEach((h, k) => { filled(h, k); G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, 0, h.y1, [[0.16, 0], [0.16, 0.06], [0.04, 0.075], [0, 0.03], [0, 0]]); if (!h.bare) scroll(G, h.x, Y.beam + 0.05, 0.36, 0.6, 0.3); if (h.w > 2) for (const s of [-1, 1]) scroll(G, h.x + s * (h.w / 2 - 0.1), Y.beam + 0.05, 0.2, 0.32, 0.2) })
	G.as(CARVED, TRIMS); G.mould(0, E, Y.beam, [[0, 0], [0.08, 0.01], [0.08, 0.16], [0.12, 0.18], [0.12, 0.24], [0.2, 0.32], [0.2, 0.4], [0, 0.45]], false)
	// ---- three storeys: banded strips by the windows and at the ends, smooth wall with sunk panels between them
	G.mould(0, E, Y.f3 - 0.5, LEDGE, false); G.mould(0, E, Y.f4 - 0.42, LEDGE.map(([a, b]) => [a * 0.7, b * 0.8]), false)
	const parts = [[Y.f2 + 0.08, Y.f3 - 0.54], [Y.f3 + 0.02, Y.f4 - 0.46], [Y.f4 + 0.02, Y.cornice - 0.1]]
	parts.forEach(([y0, y1], k) => {
		const row = up.filter(o => o.f === k + 2); for (const [a, b] of [...(K.close ? [] : [[0, 0.62], [E - 0.62, E]]), ...row.flatMap(o => [[Math.max(0, o.x0 - band), o.x0 - 0.24], [o.x1 + 0.24, Math.min(E, o.x1 + band)]])]) stack(G, a, b, y0 + (k ? 0 : 0.6), y1, 0.05)
		G.as(CARVED, TRIMS); for (let i = 1; i < row.length; i++) { const a = row[i - 1].x1 + 1.05, b = row[i].x0 - 1.05; if (b - a > 0.5) G.frame(a, b, y0 + 0.95, y1 - 0.35, [[0.045, 0], [0.04, 0.03], [0, 0.03], [-0.03, 0]], false) }
	})
	G.mould(0, E, Y.f2 + 0.62, [[0, 0], [0.05, 0.01], [0.08, 0.05], [0.08, 0.1], [0, 0.13]], false)
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, f: 2, y1: o.arch ? o.y1 - 0.03 : o.y1 }, i + 41); G.as(CARVED, TRIMS); if (o.arch) bands(G, o, o.y0, [[0.02, 0.17, 0.06]]); else G.frame(o.x0, o.x1, o.y0, o.y1, [[0.17, 0], [0.17, 0.06], [0.05, 0.075], [0.02, 0.03], [0, 0.03], [0, 0]], true); if (!o.door) sillOf(G, o)
		if (o.f === 2) { G.mould(o.x0 - 0.24, o.x1 + 0.24, o.y1 + 0.18, [[0, 0], [0.05, 0.02], [0.13, 0.09], [0.13, 0.15], [0, 0.19]]); if (!o.door) G.frame(o.x0 - 0.1, o.x1 + 0.1, Y.f2 + 0.12, o.y0 - 0.22, [[0.05, 0], [0.04, 0.035], [0, 0.035], [-0.03, 0]], false) }
		else if (o.hood) { // a curved hood on two small brackets
			const r = o.w / 2 + hood, y = o.y1 + 0.3; for (const s of [-1, 1]) scroll(G, o.x + s * (r - 0.02), y + 0.02, 0.2, 0.42, 0.2); G.as(CARVED, TRIMS); G.mould(o.x - r - 0.14, o.x + r + 0.14, y, [[0, 0], [0.1, 0.02], [0.18, 0.07], [0.22, 0.09], [0.22, 0.15], [0, 0.17]]); bands(G, { x0: o.x - r + 0.12, x1: o.x + r - 0.12, y1: y + 0.62, rise: 0.46 }, null, [[0, 0.1, 0.12], [0.1, 0.16, 0.2], [0.16, 0.21, 0.24]]); scroll(G, o.x, y + 0.56, 0.2, 0.34, 0.16)
		} else { scroll(G, o.x, o.y1 + 0.5, 0.26, 0.42, 0.2); G.as(CARVED, TRIMS); for (const s of [-1, 1]) { G.box(o.x + s * 0.33 - 0.17, o.x + s * 0.33 + 0.17, o.y1 + 0.18, o.y1 + 0.26, S, S + 0.1); if (near) G.geo(new THREE.SphereGeometry(1, 10, 6).scale(0.13, 0.075, 0.05).rotateZ(s * -0.35).translate(o.x + s * 0.28, o.y1 + 0.33, S + 0.04)) } }
	})
	for (const b of K.balconies) {
		const y = Y['f' + b.f], z = S + b.out - 0.1; slab(G, b.x0, b.x1, y, b.out); balusters(G, b.x0 + 0.05, b.x1 - 0.05, y, z); plants(G, b.x0 + 0.25, b.x1 - 0.15, y + 0.78, z - 0.04, b.f + (b.i ?? 5))
		if (b.f === 2) { for (const x of [b.x0 + 0.35, b.x1 - 0.35]) if (b.x1 - b.x0 > 5) scroll(G, x, y - 0.26, 0.42, 0.85, b.out - 0.25); else drop(G, x, y - 0.26, 0.36, 1.05, b.out - 0.25) // the long one: two great brackets, rings of petals in its rail
			const n = Math.round((b.x1 - b.x0) / 0.83); G.as(METAL, b.i === undefined ? 0x9b8a58 : IRON); if (near) for (let i = 0; i < n; i++) { const c = b.x0 + (b.x1 - b.x0) * (i + 0.5) / n; for (const r of [0.2, 0.08]) G.geo(new THREE.TorusGeometry(r, 0.012, 5, 22).translate(c, y + 0.5, z + 0.02)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; G.geo(new THREE.SphereGeometry(1, 6, 4).scale(0.05, 0.022, 0.012).rotateZ(a).translate(c + Math.cos(a) * 0.14, y + 0.5 + Math.sin(a) * 0.14, z + 0.025)) } } }
	}
	// ---- the cornice on its small blocks, the parapet with low posts
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, [[0, 0], [0.06, 0.02], [0.09, 0.09], [0.05, 0.12], [0.05, 0.34], ...curve(0.1, 0.36, 0.22, 0.46, -1, 4), [0.44, 0.49], [0.46, 0.57], ...curve(0.48, 0.58, 0.6, 0.72, -1, 4), [0.65, 0.74], [0.65, 0.84], [0.6, 0.88], [0.08, 0.98], [0.08, 1.24], [0.12, 1.27], [0.12, 1.36], [-0.3, 1.4]], false)
	{ const n = near ? 48 : 24; for (let i = 0; i < n; i++) { const x = (i + 0.5) * E / n; G.box(x - 0.09, x + 0.09, Y.cornice + 0.2, Y.cornice + 0.48, S, S + 0.36) } } for (const x of [0.4, ...(K.close ? K.AXES.slice(1).map((x, i) => (x + K.AXES[i]) / 2) : K.AXES.map(x => x - 1.6)), E - 0.4]) G.box(x - 0.34, x + 0.34, Y.top - 0.4, Y.top + 0.2, S - 0.5, S + 0.18)
	// ---- what has come since
	for (const x of K.PIPES) { G.as(PAINTED, 0xd8c8a4); G.geo(tube([[x, Y.cornice - 0.1, S + 0.4], [x, Y.cornice - 0.6, S + 0.13], [x, Y.f4 + 0.3, S + 0.13], [x, Y.f4 - 0.1, S + 0.34], [x, Y.f4 - 0.8, S + 0.13], [x, Y.f3 + 0.3, S + 0.13], [x, Y.f3 - 0.2, S + 0.4], [x, Y.f3 - 1, S + 0.13], [x, 4.9, S + 0.13], [x, 4.1, S + 0.34], [x, 3.4, S + 0.17], [x, 0.4, S + 0.22], [x + 0.06, 0.1, S + 0.36]], 0.058, near ? 80 : 24, near ? 8 : 4)); if (near) for (const y of [1.7, 3, 6.5, 10.6, 14.4]) G.geo(new THREE.TorusGeometry(0.066, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.14)) }
	if (near) { G.as(PAINTED, 0xb49a62); for (const o of up) if (o.f > 2 && !o.door) G.box(o.x - 0.13, o.x + 0.13, o.y0 - 0.36, o.y0 - 0.28, S + 0.05, S + 0.25) } // brass floodlights under the sills
}
function hotel(G, panes, sign) {
	const near = G.fine, { Y, END: E, ground: low } = H; body(G, panes, H, (h, k) => doors(G, panes, h, k)); canopy(G, sign)
	// ---- the terrace on the roof: a steel frame, panes, cream cloth over it
	{ const y = Y.top - 0.05, top = Y.roof, a = 0.45, b = E - 0.45, n = 6, F = 0x2f4038; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; G.as(METAL, F); G.box(x - 0.045, x + 0.045, y - 0.4, top, -0.62, -0.53); G.box(x - 0.04, x + 0.04, top + 0.02, top + 0.1, -4.4, -0.53); if (i < n) panes.push([x + 0.045, x + (b - a) / n - 0.045, y, top, -0.58, 60 + i * 1.7, a, b, y, top]) }
		G.as(METAL, F); for (const h of [y + 0.95, top]) G.box(a, b, h, h + 0.08, -0.62, -0.53); G.as(PAINTED, 0xe5d9bd); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n + 0.05, q = p + (b - a) / n - 0.1; G.quad([p, top + 0.12, -4.4], [q, top + 0.12, -4.4], [q, top + 0.12, -0.5], [p, top + 0.12, -0.5], [0, 1, 0]); G.quad([p, top + 0.11, -4.4], [q, top + 0.11, -4.4], [q, top + 0.11, -0.5], [p, top + 0.11, -0.5], [0, -1, 0]) }
		for (const [x, s] of [[a, -1], [b, 1]]) G.quad([x, y - 0.5, -4.4], [x, y - 0.5, -0.58], [x, top + 0.1, -0.58], [x, top + 0.1, -4.4], [s, 0, 0]) }
	G.as(PAINTED, 0x1f2a3a); G.geo(new THREE.CylinderGeometry(0.13, 0.13, 0.02, near ? 20 : 8).rotateX(Math.PI / 2).translate(11.75, 2.6, S + 0.11)) // the number, round and dark
	H.POTS.forEach(([x, z], i) => potted(G, x, z, i + 81, 0xe9e7e0))
	for (const h of low) for (const s of [-1, 1]) { const x = h.x + s * (h.w / 2 + 0.05); G.as(PAINTED, 0xefede6); G.box(x - 0.42, x + 0.42, 0.02, 0.2, S + 0.16, S + 0.42); foliage(G, near ? 90 : 24, x, (p, q, r) => [x + (p - 0.5) * 0.8, 0.2 + q * 0.14, S + 0.18 + r * 0.22], 0.04) } // low white boxes
}
// panelled boxes of clipped box along u from x0 to x1, z their inner side; H: their heights in turn. LEAF: standing free, they throw no hollow on the wall
function hedges(G, x0, x1, z, H, hex, seed) {
	const near = G.fine, n = Math.max(1, Math.round((x1 - x0) / 0.95)), w = (x1 - x0) / n, d = 0.42
	for (let i = 0; i < n; i++) {
		const a = x0 + i * w + 0.02, b = a + w - 0.04, h = H[i % H.length], f = z + d, green = [0x3c5628, 0x415c2b, 0x38512a][i % 3]
		G.as(LEAF, hex); G.box(a, b, -0.2, h, z, f); G.as(LEAF, hex, 1.12); for (const [p, q, y0, y1] of [[a, b, h - 0.06, h], [a, b, 0, 0.08], [a, a + 0.06, 0.08, h - 0.06], [b - 0.06, b, 0.08, h - 0.06]]) G.box(p, q, y0, y1, f, f + 0.018)
		G.as(LEAF, green, 0.7); G.box(a + 0.05, b - 0.05, h - 0.02, h + 0.3, z + 0.05, f - 0.05)
		foliage(G, near ? 420 : 130, seed + i * 7, (p, q, r) => { const u = a + 0.03 + (b - a - 0.06) * p, t = r * 1.7; return t < 0.7 ? [u, h + 0.02 + 0.3 * q, f - 0.05 + 0.03 * Math.sin(q * 40)] : t < 1.3 ? [u, h + 0.3 + 0.04 * Math.sin(p * 50), z + 0.04 + (d - 0.08) * q] : [u, h + 0.02 + 0.3 * q, z + 0.05] }, 0.032)
	}
}
function twin(G, panes, shop, sign) {
	const near = G.fine, { Y, AXES: X, ground: low } = W, BLACK = 0x1c1b1a
	body(G, panes, W, (h, k) => {
		if (h.kind === 'glass') { // black frames, a pane over a door
			shop(h.x0, h.x1, 0.06, h.y1, 0.05, 'food'); G.as(METAL, BLACK); for (const [a, b, c, d] of [[h.x0, h.x0 + 0.06, 0.05, h.y1], [h.x1 - 0.06, h.x1, 0.05, h.y1], [h.x0, h.x1, 2.42, 2.49], [h.x0, h.x1, h.y1 - 0.07, h.y1], [h.x0, h.x1, 0.05, 0.13]]) G.box(a, b, c, d, 0.05, 0.14)
			if (k === 3 || k === 5) { G.as(METAL, 0xb9b8b2); G.box(h.x1 - 0.2, h.x1 - 0.17, 0.75, 1.75, 0.15, 0.2) } else { G.as(METAL, BLACK); G.box(h.x0, h.x1, 0.92, 0.97, 0.05, 0.13) }
			G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, 0.05, 0, S + 0.06)
		} else { // a dark leaf behind iron, a pane over it; the last one up three steps
			const up = h.kind === 'steps' ? 0.45 : 0.05; G.as(PAINTED, 0x2c211b); for (const [a, b, c, d] of [[h.x0, h.x0 + 0.08, up, h.y1], [h.x1 - 0.08, h.x1, up, h.y1], [h.x0, h.x1, 2.62, 2.72], [h.x0, h.x1, h.y1 - 0.08, h.y1]]) G.box(a, b, c, d, 0.05, 0.16); G.at(T(0, up - 0.02, 0), () => leaf(G, panes, h.x0 + 0.08, h.x1 - 0.08, k + 7)); G.as(PAINTED, 0x2c211b); if (up > 0.1) G.box(h.x0, h.x1, 2.6, 2.74, 0.06, 0.15); panes.push([h.x0 + 0.08, h.x1 - 0.08, 2.74, h.y1 - 0.08, 0.1, k + 31, h.x0, h.x1, 0, h.y1]); if (up < 0.1) { G.as(PAINTED, 0x2c211b); G.box(h.x0, h.x1, 2.24, 2.64, 0.08, 0.13) }
			G.as(CARVED, BASE); if (up > 0.1) for (const [y, d] of [[0.45, 0.02], [0.3, 0.34], [0.15, 0.66]]) G.box(h.x0 - (d > 0.1 ? 0.12 : 0), h.x1 + (d > 0.1 ? 0.12 : 0), -1.2, y, 0, S + d); else G.box(h.x0, h.x1, -1.2, 0.05, 0, S + 0.1)
		}
	})
	const M = X[3]; sign(M - 1.75, M + 1.75, 3.66, 4.32, S + 0.225, 'ABRAU-DURSO', 'bare') // lit letters on the beam, between the two balconies
	for (const [k, big, small] of [[3, '1870', 'ABRAU-DURSO'], [4, 'ABRAU-DURSO', 'WINE SHOP']]) { const c = (X[k] + X[k + 1]) / 2; G.as(PAINTED, 0xe8e2d2); G.box(c - 0.46, c + 0.46, 1.62, 2.3, S + 0.06, S + 0.12); for (const [name, y, w] of [[big, 2.07, big.length > 5 ? 0.98 : 1.4], [small, 1.79, small.length > 9 ? 0.98 : 0.8]]) sign(c - w / 2, c + w / 2, y - 0.14, y + 0.14, S + 0.125, name, 'ink') } // the boards on the piers
	// ---- two awnings: rust cloth, cream beneath, on folding arms, strings of bulbs under them
	{
		const { y0, y1, out } = W.AWN, z0 = S + 0.1, RUST = 0xb86a2a, d = out - z0, L = Math.hypot(d, y1 - y0), n = [0, d / L, (y1 - y0) / L]
		for (const [a, b] of W.AWNINGS) {
			G.as(LEAF, RUST); G.quad([a, y1, z0], [b, y1, z0], [b, y0, out], [a, y0, out], n); G.as(LEAF, 0xe6d9bd); G.quad([a, y1 - 0.02, z0], [b, y1 - 0.02, z0], [b, y0 - 0.02, out], [a, y0 - 0.02, out], n.map(v => -v))
			const m = near ? 12 : 4, w = (b - a) / m; for (let i = 0; i < m; i++) { G.as(LEAF, RUST, i % 2 ? 0.96 : 1.03); G.box(a + i * w, a + (i + 1) * w - 0.004, y0 - 0.27 - (i % 2 ? 0 : 0.015), y0 + 0.02, out - 0.01, out + 0.01) } // its hem
			G.as(METAL, 0x3a352f); G.box(a, b, y1 - 0.05, y1 + 0.09, S - 0.02, z0 + 0.04); G.box(a, b, y0 - 0.03, y0 + 0.03, out - 0.05, out); for (const x of [a + 0.06, b - 0.06]) { G.box(x - 0.035, x + 0.035, -0.4, y0, out - 0.12, out - 0.05); G.geo(tube([[x, y1 - 0.12, z0], [x, (y0 + y1) / 2 - 0.12, z0 + d * 0.5], [x, y0 - 0.06, out - 0.08]], 0.02, 6, near ? 5 : 3)) }
			for (const q of [0.35, 0.68]) { const y = y1 + (y0 - y1) * q - 0.12, z = z0 + d * q, k = near ? 8 : 4; G.as(METAL, IRON); G.geo(tube(Array.from({ length: 9 }, (_, i) => [a + (b - a) * i / 8, y - (i % 2 ? 0.09 : 0), z]), 0.008, near ? 24 : 8, 3)); G.as(GLOWING, 0xffdca0); for (let i = 0; i < k; i++) G.geo(new THREE.SphereGeometry(0.045, near ? 8 : 5, near ? 6 : 3).translate(a + (b - a) * (i + 0.5) / k, y - 0.1, z)) }
		}
		balusters(G, 7.1, 12.5, 0, out - 0.32, false); hedges(G, 7, 12.6, out + 0.1, [0.62, 0.72], 0x8f8064, 3)
	}
	;[[2.42, 10.9], [7.5, 11], [12.6, 11.1], [15.2, 11.2], [7.55, 15.1], [15.15, 15.3]].forEach(([x, y], i) => cooler(G, x, y - 0.5, i + 3)) // between the windows
}

function link(G, panes, shop, sign) {
	const near = G.fine, { Y, END: E, ground: low, windows: up, BAY: B, CREST: C } = L; pierce(G, L.STRIP, [...low, ...up], Y.top - 0.1); ends(G, E, Y.top - 0.1)
	// ---- street level, behind the café's glass
	{ let x = 0; for (const h of [...low, null]) { const a = h ? h.x0 - 0.1 : E; G.as(CARVED, BASE); G.mould(x, a, -1.2, [[0.1, 0], [0.1, 1.66], [0.07, 1.72], [0, 1.74]], true); x = h ? h.x1 + 0.1 : E } }
	for (const h of low) { shop(h.x0, h.x1, h.y0 < 0 ? 0.06 : h.y0, h.y1, 0.05, 'food'); G.as(CARVED, TRIMS); bands(G, h, Math.max(0, h.y0), [[0.02, 0.12, 0.04]]); G.box(h.x - 0.11, h.x + 0.11, h.y1 - 0.02, h.y1 + 0.4, S - 0.02, S + 0.1)
		G.as(PAINTED, INKY); const spring = h.y1 - h.rise, y0 = Math.max(0.05, h.y0), bar = (x0, x1, a, b) => G.box(x0, x1, a, b, 0.05, 0.13); for (const e of [h.x0, h.x1 - 0.06]) bar(e, e + 0.06, y0, spring + 0.03); bar(h.x0, h.x1, 2.12, 2.18); bar(h.x0, h.x1, y0, y0 + 0.08); if (h.door) bar(h.x - 0.03, h.x + 0.03, y0, 2.15); bar(h.x - 0.02, h.x + 0.02, 2.15, h.y1 - 0.02)
		if (h.door) { G.as(CARVED, BASE); G.box(h.x0 - 0.25, h.x1 + 0.25, -1.2, 0.05, 0, S + 0.32); G.as(PAINTED, 0x5c1f22); G.box(h.x - 0.6, h.x + 0.6, 0, 0.025, S + 0.4, S + 1.1) } else { sillOf(G, h); G.as(PAINTED, 0x2f3a2c); foliage(G, near ? 260 : 70, h.x + 3, (p, q, r) => [h.x + (p - 0.5) * 1.2, 0.12 + q * 0.5, S + 0.18 + r * 0.3], 0.05) }
	}
	G.as(PAINTED, 0xe8e0bd); G.box(4.72, 5.68, 1.7, 2.22, S + 0.02, S + 0.08); sign(4.2, 6.2, 1.8, 2.175, S + 0.085, 'ÖZSÜT', 'ink')
	G.as(PAINTED, 0x23344a); G.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.02, near ? 20 : 8).rotateX(Math.PI / 2).translate(7.35, 2.5, S + 0.08))
	G.as(CARVED, TRIMS); G.mould(0, E, Y.beam, [[0, 0], [0.06, 0.01], [0.09, 0.08], [0.16, 0.14], [0.16, 0.22], [0, 0.27]], false); G.mould(0, E, Y.f3 - 0.42, LEDGE.map(([a, b]) => [a * 0.7, b * 0.8]), false)
	for (const [a, b] of [[0, 0.5], [E - 0.42, E]]) for (const [y0, y1] of [[Y.f2 + 0.05, Y.f3 - 0.46], [Y.f3 + 0.02, Y.cornice - 0.08]]) stack(G, a, b, y0, y1, 0.045)
	// ---- windows under flat arches; over the lower ones a hood with ears
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, f: 2, y1: o.y1 - 0.03 }, i + 71); G.as(CARVED, TRIMS); bands(G, o, o.y0, [[0.02, 0.13, 0.05]]); if (!o.door) { sillOf(G, o); G.frame(o.x0 + 0.02, o.x1 - 0.02, Y['f' + o.f] + (o.f === 2 ? 0.04 : 0.12), o.y0 - 0.2, [[0.04, 0], [0.03, 0.03], [0, 0.03], [-0.03, 0]], false) }
		G.box(o.x - 0.09, o.x + 0.09, o.y1 - 0.02, o.y1 + 0.26, S, S + 0.12) // its keystone
		if (o.f === 2) { const h = { x0: o.x0 - 0.2, x1: o.x1 + 0.2, y1: o.y1 + 0.42, rise: 0.3 }; bands(G, h, null, [[0, 0.07, 0.1], [0.07, 0.14, 0.17]]); for (const s of [-1, 1]) { const x = s < 0 ? h.x0 - 0.07 : h.x1 + 0.07; if (x - 0.12 > 0 && x + 0.12 < E) G.box(x - 0.12, x + 0.12, h.y1 - 0.38, h.y1 - 0.28, S, S + 0.15) } }
	})
	// ---- the bay, glass from its floor up in black frames, an iron rail before it; the balcony on its roof
	{
		const { x0, x1, out, y0, head, y1 } = B, z = S + out, foot = y0 + 0.22, n = 4, w = (x1 - x0) / n; G.as(CARVED, TRIMS); G.box(x0, x1, y0, foot, S - 0.02, z); G.box(x0, x1, head, y1, S - 0.02, z); G.geo(new THREE.BoxGeometry(x1 - x0 - 0.5, 0.16, out - 0.25).translate(B.x, y0 - 0.08, S + out / 2 - 0.12))
		G.mould(x0, x1, y0 - 0.06, [[0, 0], [0.06, 0.02], [0.08, 0.07], [0.04, 0.12], [0, 0.14]], true, z); G.mould(x0, x1, y1 - 0.22, [[0, 0], [0.05, 0.03], [0.09, 0.12], [0.14, 0.15], [0.14, 0.24], [0, 0.27]], true, z)
		for (const e of [x0, x1 - 0.12]) G.box(e, e + 0.12, foot, head, z - 0.12, z)
		G.as(PAINTED, INKY); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, t = i % 2 ? 0.03 : 0.055; if (i && i < n) G.box(x - t, x + t, foot, head, z - 0.13, z - 0.03) } for (const [a, b] of [[foot, foot + 0.07], [foot + 0.98, foot + 1.05], [head - 0.07, head]]) G.box(x0 + 0.12, x1 - 0.12, a, b, z - 0.13, z - 0.03)
		for (let i = 0; i < n; i++) panes.push([x0 + i * w + (i ? 0.03 : 0.12), x0 + (i + 1) * w - (i < n - 1 ? 0.03 : 0.12), foot + 0.05, head - 0.05, z - 0.08, 90 + (i >> 1), x0, x1, foot, head])
		for (const [x, s] of [[x0, -1], [x1, 1]]) { const e = x - s * 0.05, m = S + out / 2; G.as(PAINTED, 0x39424a); G.quad([e, foot, S], [e, foot, z - 0.12], [e, head, z - 0.12], [e, head, S], [s, 0, 0]); G.as(PAINTED, INKY); for (const [a, b, c, d] of [[m - 0.03, m + 0.03, foot, head], [S, z - 0.12, foot + 0.98, foot + 1.05], [S, S + 0.06, foot, head]]) G.box(e - 0.03, e + 0.03, c, d, a, b) }
		balusters(G, x0 + 0.02, x1 - 0.02, foot, z + 0.05); balusters(G, x0 + 0.03, x1 - 0.03, Y.f3 + 0.04, z - 0.04)
	}
	// ---- the cornice; over the middle a raised piece on brackets with a row of small blocks
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, [[0, 0], [0.05, 0.02], [0.08, 0.09], [0.03, 0.12], [0.03, 0.36], [0.08, 0.4], [0.16, 0.48], [0.22, 0.5], [0.22, 0.6], [0.18, 0.64], [-0.3, 0.72]], false)
	{ const [a, b] = C, t = Y.crest; G.as(WALL, STONE); G.box(a, b, Y.cornice + 0.1, t - 0.12, -0.2, S + 0.12); G.as(CARVED, TRIMS); G.mould(a, b, Y.cornice + 0.02, [[0, 0], [0.05, 0.02], [0.08, 0.08], [0, 0.12]], true, S + 0.12); G.mould(a, b, t - 0.62, [[0, 0], [0.06, 0.03], [0.1, 0.1], [0.34, 0.24], [0.36, 0.32], [0.44, 0.42], [0.44, 0.52], [0.4, 0.56], [0, 0.62]], true, S + 0.12); G.box(a - 0.1, b + 0.1, t - 0.06, t, -0.2, S + 0.2)
		const n = near ? 17 : 9; for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (b - a) / n; G.box(x - 0.065, x + 0.065, t - 0.68, t - 0.44, S + 0.1, S + 0.36) } for (const x of [a + 0.2, b - 0.2]) scroll(G, x, t - 0.52, 0.24, 0.85, 0.34) }
	cooler(G, E - 0.5, 3.72, 5)
	// ---- the café's terrace: a dark flat roof on posts, pale battens and bulbs under it, yellow rails
	{
		const { x0, x1, out, top, rail, door: D } = L.CAFE, r = 0.045, YELLOW = 0xd9a21f; G.as(METAL, STEEL); for (const x of [x0, D[0], D[1], x1]) G.box(x - r, x + r, -0.4, top, out - r, out + r); G.box(x0 - 0.15, x1 + 0.15, top, top + 0.16, S, out + 0.15); G.as(LEAF, 0x2f3239); G.quad([x0, top - 0.005, S], [x1, top - 0.005, S], [x1, top - 0.005, out], [x0, top - 0.005, out], [0, -1, 0])
		const zig = []; for (let i = 0; i <= 7; i++) zig.push([x0 + 0.35 + (x1 - x0 - 0.7) * i / 7, i % 2 ? 3.2 : 0.85]); for (let i = 1; i < zig.length; i++) { const [a, b] = [zig[i - 1], zig[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; G.as(LEAF, 0xe4d3ab); G.at(T(c[0], top - 0.12, c[1]).multiply(new THREE.Matrix4().makeRotationY(-Math.atan2(b[1] - a[1], b[0] - a[0]))), () => G.geo(new THREE.BoxGeometry(l + 0.1, 0.09, 0.1))); for (const q of [0.28, 0.72]) { const x = a[0] + (b[0] - a[0]) * q, z = a[1] + (b[1] - a[1]) * q; G.as(METAL, IRON); G.box(x - 0.022, x + 0.022, top - 0.24, top - 0.16, z - 0.022, z + 0.022); G.as(GLOWING, 0xffe3b0); G.geo(new THREE.SphereGeometry(0.05, near ? 10 : 5, near ? 7 : 3).translate(x, top - 0.28, z)) } }
		G.as(LEAF, YELLOW); for (const [p, q] of rails()) { const a = [Math.min(p[0], q[0]), Math.min(p[1], q[1])], b = [Math.max(p[0], q[0]), Math.max(p[1], q[1])]; for (const y of [0.3, 0.55, rail - 0.05]) G.box(a[0] - 0.03, b[0] + 0.03, y, y + 0.07, a[1] - 0.03, b[1] + 0.03); const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4)); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; G.box(x - 0.04, x + 0.04, 0, rail + 0.05, z - 0.04, z + 0.04) } }
		hedges(G, x0, D[0], out + 0.15, [0.55], 0xcdbf9f, 11); hedges(G, D[1], x1, out + 0.15, [0.55], 0xcdbf9f, 23)
	}
}

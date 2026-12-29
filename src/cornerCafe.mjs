// Draws the café's front on the lane (layout and sources: cornerCafeCore.mjs) with the parts of reliefKit.mjs and grooved.mjs.
import * as THREE from 'three'
import * as K from './cornerCafeCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { TINT, potted, stoneRail, courses } from './grooved.mjs?v=1'
import { lathe } from './xaqani.mjs?v=1'
import { builder, finish, pierce, curve, tube, scroll, bands, round, balusters, joinery, foliage, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=1'

const S = SKIN, Y = K.Y, E = K.END, PINK = 0xd8486c, STEEL = 0x8b96a4, DARK = 0x2a2420, WOODEN = 0x8a4a22
export const CORNER_NAMES = [['Corner', 'bare'], ['CHILL', 'chill'], ['OUT', 'chill'], ['TERRACE', 'bare']]
// shop(x0, x1, y0, y1, z, kind), sign(x0, x1, y0, y1, z, name, look): glass and lettering (nizami.mjs) -> as reliefKit.mjs' finish()
export function buildCornerCafe({ at, y, shop, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, shop, sign); draw(far, [], () => {}, () => {})
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [4.6, Y.f2, 5], deep: 0 }); house.group.name = 'corner-cafe'; return house
}
// two pink awnings over a pair of windows; a white label on the outer corner of one
function awning(G, x0, x1, label) {
	const y0 = 7.72, y1 = 6.72, z0 = S + 0.08, z1 = S + 0.95, N = [0, 0.66, 0.75]
	G.as(PAINTED, PINK); G.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], N); G.as(PAINTED, PINK, 0.75); G.quad([x0, y1 - 0.01, z1], [x1, y1 - 0.01, z1], [x1, y0 - 0.02, z0], [x0, y0 - 0.02, z0], N.map(v => -v))
	G.as(PAINTED, PINK, 0.94); G.box(x0, x1, y1 - 0.15, y1 + 0.005, z1 - 0.012, z1 + 0.006); G.as(PAINTED, 0xf4eef0); G.box(...(label < 0 ? [x0 + 0.05, x0 + 0.5] : [x1 - 0.5, x1 - 0.05]), y1 - 0.12, y1 - 0.03, z1 + 0.006, z1 + 0.012)
	G.as(METAL, 0xb9b8b2); G.geo(new THREE.CylinderGeometry(0.04, 0.04, x1 - x0, G.fine ? 10 : 4).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y0 + 0.02, z0)); for (const x of [x0 + 0.04, x1 - 0.04]) G.geo(tube([[x, 7.1, S + 0.03], [x, y1 + 0.02, z1 - 0.04]], 0.013, 1, G.fine ? 6 : 3))
}
function draw(G, panes, shop, sign) {
	const near = G.fine, low = K.ground, up = [...K.windows, K.NICHE]
	pierce(G, K.STRIP, [...low, ...up], Y.top - 0.1); G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -1, -0.1], [x, -1, S], [x, Y.top - 0.1, S], [x, Y.top - 0.1, -0.1], [s, 0, 0])
	// ---- the foot, and the channelled piers through both storeys
	{ let x = 0; G.as(CARVED, BASE); for (const h of [...low, null]) { const a = h ? h.x0 - 0.02 : E; G.mould(x, a, -1.2, [[0.14, 0], [0.14, 1.72], [0.1, 1.8], [0, 1.82]], false); if (h) { for (const e of [h.x0 - 0.02, h.x1 + 0.02]) G.quad([e, -1.2, S - 0.02], [e, -1.2, S + 0.14], [e, 0.55, S + 0.14], [e, 0.55, S - 0.02], [e < h.x ? 1 : -1, 0, 0]); x = h.x1 + 0.02 } } }
	for (const [a, b] of K.PIERS) for (const [y0, y1, n] of [[0.64, Y.ledge - 0.05, 8], [Y.f2 + 0.12, Y.cornice - 0.05, 9]]) { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { G.as(CARVED, STONE, 0.97 + 0.06 * ((i * 7 + a * 3 | 0) % 2)); G.mould(a + 0.12, b - 0.12, y0 + i * h, [[0, 0.02], [0.09, 0.025], [0.12, 0.06], [0.12, h - 0.06], [0.09, h - 0.025], [0, h - 0.02]]) } }
	// ---- the arches, their keys, three small scrolls over each, glass within
	for (const h of low) {
		G.as(CARVED, TRIMS); bands(G, h, h.y1 - h.rise, [[0.02, 0.16, 0.05], [0.16, 0.24, 0.1]]); for (const s of [-1, 1]) G.box(...(s < 0 ? [h.x0 - 0.24, h.x0] : [h.x1, h.x1 + 0.24]), 0.6, h.y1 - h.rise, S - 0.02, S + 0.05); scroll(G, h.x, h.y1 + 0.34, 0.2, 0.4, 0.2)
		for (const s of [-1, 1]) for (const e of [0.34, 0.56, 0.78]) scroll(G, h.x + s * e, Y.ledge + 0.02, 0.13, 0.34, 0.16)
		shop(h.x0, h.x1, 0.06, h.y1, 0.05, 'food'); G.as(PAINTED, DARK); const bar = (...b) => G.box(...b, 0.06, 0.15); for (const x of h.kind === 'door' ? [h.x - 0.65, h.x + 0.6] : [h.x - 0.4, h.x + 0.35]) bar(x, x + 0.05, 0.06, h.y1 - 0.12); bar(h.x0, h.x1, 2.5, 2.56); for (const e of [h.x0, h.x1 - 0.06]) bar(e, e + 0.06, 0.06, 2.8)
		G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, 0.05, 0, S + (h.kind === 'door' ? 0.45 : 0.1))
		if (h.kind === 'rail') stoneRail(G, h.x0, h.x1, S - 0.08)
		else for (const s of [-1, 1]) { G.as(METAL, 0xb9b8b2); G.box(h.x + s * 0.1 - 0.012, h.x + s * 0.1 + 0.012, 0.8, 1.5, 0.15, 0.2) } // the door between two painted boxes of green
		if (h.name) { G.as(PAINTED, 0x3b332e); G.box(h.x0 + 0.05, h.x1 - 0.05, 2.5, 2.98, S - 0.16, S - 0.08); sign(h.x0 + 0.2, h.x1 - 0.2, 2.52, 2.98, S - 0.07, h.name, 'bare') }
	}
	for (const s of [-1, 1]) { const x = low[2].x + s * 1.62, z = S + 0.62; G.as(PAINTED, 0xe8e4dc); G.box(x - 0.36, x + 0.36, 0, 0.92, z - 0.24, z + 0.24); G.as(PAINTED, 0xd98f86); G.geo(new THREE.CircleGeometry(0.24, near ? 24 : 8).translate(x, 0.48, z + 0.245)); G.as(PAINTED, 0xa9c3c6); G.geo(new THREE.CircleGeometry(0.13, near ? 20 : 7).translate(x + 0.05, 0.42, z + 0.25)); foliage(G, near ? 330 : 90, 5 + s, (p, q, r) => [x + (p - 0.5) * 0.72, 0.92 + q * 0.62 * (1 - Math.abs(p - 0.5)), z + (r - 0.5) * 0.5], 0.06) }
	// ---- the ledge, the storey over it: windows in pairs with panels under them
	G.as(CARVED, TRIMS); G.mould(0, E, Y.ledge, [[0, 0], [0.05, 0.02], [0.07, 0.09], [0.07, 0.17], ...curve(0.1, 0.18, 0.24, 0.32, -1, 4), [0.29, 0.34], [0.29, 0.44], [0.24, 0.48], [0, 0.54]], false)
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, kind: 'wood', y1: o.arch ? o.y1 - 0.02 : o.y1 }, i + 9); G.as(CARVED, TRIMS)
		if (o.arch) { bands(G, o, o.y1 - o.rise, [[0.02, 0.12, 0.05]]); G.mould(o.x0 - 0.25, o.x1 + 0.25, o.y1 + 0.42, [[0, 0], [0.06, 0.02], [0.15, 0.09], [0.15, 0.16], [0, 0.2]]) } else G.frame(o.x0, o.x1, o.y0, o.y1, [[0.14, 0], [0.14, 0.05], [0.03, 0.06], [0, 0.02], [0, 0]], true)
		G.mould(o.x0 - 0.2, o.x1 + 0.2, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.13, 0.05], [0.13, 0.11], [-0.16, 0.13]])
	})
	for (let i = 0; i < K.windows.length; i += 2) { const [a, b] = [K.windows[i], K.windows[i + 1]]; for (const [o, s] of [[a, -1], [b, 1]]) awning(G, o.x - 0.66 + (s > 0 ? 0 : -0.02), o.x + 0.66, i === 0 || i === 6 ? s : i === 2 ? -1 : 1); G.as(CARVED, TRIMS); const m = (a.x + b.x) / 2; if (i !== 2 && i !== 4) G.frame(m - 0.8, m + 0.8, Y.f2 + 0.14, Y.sill - 0.24, [[0.05, 0], [0.04, 0.035], [0, 0.035], [-0.03, 0]], false) }
	{ // the balcony over the middle pier: a long slab, an iron rail, flowers
		const { x0, x1, out: o } = K.BALCONY, y = Y.f2, z = S + o - 0.1; G.as(CARVED, TRIMS); round(G, x0 + 0.1, x1 - 0.1, y - 0.28, [[0, 0], [o - 0.18, 0], [o - 0.16, 0.05], ...curve(o - 0.14, 0.06, o - 0.04, 0.14, -1, 4), [o, 0.17], [o, 0.26], [0, 0.28]], o - 0.12); balusters(G, x0 + 0.05, x1 - 0.05, y, z); for (const x of [x0 + 0.5, 8.42, x1 - 0.5]) scroll(G, x, y - 0.26, 0.24, 0.62, o - 0.25)
		for (const [i, x] of [6.6, 8.35, 10.3].entries()) { G.as(PAINTED, 0xa4553a); G.geo(lathe([[0.02, 0], [0.13, 0], [0.18, 0.28], [0.2, 0.3], [0.14, 0.3]], near ? 16 : 6).translate(x, y, z - 0.3)); foliage(G, near ? 260 : 70, i + 15, (p, q, r) => { const u = p * 6.283, l = 0.3 * Math.sqrt(r) * (1.1 - q * 0.5); return [x + Math.cos(u) * l, y + 0.3 + q * (i === 1 ? 0.95 : 0.55), z - 0.3 + Math.sin(u) * l] }, 0.055); if (i === 1 && near) { G.as(PAINTED, 0xc92f52); for (let k = 0; k < 26; k++) G.geo(new THREE.SphereGeometry(0.035, 6, 4).translate(x + 0.26 * Math.cos(k * 2.4) * Math.sqrt(k / 26), y + 0.42 + 0.3 * Math.sin(k * 1.7) ** 2, z - 0.05 + 0.03 * Math.sin(k))) } } }
	// ---- the cornice, broken forward over every pier, and the parapet
	const C = [[0, 0], [0.06, 0.02], [0.08, 0.1], [0.04, 0.13], [0.04, 0.3], ...curve(0.08, 0.32, 0.2, 0.44, -1, 4), [0.34, 0.47], [0.36, 0.56], ...curve(0.38, 0.57, 0.5, 0.7, -1, 4), [0.55, 0.72], [0.55, 0.82], [0.5, 0.86], [0.08, 0.95], [0.08, 1.3], [0.13, 1.33], [0.13, 1.44], [-0.3, 1.5]]; G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, C, false)
	for (const [a, b] of K.PIERS) { G.mould(a + 0.05, b - 0.05, Y.cornice, C.slice(0, -1).map(([p, q]) => [p + 0.1, q]), true, S - 0.02); if (near) scroll(G, (a + b) / 2, Y.cornice + 0.46, 0.2, 0.42, 0.3) }
	if (near) { G.as(CARVED, TRIMS); for (let x = 0.1; x < E - 0.1; x += 0.21) G.box(x, x + 0.11, Y.cornice + 0.33, Y.cornice + 0.44, S, S + 0.16) }
	for (const x of [4.9, 13.1]) { G.as(PAINTED, 0xcfc3a8); G.geo(tube([[x, Y.cornice + 0.4, S + 0.5], [x, Y.cornice - 0.2, S + 0.13], [x, 5, S + 0.13], [x, 4.62, S + 0.36], [x, 4.1, S + 0.32], [x, 3.8, S + 0.13], [x, 0.75, S + 0.13], [x, 0.4, S + 0.2], [x + 0.06, 0.1, S + 0.34]], 0.055, near ? 60 : 18, near ? 8 : 4)); if (near) for (const y of [1.7, 3.3, 6, 7.9]) G.geo(new THREE.TorusGeometry(0.062, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.13)) }
	// ---- the terrace on the roof
	{ const { posts: P, sign: Q, box: X, deep: D } = K.TERRACE, y = Y.top - 0.1, top = Y.roof, a = P[0] - 0.15, b = P.at(-1) + 0.1; G.as(METAL, STEEL); G.box(a, b, top, top + 0.22, -D, 0.2); for (const x of P) { G.box(x - 0.09, x + 0.09, y - 0.5, top, -0.2, -0.02); G.box(x - 0.09, x + 0.09, y - 0.5, top, -D + 0.1, -D + 0.25) } for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1] + 0.09, P[i] - 0.09]; if (P[i - 1] === Q[0]) { G.as(PAINTED, 0x7e9cb8); G.box(p, q, y - 0.2, top, -0.16, -0.08); if (near) { G.as(PAINTED, 0x6c89a6); for (const v of [0.33, 0.66]) { G.box(p + (q - p) * v - 0.01, p + (q - p) * v + 0.01, y, top, -0.08, -0.075); G.box(p, q, y + (top - y) * v - 0.01, y + (top - y) * v + 0.01, -0.08, -0.075) } } G.as(PAINTED, 0xd9566b); if (near) { G.geo(new THREE.TorusGeometry(0.2, 0.05, 6, 24, Math.PI * 1.35).rotateZ(0.6).translate(p + 0.62, 11.95, -0.04)); G.geo(new THREE.TorusGeometry(0.17, 0.05, 6, 24, Math.PI * 1.35).rotateZ(0.6 + Math.PI).translate(p + 0.62, 11.58, -0.04)) } G.as(PAINTED, 0x2f9f86); G.geo(tube([[p + 0.32, 11.4, -0.02], [p + 0.95, 12.2, -0.02]], 0.035, 1, 6)); sign(p + 0.85, q - 0.05, 11.85, 12.25, -0.05, 'CHILL', 'chill'); sign(p + 0.85, q - 0.05, 11.4, 11.8, -0.05, 'OUT', 'chill'); sign(p + 0.05, q - 0.05, 10.65, 11.2, -0.05, 'TERRACE', 'bare') } else { G.as(PAINTED, 0x9cc3d2); G.box(p, q, y - 0.1, y + 0.95, -0.14, -0.1); G.as(METAL, STEEL); G.box(p, q, y + 0.95, y + 1, -0.16, -0.08) } }
		G.as(PAINTED, 0xcdbb98); G.quad([a, top - 0.01, -D], [b, top - 0.01, -D], [b, top - 0.01, 0.15], [a, top - 0.01, 0.15], [0, -1, 0]); G.as(PAINTED, 0x3b3631); G.box(a, b, y - 0.5, top, -D, -D + 0.08); if (near) { G.as(PAINTED, 0xb3a07c); for (let x = a + 0.3; x < b; x += 0.42) G.box(x, x + 0.05, top - 0.07, top - 0.01, -D, 0.1) } for (let x = 1.6; x < 15; x += 3) { G.as(METAL, IRON); G.box(x - 0.006, x + 0.006, top - 0.75, top, -1.306, -1.294); G.as(GLOWING, 0xffe1ac); G.geo(new THREE.SphereGeometry(0.17, near ? 14 : 6, near ? 9 : 4).translate(x, top - 0.9, -1.3)) }
		// the dark glass box beside it
		G.as(METAL, 0x24262a); G.box(X[0], X[1], y - 0.4, y + 0.05, -2.4, -0.1); G.box(X[0] - 0.05, X[1] + 0.05, 12.3, 12.45, -2.4, 0); for (let i = 0; i <= 3; i++) { const x = X[0] + (X[1] - X[0] - 0.07) * i / 3; G.box(x, x + 0.07, y, 12.3, -0.16, -0.06) } G.box(X[0], X[1], 11.15, 11.22, -0.16, -0.06); panes.push([X[0], X[1], y + 0.05, 12.3, -0.12, 4.4, X[0], X[1], y, 12.3]) }
	G.as(CARVED, TRIMS)
}

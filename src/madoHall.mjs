// The covered passage behind the arches of madoHouse.mjs, the terrace of the café Mado: its glass front between piers of pebbled
// stone, tables, heaters, old Baku painted on the ceiling. Sources: madoHouseCore.mjs. x along the lane, z out of it.
import * as THREE from 'three'
import * as K from './madoHouseCore.mjs?v=1'
import { strip } from './reliefKitCore.mjs?v=1'
import { TINT, rnd } from './grooved.mjs?v=1'
import { pebbles } from './scrollHall.mjs?v=1'
import { painted } from './passageHall.mjs?v=1'
import { lathe } from './xaqani.mjs?v=1'
import { builder, finish, tube, foliage, TRIMS, BASE, STONE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'

const H = 4, B = -K.DEEP + 0.24, OUT = 2, BLACK = 0x18191b, CREAM = 0xf3d9a8, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RY = a => new THREE.Matrix4().makeRotationY(a), RX = a => new THREE.Matrix4().makeRotationX(a)
export const MADO_NAMES = [['MADO', 'mado'], ['MADO · MADO', 'ink'], ['MADO', 'gilded']]

// The ground falls a little towards the square and the storeys over the passage with it: its ceiling keeps clear of them.
// shop, sign: on the straight line from the house's corner to the narrow one's end (madoHouseCore.mjs' LINE)
export function buildMadoHall({ at, y, shop, sign }) {
	const line = strip([[K.hall(-OUT, 0), K.LINE[1]]], 0.02), near = builder(line), far = builder(line, false); near.tint = far.tint = TINT
	near.at(T(OUT, 0, 0), () => draw(near, shop, sign)); far.at(T(OUT, 0, 0), () => draw(far, () => {}, () => {}))
	const k = finish(line, { near, far, panes: [[2, 2.01, 0.2, 0.21, -1, 1, 2, 2.01, 0.2, 0.21]], at, y, wash: [0, 0, 0], deep: H }); k.group.name = 'mado-hall'; return k
}
const inside = z => [K.WEST, K.LONG + (K.EAST - K.LONG) * -z / K.DEEP]
function chair(G, x, z, turn, white) { // a café chair with a pierced round back
	const near = G.fine, hex = white ? 0xf3e2c4 : 0x231d1a; G.at(T(x, 0.06, z).multiply(RY(turn)), () => {
		G.as(PAINTED, hex); for (const a of [-0.18, 0.18]) for (const b of [-0.17, 0.18]) G.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.44, near ? 7 : 4).translate(a, 0.22, b)); G.box(-0.21, 0.21, 0.42, 0.455, -0.2, 0.21); if (near) for (const b of [-0.17, 0.18]) G.box(-0.18, 0.18, 0.2, 0.215, b - 0.007, b + 0.007)
		G.as(PAINTED, 0x8e8a83); G.box(-0.19, 0.19, 0.455, 0.5, -0.17, 0.19); G.as(PAINTED, hex)
		for (const a of [-0.18, 0.18]) G.geo(tube([[a, 0.44, -0.18], [a * 1.02, 0.62, -0.2], [a * 0.9, 0.72, -0.21]], 0.014, near ? 6 : 2, near ? 6 : 3)); G.at(T(0, 0.79, -0.22), () => { G.geo(new THREE.TorusGeometry(0.17, 0.017, near ? 7 : 4, near ? 26 : 9).scale(1.05, 1, 1)); if (near) { G.geo(new THREE.TorusGeometry(0.065, 0.011, 6, 16)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; G.geo(new THREE.TorusGeometry(0.036, 0.008, 5, 12).translate(Math.cos(a) * 0.112, Math.sin(a) * 0.112, 0)) } } })
	})
}
function table(G, q, i) {
	const near = G.fine, { x, z } = q, w = 0.36; for (let k = 0; k < 4; k++) { G.as(PAINTED, 0x5d3b24, 0.88 + 0.24 * rnd(k, i)); G.box(x - w, x + w, 0.76, 0.8, z - w + k * w / 2, z - w + (k + 1) * w / 2 - 0.004) }
	G.as(METAL, BLACK); G.geo(lathe([[0.05, 0.1], [0.075, 0.16], [0.035, 0.24], [0.05, 0.4], [0.032, 0.6], [0.06, 0.72], [0.16, 0.76]], near ? 14 : 5).translate(x, 0, z)); for (let k = 0; k < 4; k++) G.at(T(x, 0.06, z).multiply(RY(k * Math.PI / 2 + Math.PI / 4)), () => G.geo(tube([[0.03, 0.12, 0], [0.16, 0.09, 0], [0.24, 0.02, 0], [0.29, 0.02, 0]], 0.022, near ? 8 : 3, near ? 7 : 3)))
	for (const s of [-1, 1]) { chair(G, x + s * 0.62, z, -s * Math.PI / 2, (i + (s > 0 ? 1 : 0)) % 3 !== 0) }
	if (near) { // menus on their stand, a glass of tea on its saucer, a napkin holder
		G.as(PAINTED, 0x20355f); G.box(x - 0.26, x + 0.06, 0.8, 0.804, z + 0.06, z + 0.3); G.as(PAINTED, 0xefe9dc); G.at(T(x + 0.16, 0.8, z - 0.2).multiply(RX(-0.2)), () => G.box(-0.07, 0.07, 0, 0.2, -0.004, 0.004)); G.as(PAINTED, 0xf4f1ea); G.geo(new THREE.CylinderGeometry(0.07, 0.05, 0.012, 18).translate(x - 0.1, 0.811, z - 0.1)); G.as(PAINTED, 0x8e3510); G.geo(lathe([[0.012, 0.82], [0.026, 0.84], [0.018, 0.865], [0.028, 0.9], [0.002, 0.9]], 14).translate(x - 0.1, 0, z - 0.1)); G.as(METAL, 0xc9c6bd); G.box(x + 0.2, x + 0.28, 0.8, 0.88, z + 0.08, z + 0.2)
	}
}
function draw(G, shop, sign) {
	const near = G.fine, E = K.EAST, W = K.WEST, box = (kind, hex, ...b) => { G.as(kind, hex); G.box(...b) }, F = B + 0.2
	const flat = (hex, y, up, kind = CARVED) => { G.as(kind, hex); G.quad([W, y, -K.DEEP], [E, y, -K.DEEP], [K.LONG, y, 0], [W, y, 0], [0, up, 0]) }; flat(BASE, 0.055, 1); flat(STONE, H, -1)
	{ // dark tiles laid askew
		const s = near ? 0.33 : 0.99, r = s * 0.968; for (let i = -30; i < K.LONG / s; i++) for (let j = 0; j < K.DEEP / s * 1.5; j++) { const x = (i + (j % 2) / 2) * s * 1.4142, z = -0.3 - j * s * 0.7071, k = r * 0.7071, L = inside(z); if (z - k < -K.DEEP + 0.05 || z + k > 0 || x - k < L[0] + 0.02 || x + k > L[1] - 0.05) continue; G.as(CARVED, 0xa98a66, 0.82 + 0.24 * rnd(i, j + 40)); G.quad([x - k, 0.062, z], [x, 0.062, z + k], [x + k, 0.062, z], [x, 0.062, z - k], [0, 1, 0]) }
	}
	painted(G, inside, K.LONG, B, ({ pic, house, man }) => {
		{ const q = pic(2.2, -3.7, 1.55); house(q, 0, 0.85, 1.05, 0xd3bd92, 2, 1); house(q, 0.95, 0.65, 1.45, 0xccb486, 3); house(q, 1.7, 0.75, 0.9, 0xdcc9a2, 2); man(q, 0.7, 0.85, 0x94584a, 0.06); man(q, 1.65, 0.75, 0x6f665c, 0.04) }
		{ const q = pic(8.3, -3.7, 1.55); house(q, 0, 0.6, 1.4, 0xd9c49b, 3); house(q, 0.68, 0.9, 0.8, 0xccb486, 2); q.poly(0x8d7d62, [[0.82, 0.8], [1.44, 0.8], [1.38, 1], [1.13, 1.18], [0.88, 1]]); house(q, 1.66, 0.7, 1.2, 0xd8c59c, 3, 1); man(q, 1.2, 0.9, 0x5d6a70, 0.06) }
		{ const q = pic(14.2, -3.7, 1.55); house(q, 0, 1.05, 1.15, 0xdcc9a2, 3); house(q, 1.15, 0.6, 0.85, 0xccb486, 2, 1); house(q, 1.85, 0.6, 1.3, 0xd3bd92, 3); man(q, 0.55, 0.8, 0x8a6a52, 0.05); man(q, 0.85, 0.85, 0x7a6a58, 0.04); man(q, 1.75, 0.75, 0x94584a, 0.05) }
		{ const q = pic(19.7, -3.7, 1.5); house(q, 0, 0.7, 0.95, 0xd8c59c, 2, 1); house(q, 0.8, 1, 1.3, 0xd9c49b, 3); man(q, 1.95, 0.95, 0x6f665c, 0.07); man(q, 0.75, 0.75, 0x8c5e4a, 0.05) }
	}, 0xf8dcae, H)
	for (const [z, d] of [[B, 0.16], [-0.6, 0.15]]) { box(CARVED, CREAM, W, K.LONG - 0.75, H - 0.34, H, z, z + d); box(CARVED, CREAM, W, K.LONG - 0.75, H - 0.1, H, z - 0.04, z + d + 0.08) }
	// ---- the lane's wall from behind, the closed west end, the portal into the next house seen from here
	{ let d = W; const face = (a, b, y0) => { G.as(WALL, STONE, 0.95); G.quad([a, y0, -0.45], [b, y0, -0.45], [b, H, -0.45], [a, H, -0.45], [0, 0, -1]) }
		for (const h of [...K.ground, null]) { const m = h && K.along(K.place(h.side, h.d, 0)), a = h ? m - h.w / 2 : K.LONG; face(d, a, 0); if (h) { face(a, m + h.w / 2, h.y1); d = m + h.w / 2 } } }
	G.at(T(W, 0, 0).multiply(RY(Math.PI / 2)), () => { box(CARVED, STONE, 0, K.DEEP, 0, H, -0.05, 0.1); G.at(T(0, 0, 0.1), () => pebbles(G, 0.7, K.DEEP - 0.35, 0.5, H - 0.4, 71)); box(CARVED, BASE, 0.5, K.DEEP - 0.25, 0, 0.45, 0.1, 0.15); box(METAL, 0x6b4a2c, 1.7, 3.5, 1.35, 2.55, 0.12, 0.17); box(PAINTED, 0x20355f, 1.76, 3.44, 1.41, 2.49, 0.17, 0.175) })
	{ const p = [E, -K.DEEP], q = [K.LONG, 0], L = Math.hypot(q[0] - p[0], q[1] - p[1]); G.at(T(p[0], 0, p[1]).multiply(RY(Math.atan2(p[1] - q[1], q[0] - p[0]))).multiply(T(0, 0, 0.3)), () => { const [a, b] = [L - K.PORTAL[1], L - K.PORTAL[0]]; G.as(CARVED, TRIMS); G.frame(a, b, 0.06, 3.35, [[0.2, 0], [0.2, 0.06], [0.15, 0.09], [0.04, 0.09], [0, 0.03], [0, 0]], true, 0); pebbles(G, 0.3, a - 0.22, 0.45, H - 0.4, 72); pebbles(G, b + 0.22, L - 0.5, 0.45, H - 0.4, 73) }) }
	// ---- the café's front: tall glass below, a band, upper lights under a cream frieze
	const FRAME = 0xf2dcb6; for (const [x0, x1, kind] of K.ALONG) {
		const c = (x0 + x1) / 2, w = x1 - x0
		if (kind === 'pier') { box(CARVED, STONE, x0, x1, 0, H, B - 0.1, F); G.at(T(0, 0, F), () => pebbles(G, x0 + 0.05, x1 - 0.05, 0.5, H - 0.42, Math.round(x0 * 3) + 5, 1.02)); box(CARVED, BASE, x0 - 0.03, x1 + 0.03, 0, 0.42, B, F + 0.05); box(CARVED, CREAM, x0 - 0.05, x1 + 0.05, H - 0.42, H - 0.1, B, F + 0.08); continue }
		shop(x0, x1, 0.08, 3.72, B + 0.05, 'food'); G.as(PAINTED, FRAME); for (const y of [0.06, 2.66, 3.68]) G.box(x0, x1, y, y + (y === 2.66 ? 0.2 : 0.08), B + 0.05, B + 0.16)
		const V = kind === 'door' ? [x0 + 0.04, c - 0.85, c + 0.85, x1 - 0.04] : [x0 + 0.04, x0 + w / 4, c, x1 - w / 4, x1 - 0.04]; for (const x of V) G.box(x - 0.035, x + 0.035, 0.06, 2.7, B + 0.05, B + 0.15); for (const x of [x0 + 0.04, c, x1 - 0.04]) G.box(x - 0.035, x + 0.035, 2.8, 3.7, B + 0.05, B + 0.15)
		if (kind === 'door') { G.as(METAL, 0xb9b8b2); for (const s of [-1, 1]) { G.box(c + s * 0.04 - 0.025, c + s * 0.04 + 0.025, 0.08, 2.66, B + 0.14, B + 0.19); G.box(c + s * 0.14 - 0.012, c + s * 0.14 + 0.012, 0.9, 1.5, B + 0.19, B + 0.22) } box(PAINTED, 0xf0ece2, c - 0.95, c + 0.95, 2.4, 2.64, B + 0.16, B + 0.24); sign(c - 0.85, c + 0.85, 2.43, 2.61, B + 0.25, 'MADO · MADO', 'ink'); box(PAINTED, 0x7a5c40, c - 1, c + 1, 0.062, 0.075, B + 0.3, B + 1.3) } // the sliding doors, a mat before them
		else if (near) { G.as(PAINTED, 0xf2efe6); for (const s of [-1, 1]) G.geo(new THREE.TorusGeometry(0.17, 0.012, 5, 26).translate(c + s * w / 4, 1.5, B + 0.07)) }
	}
	{ const [x0, x1] = K.ALONG[1]; G.as(METAL, 0x55585c); G.box(x0 + 0.5, x1 - 0.5, 2.95, 2.98, B + 0.16, B + 0.2); sign((x0 + x1) / 2 - 1.5, (x0 + x1) / 2 + 1.5, 2.95, 3.5, B + 0.22, 'MADO', 'mado') }
	// a gilded rail under the ceiling with long black heaters hung from it
	G.as(METAL, 0xb7ab8c); for (const z of [F + 0.45, F + 0.75]) G.geo(new THREE.CylinderGeometry(0.03, 0.03, E - W - 0.6, near ? 9 : 4).rotateZ(Math.PI / 2).translate((W + E) / 2, 3.42, z)); for (const [x0, x1, k] of K.ALONG) if (k === 'pier') { const c = (x0 + x1) / 2; G.geo(tube([[c, 3.0, F], [c, 3.42, F + 0.75]], 0.022, 2, near ? 7 : 3)); G.box(c - 0.02, c + 0.02, 3.4, 3.44, F, F + 0.78) }
	for (const x of [2.8, 9.6, 12, 14.4, 21.2]) G.at(T(x, 3.14, F + 0.75).multiply(RX(0.45)), () => { box(METAL, 0x1f2022, -1.05, 1.05, -0.06, 0.08, -0.12, 0.12); G.as(GLOWING, 0xff7a3a); G.box(-0.95, 0.95, -0.068, -0.061, -0.045, 0.045); for (const s of [-0.8, 0.8]) box(METAL, 0x55585c, s - 0.015, s + 0.015, 0.08, 0.32, -0.015, 0.015) })
	for (const [i, x] of [4.65, 12.05, 19.45].entries()) { const y = 2.5, z = F + 0.24; G.as(METAL, BLACK); G.box(x - 0.03, x + 0.03, y - 0.04, y + 0.04, F, z); for (const r of near ? [0.3, 0.22, 0.13, 0.06] : [0.3]) for (const e of [0, 0.12]) G.geo(new THREE.TorusGeometry(r, r > 0.25 ? 0.011 : 0.005, 5, near ? 30 : 9).translate(x, y, z + e)); for (let k = 0; k < 4; k++) G.geo(new THREE.SphereGeometry(1, near ? 10 : 4, near ? 6 : 3).scale(0.065, 0.12, 0.011).rotateY(0.45).translate(0, 0.14, 0).rotateZ(k * Math.PI / 2 + i).translate(x, y, z + 0.06)) } // fans on the piers
	for (let x = 2.4; x < E; x += 3.35) { G.as(METAL, 0xd8d4c8); G.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.04, near ? 16 : 6).translate(x, H - 0.05, -1.7)); G.as(GLOWING, 0xfff0d2); G.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.01, near ? 16 : 6).translate(x, H - 0.076, -1.7)) }
	K.TABLES.forEach((q, i) => table(G, q, i))
	for (const [i, [x, z]] of K.TUBS.entries()) { box(PAINTED, 0x3a342e, x - 0.28, x + 0.28, 0.06, 0.6, z - 0.28, z + 0.28); box(PAINTED, 0x4b443c, x - 0.3, x + 0.3, 0.56, 0.62, z - 0.3, z + 0.3); foliage(G, near ? 460 : 130, i + 81, (p, q, r) => { const u = p * 6.283, l = 0.36 * Math.sqrt(r); return [x + Math.cos(u) * l, 0.62 + q * 0.95, z + Math.sin(u) * l] }, 0.06) }
}

// Draws the corner house on Nizami, Fountains Square and the lane (layout and sources: cornerCafeCore.mjs) with the parts of
// reliefKit.mjs and grooved.mjs.
import * as THREE from './three.mjs?v=1'
import * as K from './cornerCafeCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { TINT, stoneRail } from './grooved.mjs?v=2'
import { lathe } from './xaqani.mjs?v=2'
import { front, pierce, curve, tube, scroll, bands, round, balusters, joinery, foliage, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=3'

const S = SKIN, Y = K.Y, E = K.END, STEEL = 0x4a443e, DARK = 0x1f2022, ORANGE = 0xe2561d, INKY = 0x14181a
export const CORNER_NAMES = [['POPEYES', 'bare'], ['KHAN', 'khan'], ['THE IRISH PUB CO', 'bare']]
// shop(wall, x0, x1, y0, y1, z, kind), sign(wall, x0, x1, y0, y1, z, name, look), x along that wall: glass and lettering
// (nizami.mjs) -> as reliefKit.mjs' front()
export function buildCornerCafe({ at, y, shop, sign }) {
	return front('corner-cafe', K.STRIP, { tint: TINT, at, y, wash: [4.6, Y.f2, 5], paint: (G, panes, on) => draw(G, panes, on(shop), on(sign)) })
}
// a net of eight-pointed stars behind an upper window
function stars(G, o) {
	const c = 0.143, r = 0.05, z = 0.12; G.as(PAINTED, 0xe9dcc0); for (let x = o.x0 + 0.1; x < o.x1 - 0.06; x += c) for (let y = o.y0 + 0.12; y < o.y1 - 0.08; y += c) G.geo(new THREE.RingGeometry(r * 0.62, r * 1.45, 8, 1).translate(x + 0.03, y + 0.03, z))
}
// the canopy over Popeyes' door: a black board on two scrolled iron brackets, an iron crest along its top
function canopy(G, sign) {
	const { x, w, out, y0, y1 } = K.CANOPY, near = G.fine, a = x - w / 2, b = x + w / 2, z = S + out, bar = (P, r = 0.014, n = 14) => G.geo(tube(P, r, near ? n : Math.ceil(n / 4), near ? 6 : 3))
	G.as(PAINTED, INKY); G.box(a, b, y0, y1, z - 0.05, z); for (const e of [a, b - 0.05]) G.box(e, e + 0.05, y0, y1, S - 0.02, z - 0.05); G.quad([a, y1 - 0.02, S], [b, y1 - 0.02, S], [b, y1 - 0.02, z], [a, y1 - 0.02, z], [0, 1, 0]); G.quad([a, y0 + 0.1, S], [b, y0 + 0.1, S], [b, y0 + 0.1, z], [a, y0 + 0.1, z], [0, -1, 0])
	G.as(METAL, INKY); for (const y of [y0, y1 - 0.03]) G.box(a - 0.02, b + 0.02, y, y + 0.03, z, z + 0.025)
	const n = near ? 26 : 8, c = w / n; for (let i = 0; i < n; i++) { const q = a + (i + 0.5) * c; if (near) { G.geo(new THREE.TorusGeometry(c * 0.36, 0.008, 4, 12, Math.PI * 1.6).rotateZ(i % 2 ? 0.4 : 2.3).translate(q, y1 + 0.075, z - 0.02)); G.geo(new THREE.TorusGeometry(c * 0.36, 0.008, 4, 9).translate(q, y0 - 0.04, z - 0.02)) } else G.box(q - c * 0.3, q + c * 0.3, y1, y1 + 0.1, z - 0.03, z - 0.01) }
	G.box(a, b, y1 + 0.145, y1 + 0.16, z - 0.03, z - 0.01)
	for (const s of [-1, 1]) { bar([[x + s * 0.62, y1 + 0.16, z - 0.02], [x + s * 0.36, y1 + 0.25, z - 0.02], [x + s * 0.2, y1 + 0.42, z - 0.02], [x, y1 + 0.5, z - 0.02]], 0.013, 20); if (near) for (const [u, v, r] of [[0.13, 0.27, 0.085], [0.32, 0.17, 0.05]]) G.geo(new THREE.TorusGeometry(r, 0.01, 5, 16, Math.PI * 1.5).rotateZ(s > 0 ? 0.5 : 1.2).translate(x + s * u, y1 + v, z - 0.02)) }
	G.geo(new THREE.SphereGeometry(0.045, near ? 10 : 5, near ? 7 : 3).translate(x, y1 + 0.55, z - 0.02))
	for (const e of [a + 0.1, b - 0.1]) { // down the wall, and a quarter round out to the board's edge
		G.box(e - 0.025, e + 0.025, 1.95, y0 + 0.05, S + 0.01, S + 0.05); bar([[e, 2.3, S + 0.05], [e, 2.95, S + 0.16], [e, 3.55, S + 0.55], [e, y0, z - 0.1]], 0.02, 24); bar([[e, 1.95, S + 0.03], [e, 1.86, S + 0.1], [e, 1.95, S + 0.16], [e, 2.04, S + 0.1]], 0.014, 14)
		if (near) for (const [h, d, r] of [[3.72, 0.2, 0.17], [3.78, 0.56, 0.12], [3.2, 0.14, 0.1], [3.86, 0.83, 0.07]]) G.geo(new THREE.TorusGeometry(r, 0.011, 5, 20, Math.PI * 1.7).rotateY(Math.PI / 2).translate(e, h, S + d))
	}
	sign(K.CANOPY.side, K.CANOPY.u - 1.5, K.CANOPY.u + 1.5, y0 - 0.05, y1 + 0.07, z + 0.012, 'POPEYES', 'bare')
}
function planter(G, x0, x1) { // orange boards, flowers over the edge
	const { z0, z1, h } = K.BOX, near = G.fine, n = Math.max(1, Math.round((x1 - x0) / 1.28)), w = (x1 - x0) / n
	for (let i = 0; i < n; i++) {
		const a = x0 + i * w + 0.02, b = a + w - 0.04, m = near ? 8 : 1; for (let k = 0; k < m; k++) { G.as(PAINTED, ORANGE, 0.94 + 0.1 * ((k * 5 + i) % 3) / 2); G.box(a + (b - a) * k / m + (near ? 0.004 : 0), a + (b - a) * (k + 1) / m - (near ? 0.004 : 0), 0.05, h - 0.07, z0 + 0.03, z1 - 0.03) }
		G.as(PAINTED, ORANGE, 1.06); G.box(a - 0.01, b + 0.01, h - 0.08, h, z0, z1); for (const e of [a, b - 0.07]) G.box(e, e + 0.07, 0, h - 0.08, z0 + 0.01, z1 - 0.01)
		const spot = (p, q, r) => [a + 0.05 + p * (b - a - 0.1), h - 0.06 + q * (0.16 + 0.2 * Math.abs(Math.sin(p * 9 + i))), z0 + 0.05 + r * (z1 - z0 - 0.06)]; foliage(G, near ? 170 : 40, i + 31, spot, near ? 0.05 : 0.09)
		if (near) for (let k = 0; k < 16; k++) { G.as(PAINTED, [0xe0457b, 0xf2c230, 0xf08a6a, 0xd4283c][(k * 3 + i) % 4]); G.geo(new THREE.SphereGeometry(0.034, 6, 4).translate(...spot((k * 0.618) % 1, 0.9 + 0.25 * ((k * 0.37) % 1), 0.45 + 0.55 * ((k * 0.73) % 1)))) }
	}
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
		const on = q => h.u - h.x + q; shop(h.side, on(h.x0), on(h.x1), 0.06, h.y1, 0.05, 'food'); G.as(PAINTED, DARK); const bar = (...b) => G.box(...b, 0.06, 0.13)
		if (h.kind === 'rail' || h.kind === 'door') { for (const x of h.kind === 'door' ? [h.x - 0.65, h.x + 0.6] : [h.x - 0.4, h.x + 0.35]) bar(x, x + 0.05, 0.06, h.y1 - 0.12); bar(h.x0, h.x1, 2.5, 2.56); for (const e of [h.x0, h.x1 - 0.06]) bar(e, e + 0.06, 0.06, 2.8) }
		else { // black bars in squares, a door of two leaves in the middle
			const n = 6, w = h.x1 - h.x0; for (let i = 0; i <= n; i++) { const x = h.x0 + w * i / n, t = i === 0 || i === n ? 0.045 : i === 3 ? 0.035 : 0.018, u = Math.abs(x - h.x) / (w / 2); bar(Math.max(h.x0, x - t), Math.min(h.x1, x + t), 0.06, Y.spring + h.rise * Math.sqrt(Math.max(0, 1 - u * u)) - 0.01) } for (const [y, t] of [[0.09, 0.04], [0.8, 0.015], [1.5, 0.015], [2.18, 0.045], [2.78, 0.02]]) bar(h.x0, h.x1, y - t, y + t)
			G.as(METAL, 0xb9b8b2); for (const s of [-1, 1]) G.box(h.x + s * 0.09 - 0.012, h.x + s * 0.09 + 0.012, 0.95, 1.45, 0.14, 0.18)
		}
		const steps = h.kind === 'door' ? [[2, 0.05, 0.4], [2.3, -0.1, 0.78], [2.6, -0.25, 1.16]] : h.kind === 'canopy' ? [[1.65, 0.36, 0.35], [2.0, 0.24, 0.72], [2.35, 0.12, 1.1]] : [[h.w / 2, 0.05, 0.1]]
		if (h.kind === 'canopy') G.as(PAINTED, 0xc87432); else G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, steps[0][1], 0, S); for (const [w, y, d] of steps) G.box(h.x - w, h.x + w, -1.2, y, S - 0.02, S + d)
		if (h.kind === 'rail') { // a balustrade, a round orange plate on a rod under the arch
			stoneRail(G, h.x0, h.x1, S - 0.08); G.as(METAL, ORANGE); G.box(h.x0, h.x1, 2.62, 2.645, S - 0.1, S - 0.08); G.as(PAINTED, ORANGE); G.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, near ? 28 : 10).rotateX(Math.PI / 2).translate(h.x, 2.63, S - 0.06)); if (near) { G.as(PAINTED, 0xf6efe4); G.geo(new THREE.TorusGeometry(0.12, 0.022, 5, 20, Math.PI * 1.4).rotateZ(2.6).translate(h.x, 2.63, S - 0.035)) }
		} else if (h.kind === 'door') { G.as(METAL, 0xb9b8b2); for (const s of [-1, 1]) G.box(h.x + s * 0.1 - 0.012, h.x + s * 0.1 + 0.012, 0.8, 1.5, 0.15, 0.2); sign(h.side, h.u - 1.15, h.u + 1.15, 2.56, 2.98, 0.2, 'POPEYES', 'bare') }
	}
	for (const [a, b] of K.PIERS) if (b < K.ARCS[1][0] - 1) for (const x of [a + 0.17, b - 0.17]) { G.as(PAINTED, 0xf1eee6); G.box(x - 0.05, x + 0.05, 3.78, 3.84, S, S + 0.2); G.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.24, near ? 14 : 6).translate(x, 3.8, S + 0.22)) } // white lamps in pairs, up and down the piers
	canopy(G, sign); for (const [k, a, b] of K.PLANTERS) planter(G, K.on(k, a), K.on(k, b))
	// ---- the ledge, the storey over it: windows in pairs with panels under them
	G.as(CARVED, TRIMS); G.mould(0, E, Y.ledge, [[0, 0], [0.05, 0.02], [0.07, 0.09], [0.07, 0.17], ...curve(0.1, 0.18, 0.24, 0.32, -1, 4), [0.29, 0.34], [0.29, 0.44], [0.24, 0.48], [0, 0.54]], false)
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, kind: 'wood', y1: o.arch ? o.y1 - 0.02 : o.y1 }, i + 9); G.as(CARVED, TRIMS)
		if (o.arch) { bands(G, o, o.y1 - o.rise, [[0.02, 0.12, 0.05]]); G.mould(o.x0 - 0.25, o.x1 + 0.25, o.y1 + 0.42, [[0, 0], [0.06, 0.02], [0.15, 0.09], [0.15, 0.16], [0, 0.2]]) } else G.frame(o.x0, o.x1, o.y0, o.y1, [[0.14, 0], [0.14, 0.05], [0.03, 0.06], [0, 0.02], [0, 0]], true)
		G.mould(o.x0 - 0.2, o.x1 + 0.2, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.13, 0.05], [0.13, 0.11], [-0.16, 0.13]])
	})
	for (const o of K.windows) if (o.second === (o.side === 2 ? 1 : 0)) { G.as(PAINTED, INKY); G.box(o.x0 + 0.03, o.x1 - 0.03, o.y1 - 0.66, o.y1 - 0.03, 0.17, 0.2); sign(o.side, o.u - 0.42, o.u + 0.42, o.y1 - 0.42, o.y1 - 0.262, 0.2, 'KHAN', 'khan') } else if (near && o.side < 2) stars(G, o)
	for (let i = 0; i < K.windows.length; i += 2) { const a = K.windows[i], b = K.windows[i + 1], m = (a.x + b.x) / 2; if (K.BALCONIES.some(q => q.x0 < b.x1 && q.x1 > a.x0)) continue; G.as(CARVED, TRIMS); for (const q of a.side === 2 ? [m] : [a.x, b.x]) { const w = a.side === 2 ? 0.8 : 0.52; G.frame(q - w, q + w, Y.f2 + 0.14, Y.sill - 0.24, [[0.05, 0], [0.04, 0.035], [0, 0.035], [-0.03, 0]], false) } }
	for (const { x0, x1, out: o } of K.BALCONIES) { // a long slab on brackets, an iron rail, flowers
		const y = Y.f2, z = S + o - 0.1, m = (x0 + x1) / 2; G.as(CARVED, TRIMS); round(G, x0 + 0.1, x1 - 0.1, y - 0.28, [[0, 0], [o - 0.18, 0], [o - 0.16, 0.05], ...curve(o - 0.14, 0.06, o - 0.04, 0.14, -1, 4), [o, 0.17], [o, 0.26], [0, 0.28]], o - 0.12); balusters(G, x0 + 0.05, x1 - 0.05, y, z); for (const x of [x0 + 0.5, m, x1 - 0.5]) scroll(G, x, y - 0.26, 0.24, 0.62, o - 0.25)
		for (const [i, x] of [x0 + 0.6, m, x1 - 0.6].entries()) { G.as(PAINTED, 0xa4553a); G.geo(lathe([[0.02, 0], [0.13, 0], [0.18, 0.28], [0.2, 0.3], [0.14, 0.3]], near ? 16 : 6).translate(x, y, z - 0.3)); foliage(G, near ? 260 : 70, i + 15, (p, q, r) => { const u = p * 6.283, l = 0.3 * Math.sqrt(r) * (1.1 - q * 0.5); return [x + Math.cos(u) * l, y + 0.3 + q * (i === 1 ? 0.95 : 0.55), z - 0.3 + Math.sin(u) * l] }, 0.055) }
	}
	// ---- the cornice, broken forward over every pier, and the parapet
	const C = [[0, 0], [0.06, 0.02], [0.08, 0.1], [0.04, 0.13], [0.04, 0.3], ...curve(0.08, 0.32, 0.2, 0.44, -1, 4), [0.34, 0.47], [0.36, 0.56], ...curve(0.38, 0.57, 0.5, 0.7, -1, 4), [0.55, 0.72], [0.55, 0.82], [0.5, 0.86], [0.08, 0.95], [0.08, 1.3], [0.13, 1.33], [0.13, 1.44], [-0.3, 1.5]]; G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, C, false)
	for (const [a, b] of K.PIERS) { G.mould(a + 0.05, b - 0.05, Y.cornice, C.slice(0, -1).map(([p, q]) => [p + 0.1, q]), true, S - 0.02); if (near) scroll(G, (a + b) / 2, Y.cornice + 0.46, 0.2, 0.42, 0.3) }
	if (near) { G.as(CARVED, TRIMS); for (let x = 0.1; x < E - 0.1; x += 0.21) G.box(x, x + 0.11, Y.cornice + 0.33, Y.cornice + 0.44, S, S + 0.16) }
	for (const x of K.PIPES) { G.as(PAINTED, 0xcfc3a8); G.geo(tube([[x, Y.cornice + 0.4, S + 0.5], [x, Y.cornice - 0.2, S + 0.13], [x, 5, S + 0.13], [x, 4.62, S + 0.36], [x, 4.1, S + 0.32], [x, 3.8, S + 0.13], [x, 0.75, S + 0.13], [x, 0.4, S + 0.2], [x + 0.06, 0.1, S + 0.34]], 0.055, near ? 60 : 18, near ? 8 : 4)); if (near) for (const y of [1.7, 3.3, 6, 7.9]) G.geo(new THREE.TorusGeometry(0.062, 0.012, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.13)) }
	// ---- the terrace on the roof, glazed all along: steel posts, three rows of panes, a flat roof over it
	{
		const { posts: P, sign: Q, box: X, deep: D } = K.TERRACE, y = Y.top - 0.1, top = Y.roof, a = P[0] - 0.12, b = P.at(-1) + 0.12, rows = [y, y + 0.88, y + 1.76, top], bar = (x0, x1, y0, y1, z0 = -0.2, z1 = -0.06) => G.box(x0, x1, y0, y1, z0, z1)
		G.as(METAL, STEEL); for (const x of P) bar(x - 0.07, x + 0.07, y - 0.4, top, -0.24, -0.02); for (const r of rows.slice(0, 3)) bar(a, b, r - 0.03, r + 0.03); G.box(a, b, top, top + 0.2, -0.5, 0.16)
		for (let i = 1; i < P.length; i++) for (let j = 1; j < rows.length; j++) { const [p, q] = [P[i - 1] + 0.07, P[i] - 0.07]; panes.push([p, q, rows[j - 1], rows[j], -0.13, 40 + i * 1.7, p, q, y, top]) }
		for (const [k, [p, q]] of [[a, K.ARCS[0][0]], [K.ARCS[0][1], K.ARCS[1][0]], [K.ARCS[1][1], X[1]]].entries()) { const h = top + 0.19 - k * 0.012; G.as(METAL, 0x8d9296); G.quad([p, h, -D], [q, h, -D], [q, h, -0.4], [p, h, -0.4], [0, 1, 0]); G.as(PAINTED, 0x3b3f44); G.quad([p, y - 0.5, -D], [q, y - 0.5, -D], [q, h, -D], [p, h, -D], [0, 0, -1]) }
		G.as(PAINTED, 0x3b3f44); G.quad([a, y - 0.5, -D], [a, y - 0.5, -0.1], [a, top, -0.1], [a, top, -D], [-1, 0, 0])
		// the pub's name on a board along the top
		G.as(PAINTED, INKY); bar(Q[0], Q[1], top - 0.92, top - 0.05, -0.05, 0); const u = q => q - K.on(2, 0), c = (u(Q[0]) + u(Q[1])) / 2; sign(2, c - 2.9, c + 2.9, top - 1.03, top + 0.06, 0.005, 'THE IRISH PUB CO', 'bare')
		G.as(PAINTED, 0xf1efe9); for (const s of [-1, 1]) for (const r of near ? [0.27, 0.18, 0.09] : [0.24]) G.geo(new THREE.TorusGeometry(r, 0.02, 4, near ? 26 : 9).translate((Q[0] + Q[1]) / 2 + s * 3.6, top - 0.48, 0.012))
		// the dark glass box by the taller house
		G.as(METAL, 0x24262a); G.box(X[0], X[1], y - 0.4, y + 0.05, -2.4, -0.1); G.box(X[0] - 0.05, X[1] + 0.05, 12.3, 12.45, -2.4, 0); for (let i = 0; i <= 3; i++) { const x = X[0] + (X[1] - X[0] - 0.07) * i / 3; G.box(x, x + 0.07, y, 12.3, -0.16, -0.06) } G.box(X[0], X[1], 11.15, 11.22, -0.16, -0.06); panes.push([X[0], X[1], y + 0.05, 12.3, -0.12, 4.4, X[0], X[1], y, 12.3])
	}
}

// Draws the four-storey house of scrolls on the corner of Rəsul Rza and the lane to Fountains Square (layout and sources:
// scrollHouseCore.mjs) with the parts of reliefKit.mjs and grooved.mjs, and what is its own: carved shields, long
// brackets with a drop of leaves, columns under curved hoods, rails with rings of petals.
import * as THREE from 'three'
import * as K from './scrollHouseCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { courses, potted, TINT } from './grooved.mjs?v=1'
import { builder, finish, pierce, curve, tube, scroll, bands, round, balusters, column, cooler, joinery, shopFront, barred, doorway, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=1'

const S = SKIN, Y = K.Y, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), BLACK = 0x1b1c1e

// bays: each wall's list in nizamiCore.mjs, by wall; shop(wall, x0, x1, y0, y1, z, kind), sign(wall, x0, x1, y0, y1, z, name, look):
// glass and lettering, x along that wall (nizami.mjs) -> as reliefKit.mjs' finish()
export function buildScrollHouse({ at, y, bays, shop, sign }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, bays, shop, sign); draw(far, [], bays, () => {}, () => {})
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.2, Y.f2, 9], deep: 4.3 }); house.group.name = 'scroll-house'; return house
}
// a shield between two scrolls that roll outwards, leaves over and under it; x, y its middle, w its width
export function shield(G, x, y, w, z = S) {
	const near = G.fine, h = w * 0.34; G.as(CARVED, TRIMS)
	G.geo(new THREE.SphereGeometry(1, near ? 18 : 6, near ? 12 : 4).scale(w * 0.15, h * 0.72, 0.13).translate(x, y, z + 0.02)); if (near) G.geo(new THREE.TorusGeometry(1, 0.09, 6, 26).scale(w * 0.165, h * 0.78, 0.5).translate(x, y, z + 0.05))
	for (const s of [-1, 1]) {
		const roll = (cx, cy, r, turns, from, dir, thick) => { const P = Array.from({ length: near ? 16 : 6 }, (_, i, n = near ? 15 : 5) => { const t = i / n, a = from + dir * turns * Math.PI * 2 * t, q = r * (1 - 0.78 * t); return [x + s * (cx + Math.cos(a) * q), cy + Math.sin(a) * q, z + 0.05 + 0.07 * t] }); G.geo(tube(P, thick, near ? 34 : 8, near ? 7 : 3)) }
		roll(w * 0.32, y + h * 0.06, h * 0.52, 1.35, Math.PI * 0.75, -1, w * 0.032); roll(w * 0.2, y - h * 0.52, h * 0.3, 1.1, Math.PI * 1.1, 1, w * 0.024)
		G.geo(tube([[x + s * w * 0.12, y + h * 0.75, z + 0.06], [x + s * w * 0.26, y + h * 0.82, z + 0.1], [x + s * w * 0.42, y + h * 0.42, z + 0.09], [x + s * w * 0.5, y - h * 0.18, z + 0.05], [x + s * w * 0.4, y - h * 0.55, z + 0.03]], w * 0.03, near ? 20 : 6, near ? 7 : 3))
		if (near) for (let i = 0; i < 4; i++) G.geo(new THREE.SphereGeometry(1, 8, 5).scale(w * 0.028, w * 0.075, 0.035).rotateZ(s * (-0.5 - i * 0.42)).translate(x + s * w * (0.05 + i * 0.045), y + h * (1.02 - i * 0.05), z + 0.07))
	}
	if (near) for (let i = -2; i < 3; i++) G.geo(new THREE.SphereGeometry(1, 8, 5).scale(w * 0.026, w * 0.07, 0.035).rotateZ(-i * 0.5).translate(x + i * w * 0.045, y - h * (0.86 - Math.abs(i) * 0.06), z + 0.06))
}
// a long bracket: a scroll at its head, a grooved body, a drop of leaves under it; y its top
export function drop(G, x, y, w, h, d) {
	const near = G.fine; scroll(G, x, y, w, h * 0.55, d); G.as(CARVED, TRIMS); G.box(x - w * 0.36, x + w * 0.36, y - h * 0.68, y - h * 0.5, S - 0.02, S + 0.07)
	const n = near ? 6 : 2; for (let i = 0; i < n; i++) { const e = i / n, q = w * (0.3 - 0.17 * e); for (const s of near ? [-1, 1] : [0]) G.geo(new THREE.SphereGeometry(1, near ? 8 : 4, near ? 5 : 3).scale(q * 0.62, h * 0.055 * (near ? 1 : 2.4), 0.045).rotateZ(s * 0.5).translate(x + s * q * 0.42, y - h * (0.71 + e * 0.27), S + 0.03)); if (near) G.geo(new THREE.SphereGeometry(q * 0.3, 7, 5).translate(x, y - h * (0.73 + e * 0.27), S + 0.06)) }
}
// the balcony's slab and its rail: rings of petals between the bars, a wooden hand rail
export function balcony(G, b) {
	const y = Y['f' + b.f], x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, o = b.out, z = S + o - 0.12, near = G.fine; G.as(CARVED, TRIMS); round(G, x0 + 0.1, x1 - 0.1, y - 0.3, [[0, 0], [o - 0.2, 0], [o - 0.18, 0.05], ...curve(o - 0.16, 0.06, o - 0.05, 0.15, -1, 4), [o, 0.18], [o, 0.28], [o - 0.02, 0.3], [0, 0.3]], o - 0.12)
	balusters(G, x0 + 0.05, x1 - 0.05, y, z); G.as(PAINTED, 0x6b3d2a); G.box(x0 + 0.02, x1 - 0.02, y + 0.97, y + 1.02, z - 0.04, z + 0.04); for (const x of [x0 + 0.05, x1 - 0.05]) G.box(x - 0.035, x + 0.035, y + 0.97, y + 1.02, S, z)
	const n = Math.max(1, Math.round((b.w - 0.6) / 1.1)); G.as(METAL, IRON); if (near) for (let i = 0; i < n; i++) { const c = x0 + b.w * (i + 0.5) / n; for (const r of [0.2, 0.085]) G.geo(new THREE.TorusGeometry(r, 0.013, 5, 22).translate(c, y + 0.52, z + 0.02)); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; G.geo(new THREE.SphereGeometry(1, 7, 4).scale(0.052, 0.024, 0.012).rotateZ(a).translate(c + Math.cos(a) * 0.14, y + 0.52 + Math.sin(a) * 0.14, z + 0.025)) } }
	if (b.f === 2) for (const s of [-1, 1]) { const x = b.x + s * (b.w / 2 - 0.5); scroll(G, x, y - 0.3, 0.32, 0.95, o - 0.2); G.as(CARVED, TRIMS); G.box(x - 0.19, x + 0.19, y - 1.62, y - 1.24, S - 0.02, S + 0.16); if (near) G.geo(new THREE.ConeGeometry(0.17, 0.09, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).translate(x, y - 1.43, S + 0.2)); drop(G, x, y - 1.6, 0.3, 0.75, 0.16) } // great brackets, a cut stone and leaves down the pier
	else if (b.f === 3) for (const s of [-1, 1]) scroll(G, b.x + s * (b.w / 2 - 0.4), y - 0.3, 0.24, 0.7, o - 0.25)
}
export const jambs = (h, d) => ({ ...h, x0: h.x0 - d, x1: h.x1 + d })
// bands of stone, carried round the corners
export function laid(G, K, H, y0, y1, n, out, pad) {
	courses(G, K, H, y0, y1, n, out, pad); const h = (y1 - y0) / n; G.as(CARVED, STONE)
	for (let k = 1; k < K.LEN.length; k++) for (let i = 0; i < n; i++) G.mould(K.on(k, 0) - 0.05, K.on(k, 0) + 0.09, y0 + i * h, [[0, 0.015], [out * 0.8, 0.02], [out, 0.04], [out, h - 0.04], [out * 0.8, h - 0.02], [0, h - 0.015]], false)
}
export function pipe(G, x) { // steps out over every ledge
	const near = G.fine, P = [[x, Y.cornice - 0.1, S + 0.45]]; for (const y of [Y.f4, Y.f3, Y.f2]) P.push([x, y + 0.7, S + 0.12], [x, y + 0.25, S + 0.42], [x, y - 0.45, S + 0.42], [x, y - 0.85, S + 0.14]); P.push([x, 1.3, S + 0.18], [x, 0.4, S + 0.26], [x + 0.08, 0.08, S + 0.4])
	G.as(PAINTED, 0xd8c8a4); G.geo(tube(P, 0.06, near ? 90 : 26, near ? 8 : 4)); if (near) for (const y of [2.2, 3.7, 7.6, 11.8, 15.6]) G.geo(new THREE.TorusGeometry(0.068, 0.013, 4, 12).rotateX(Math.PI / 2).translate(x, y, S + 0.14))
}
// the wall with its openings; street level: foot, channelled piers, the beam and the ledge over them
export function street(G, K) {
	const low = K.ground, up = K.windows, E = K.END
	pierce(G, K.STRIP, [...low.map(h => ({ ...h, back: h.kind === 'open' ? -0.45 : 0 })), ...up], Y.top - 0.2)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -1, -0.1], [x, -1, S], [x, Y.top - 0.2, S], [x, Y.top - 0.2, -0.1], [s, 0, 0])
	// ---- street level: a high smooth foot, channelled piers, a flat beam from pier to pier
	const wide = low.map(h => jambs(h, h.kind === 'portal' ? 0.6 : h.kind === 'barred' ? 0.12 : 0))
	G.as(CARVED, BASE); { const foot = [[0.17, 0], [0.17, 1.95], [0.13, 2.04], [0.13, 2.12], [0.08, 2.2], [0, 2.2]], H = wide.filter(h => h.y0 < 0.9); let x = 0; for (const h of [...H, null]) { const a = h ? h.x0 - 0.14 : E; if (a - x > 0.1) G.mould(x, a, -1.2, foot, false); for (const e of h ? [h.x0 - 0.14, h.x1 + 0.14] : []) G.quad([e, -1.2, S - 0.02], [e, -1.2, S + 0.17], [e, 0.95, S + 0.13], [e, 0.95, S - 0.02], [e < h.x ? 1 : -1, 0, 0]); if (h) x = h.x1 + 0.14 } }
	laid(G, K, wide, 1.02, Y.beam - 0.04, 8, 0.1, 0.16)
	for (const h of low) if (h.kind === 'open' || h.kind === 'glass') { G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, -0.6, h.y1, [[0.15, 0], [0.15, 0.03], [0.02, 0.045], [0, 0.02], [0, 0]]); if (h.kind === 'open') { G.as(CARVED, BASE); G.box(h.x0 - 0.05, h.x1 + 0.05, -1.2, 0.05, -0.45, S + 0.4) } }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.beam, [[0, 0], [0.12, 0.01], [0.12, 0.26], [0.15, 0.28], [0.15, 0.56], [0.19, 0.6], [0.19, 0.66], [0.13, 0.7], [0.13, 0.92]], false)
	G.mould(0, E, Y.ledge, [[0.1, -0.1], [0.15, 0], [0.18, 0.06], ...curve(0.2, 0.07, 0.36, 0.22, -1, 4), [0.4, 0.24], [0.4, 0.34], [0.34, 0.4], [0.05, 0.5], [0, 0.5]], false)
}
// the three storeys over the street and the cornice, of this house and of the next one down the lane (passageHouse.mjs)
export function storeys(G, K, panes) {
	const up = K.windows, E = K.END, near = G.fine, edge = K.LEN.map((_, k) => k ? K.on(k, 0) : 0)
	laid(G, K, up.filter(h => h.f === 2), Y.f2 + 0.62, 9.02, 8, 0.05, 0.62); laid(G, K, up.filter(h => h.f === 3), Y.f3 + 0.62, 12.85, 7, 0.045, 0.72); laid(G, K, up.filter(h => h.f === 4), Y.f4 + 0.6, 16.4, 6, 0.045, 0.4)
	const top = (x, y, w, f, bare) => { // what crowns a window
		if (f === 2) { shield(G, x, y + 0.4, 1.35); for (const s of [-1, 1]) drop(G, x + s * (w / 2 + 0.38), y + 0.72, 0.27, 1.65, 0.27) }
		else if (f === 3 && !bare) { const r = w / 2 + 0.52, hood = { x0: x - r, x1: x + r, y1: y + 0.92, rise: 0.5 }; G.as(CARVED, TRIMS); bands(G, hood, null, [[0, 0.1, 0.16], [0.1, 0.17, 0.27], [0.17, 0.22, 0.32]]); G.mould(x - r - 0.18, x + r + 0.18, y + 0.32, [[0, 0], [0.12, 0.02], [0.2, 0.07], [0.27, 0.09], [0.27, 0.15], [0, 0.17]]); shield(G, x, y + 0.66, 1.05, S + 0.05) }
	}
	up.forEach((o, i) => {
		joinery(G, panes, { ...o, f: 2 }, i + 5); const w = o.x1 - o.x0, foot = Y['f' + o.f] + 0.12; G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, [[0.2, 0], [0.2, 0.07], [0.13, 0.08], [0.12, 0.045], [0.02, 0.045], [0, 0]], true)
		const perch = K.balconies.find(b => b.f === 4 && Math.abs(b.x - o.x) < 0.1); top(o.x, o.y1, w, o.f, perch)
		if (o.f === 4) scroll(G, o.x, o.y1 + 0.42, 0.22, 0.5, 0.18)
		if (!o.door) { G.as(CARVED, TRIMS); G.mould(o.x0 - 0.26, o.x1 + 0.26, o.y0 - 0.13, [[0, 0], [0.05, 0], [0.13, 0.05], [0.13, 0.11], [-0.16, 0.13]]); G.frame(o.x0 + 0.04, o.x1 - 0.04, foot + 0.12, o.y0 - 0.24, [[0.06, 0], [0.05, 0.04], [0, 0.04], [-0.03, 0]], false) }
		if (o.f === 3 && (o.door || K.WAVE)) for (const s of [-1, 1]) column(G, o.x + s * (w / 2 + 0.48), Y.f3, perch ? Y.f4 - 0.3 : o.y1 + 0.34, 0.15)
	})
	G.as(CARVED, TRIMS); const ledge = [[0, 0], [0.05, 0.02], [0.06, 0.08], [0.02, 0.1], [0.02, 0.2], ...curve(0.08, 0.21, 0.27, 0.33, -1, 4), [0.33, 0.35], [0.33, 0.44], [0.27, 0.48], [0, 0.55]]; G.mould(0, E, Y.f3 - 0.53, ledge, false); G.mould(0, E, Y.f4 - 0.5, ledge.map(([a, b]) => [a * 0.75, b * 0.9]), false); G.mould(0, E, Y.cornice - 0.28, [[0, 0], [0.06, 0.02], [0.09, 0.08], [0.09, 0.14], [0, 0.18]], false)
	for (const [k, L] of K.LEN.entries()) { const n = Math.round(L / 0.62); for (let i = 0; i < n; i++) scroll(G, edge[k] + (i + 0.5) * L / n, Y.cornice + 0.46, 0.2, 0.48, 0.52) } // the cornice on its brackets
	if (near) { G.as(CARVED, TRIMS); for (let x = 0.12; x < E - 0.12; x += 0.22) G.box(x, x + 0.12, Y.cornice - 0.08, Y.cornice + 0.03, S, S + 0.08) }
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice + 0.44, [[0, 0], [0.62, 0.02], [0.64, 0.1], ...curve(0.66, 0.11, 0.84, 0.29, -1, 5), [0.9, 0.31], [0.9, 0.42], [0.84, 0.47], [0.1, 0.62], [0.1, 0.8], [-0.3, 0.86]], false)
	for (const b of K.balconies) balcony(G, b)
}
function draw(G, panes, bays, shop, sign) {
	const low = K.ground, up = K.windows, E = K.END, near = G.fine, edge = K.LEN.map((_, k) => k ? K.on(k, 0) : 0); street(G, K)
	for (const h of low) {
		const b = bays[h.side]?.[h.i], o = edge[h.side], paneOf = (x0, x1, y0, y1, kind) => shop(h.side, x0 - o, x1 - o, y0, y1, 0.06, kind)
		if (h.kind === 'shop' && b) shopFront(G, b, h.x, paneOf, (x0, x1, y0, y1, z, q) => q.name && sign(h.side, x0 - o, x1 - o, y0, y1, z, q.name, 'bare'), h.w)
		if (b?.rail) balusters(G, h.x - 2, h.x + 2, 0, 1.45) // the jeweller's iron railing
		if (h.kind === 'barred') barred(G, panes, h); if (h.kind === 'portal') doorway(G, panes, h)
		if (h.kind === 'glass') { // the stairs' own door: black frames up to the beam
			panes.push([h.x0, h.x1, 0.06, h.y1, 0.05, 3.3, h.x0, h.x1, 0.06, h.y1]); G.as(METAL, BLACK); for (const x of [h.x0, h.x - 0.04, h.x1 - 0.08]) G.box(x, x + 0.08, 0.04, h.y1, 0.05, 0.15); for (const y of [0.04, 2.5, h.y1 - 0.08]) G.box(h.x0, h.x1, y, y + 0.08, 0.05, 0.15); G.as(METAL, 0xb9b4a6); for (const s of [-1, 1]) G.box(h.x + s * 0.12 - 0.015, h.x + s * 0.12 + 0.015, 0.85, 1.5, 0.15, 0.2); G.as(CARVED, BASE); G.box(h.x0, h.x1, -1.2, 0.05, 0, S + 0.35)
		}
	}
	storeys(G, K, panes)
	// ---- what has come since
	for (const x of [K.on(1, 0) - 0.12, K.on(2, 0) + 0.14, K.on(2, 14.4), K.on(2, 27.9), K.on(3, 0) - 0.3]) pipe(G, x)
	;[[2, 14.95, 6.9], [2, 19.2, 7.1], [2, 6.45, 14.6], [2, 23.6, 11.2], [2, 32.3, 7.2], [2, 36.3, 10.9], [2, 10.4, 14.5], [4, 8.4, 11.1]].forEach(([k, d, y], i) => cooler(G, K.on(k, d), y, i))
	if (near) { G.as(PAINTED, 0xb9a988); for (const h of low) if (h.kind !== 'portal') for (const x of [h.x0 - 0.45, h.x1 + 0.45]) if (x > edge[h.side] + 0.3 && x < (edge[h.side + 1] ?? E) - 0.3) G.box(x - 0.16, x + 0.16, 3.42, 3.5, S + 0.1, S + 0.34) } // small floodlights
	{ const x = K.on(1, 4.72); G.as(PAINTED, 0x6d4a34); G.box(x - 0.4, x + 0.4, 1.75, 2.35, S + 0.08, S + 0.14); G.as(METAL, 0x9b8b62); G.frame(x - 0.4, x + 0.4, 1.75, 2.35, [[0.04, 0], [0.04, 0.03], [0, 0.03], [0, 0]], false, S + 0.12); const q = (hex, a, b, c, d, e) => { G.as(PAINTED, hex); G.box(x + a, x + b, 1.75 + c, 1.75 + d, S + 0.14, S + 0.141 + e) }; q(0xc9ab84, -0.37, 0.37, 0.03, 0.57, 0); q(0x8a6a4e, -0.37, 0.37, 0.03, 0.16, 0.001); if (near) for (const [a, b, h, hex] of [[-0.37, -0.2, 0.5, 0x7a5844], [-0.2, -0.08, 0.42, 0x94705a], [-0.08, 0, 0.34, 0x6e5142], [0.1, 0.2, 0.36, 0x8a6853], [0.2, 0.37, 0.47, 0x6b4c3d]]) { q(hex, a, b, 0.14, h, 0.002); for (let k = 0; k < 3; k++) for (let m = 0; m < 2; m++) q(0x3d2c26, a + (b - a) * (0.2 + m * 0.4), a + (b - a) * (0.4 + m * 0.4), 0.18 + k * 0.1, 0.24 + k * 0.1, k * 0.1 + 0.27 < h ? 0.003 : -0.001) } } // a picture of the old street, framed on the pier
	{ const x = K.on(2, 3.05); G.as(PAINTED, 0x24405f); G.box(x - 0.2, x + 0.2, 2.62, 2.9, S + 0.1, S + 0.13); G.as(PAINTED, 0xe8ecef); G.box(x - 0.14, x + 0.14, 2.79, 2.82, S + 0.13, S + 0.134); G.box(x - 0.1, x + 0.1, 2.7, 2.72, S + 0.13, S + 0.134) }
	;[[0, 0.55], [1, 1.05], [1, 4.5], [2, 6.35], [2, 6.95], [2, 10.7], [2, 19.3], [2, 23.7]].forEach(([k, d], i) => potted(G, K.on(k, d), 0.95, i + 21))
}

// Draws Nizami 50 (layout and sources: nizami50Core.mjs) with the parts of reliefKit.mjs.
import * as THREE from 'three'
import * as K from './nizami50Core.mjs?v=2'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, scroll, pediment, balusters, plants, balcony, cooler, column, pilaster, joinery, sill, pierce, shopHole, shopFront, barredHole, barred, doorHole, doorway, doorStone, foliage, COURSE, SURROUND, STONE, TRIMS, BASE, IRON, GREY, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=2'

// at: metres round the square's ORIGIN -> [x, z]; y: the paving's height; shop: what draws a shop window's glass and
// lettering on the first, straight wall (nizami.mjs); wing: { bays, shop, sign }, the same for the one down Rəsul Rza, x along
// it from its end at the corner. -> reliefKit.mjs' finish()
export function buildNizami50({ at, y, shop, sign, bays, wing }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	const none = () => {}, o = K.STRIP.on(1, 0), along = f => (x0, x1, ...more) => f(x0 - o, x1 - o, ...more)
	draw(near, panes, shop, sign, bays, { bays: wing.bays, shop: along(wing.shop), sign: along(wing.sign) }); draw(far, [], none, none, bays, { bays: wing.bays, shop: none, sign: none })
	const house = finish(K.STRIP, { near, far, panes, at, y }); house.group.name = 'nizami-50'; return house
}
function draw(G, panes, shop, sign, bays, wing) {
	const O = K.openings(), [, F1, F2, F3, FC] = K.FLOORS, S = SKIN
	// ---- the wall itself: a grid with the openings left out ----
	const holes = O.map(o => ({ ...o })), shops = [], real = []
	bays.forEach((b, i) => { const x = (i + 0.5) * K.BAY; if (b.t === 'real') { real.push(i); return } if (b.t === 'shop') { shops.push([b, x]); holes.push(shopHole(x)) } else if (b.t === 'portal') holes.push(doorHole(x)); else holes.push(barredHole(x)) })
	const W = K.WING; K.BAYS.slice(13).forEach((b, i) => holes.push(b.axis ? { ...doorHole(b.x), kind: i === W.flowers ? 'flowers' : 'portal' } : shopHole(W.x[i], W.w))); holes.push({ x0: W.door - 0.48, x1: W.door + 0.48, y0: -0.6, y1: 2.85, kind: 'small' })
	if (real.length) holes.push({ x0: real[0] * K.BAY, x1: (real.at(-1) + 1) * K.BAY, y0: -0.6, y1: F1 - 0.02, kind: 'real' })
	pierce(G, K, holes, FC + 1.3)
	// ---- the ground floor ----
	for (const [b, x] of shops) shopFront(G, b, x, shop, sign)
	wing.bays.forEach((b, i) => { if (b.t === 'shop' && i !== W.flowers) shopFront(G, b, W.x[i], wing.shop, wing.sign, W.w) })
	for (const h of holes) {
		const c = (h.x0 + h.x1) / 2
		if (h.kind === 'barred') barred(G, panes, h)
		if (h.kind === 'portal') doorway(G, panes, h)
		if (h.kind === 'flowers') flowers(G, h, wing)
		if (h.kind === 'small') { G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, 0, h.y1, SURROUND); pediment(G, c, h.y1 + 0.2, 1.42, 0.36, 0.2); wing.shop(h.x0, h.x1, 0.05, h.y1, 'books'); G.as(METAL, GREY); for (const x of [h.x0 + 0.03, h.x1 - 0.03]) G.box(x - 0.03, x + 0.03, 0, h.y1, 0.07, 0.14); for (const y of [0.05, 2.2, h.y1 - 0.04]) G.box(h.x0, h.x1, y - 0.03, y + 0.03, 0.07, 0.14); G.as(PAINTED, 0xc8c8c4); G.box(h.x0 + 0.12, h.x0 + 0.145, 0.85, 1.4, 0.14, 0.18); G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0.02, 0, S + 0.12) }
		if (h.kind === 'door') { panes.push([h.x0, h.x1, 0.05, h.y1, 0.06, 1.126, h.x0, h.x1, 0, h.y1]); G.as(METAL, GREY); for (const x of [c - 0.5, c + 0.5]) G.box(x - 0.03, x + 0.03, 0, 2.6, 0.05, 0.13); G.box(h.x0, h.x1, 2.35, 2.95, 0.05, 0.15); G.box(h.x0, h.x1, 0, 0.08, 0.05, 0.13); scroll(G, c, h.y1 + 0.42, 0.3, 0.7, 0.28); G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0, 0, S + 0.2) }
	}
	G.as(CARVED, BASE); { const gaps = holes.filter(h => h.y0 < 0.3).map(h => [h.x0 - 0.13, h.x1 + 0.13]).sort((a, b) => a[0] - b[0]); let x = 0; for (const [a, b] of [...gaps, [K.END, K.END]]) { if (a - x > 0.1) G.mould(x, a, -0.6, [[0.07, 0], [0.07, 1.08], [0.04, 1.13], [0, 1.15]], false); x = b } }
	G.as(CARVED, TRIMS); G.mould(0, K.END, F1 - 0.12, [[0, 0], [0.03, 0.01], [0.07, 0.06], [0.1, 0.07], [0.1, 0.14], [0, 0.17]], false); G.mould(0, K.END, F2 - 0.2, COURSE, false); G.mould(0, K.END, F3 - 0.14, [[0, 0], [0.05, 0.03], [0.08, 0.08], [0.08, 0.13], [0, 0.15]], false)
	// ---- the storeys ----
	O.forEach((o, i) => {
		if (o.kind === 'door') return
		const c = (o.x0 + o.x1) / 2, w = o.x1 - o.x0; joinery(G, panes, o, i + 1)
		if (o.drum) { G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, [[0.14, 0], [0.14, 0.05], [0.03, 0.06], [0, 0.03], [0, 0]]); return }
		G.as(CARVED, TRIMS); G.frame(o.x0, o.x1, o.y0, o.y1, SURROUND)
		if (!o.door) sill(G, c, o.y0, w)
		if (o.f === 1 && !o.door) { G.as(CARVED, TRIMS); G.box(c - 0.55, c + 0.55, o.y0 - 0.55, o.y0 - 0.2, S - 0.02, S + 0.035) }
		if (o.f === 1 && o.door) scroll(G, c, o.y1 + 0.52, 0.24, 0.5, 0.2)
		if (o.f === 2) { G.as(CARVED, TRIMS); G.box(c - w / 2 - 0.2, c + w / 2 + 0.2, o.y1 + 0.23, o.y1 + 0.42, S - 0.02, S + 0.06); for (const s of [-1, 1]) scroll(G, c + s * (w / 2 + 0.33), o.y1 + 0.42, 0.15, 0.5, 0.2); pediment(G, c, o.y1 + 0.42, w + 0.75, o.b.axis === 2 ? 0.6 : 0.46); if (!o.b.axis) balusters(G, o.x0 - 0.12, o.x1 + 0.12, F2 + 0.13, S + 0.16) }
	})
	for (const b of K.BAYS) {
		if (b.axis) { const big = b.axis === 2; balcony(G, b.x, F1 + 0.18, big ? 3.5 : 2.6, 1.15, b.i, K.carried(b.x, big ? 3.5 : 2.6, F1 + 0.18, holes)); balcony(G, b.x, F2 + 0.16, big ? b.west ? 3.6 : 3.9 : 2.6, 1.05, b.i + 1, true); balcony(G, b.x, F3 + 0.15, 2.3, 0.95, b.i + 2, true); if (big) for (const s of [-1, 1]) pilaster(G, b.x + s * 1.62, F2 + 0.16, FC, 0.46) }
		else { if (b.ac < 3) cooler(G, b.x - 1.45, F1 + 1.2 + 0.2 * b.ac, b.i); if (b.ac % 2) cooler(G, b.x + 1.45, F3 + 0.9, b.i + 1); if (b.ac === 4) cooler(G, b.x - 1.45, F2 + 1.9, b.i + 2) }
	}
	// ---- the round corner ----
	for (const s of [-1, 1]) { column(G, K.MID + s * 2.3, F2 + 0.12, FC, 0.27); scroll(G, K.MID + s * 1.95, F2 - 0.2, 0.34, 0.9, 0.42); for (const x of [0.58, 1.76]) { G.as(CARVED, TRIMS); G.box(K.MID + s * x - 0.09, K.MID + s * x + 0.09, 5.3, 7.9, S - 0.02, S + 0.13) } }
	for (const [y, w, d] of [[5.12, 3.9, 0.5], [F2 + 0.16, 4.1, 0.6], [F3 + 0.15, 3.7, 0.55]]) { const x0 = K.MID - w / 2, x1 = K.MID + w / 2; G.as(CARVED, TRIMS); G.mould(x0 + 0.1, x1 - 0.1, y - 0.24, [[0, 0], [d - 0.3, 0.02], ...curve(d - 0.28, 0.04, d - 0.14, 0.13, -1, 4), [d - 0.1, 0.14], [d - 0.1, 0.23], [0, 0.24]]); balusters(G, x0, x1, y, S + d - 0.14); plants(G, x0 + 0.2, x1 - 0.1, y + 0.7, S + d - 0.12, y) }
	G.as(CARVED, TRIMS); G.mould(K.MID - 2, K.MID + 2, 7.95, [[0, 0], [0.12, 0.02], [0.14, 0.08], [0.22, 0.14], [0.22, 0.2], [0, 0.22]])
	// ---- cornice and parapet ----
	// (its far end stands clear over the next house: closed off and the cornice led round it)
	const E = K.END - 0.6; G.as(WALL, STONE); G.quad([K.END, -0.6, -0.4], [K.END, -0.6, S], [K.END, K.TOP - 0.18, S - 0.05], [K.END, K.TOP - 0.18, -0.4], [1, 0, 0])
	const crown = [[0, 0], [0.05, 0], [0.05, 0.14], [0.08, 0.14], [0.08, 0.28], [0.12, 0.33], [0.04, 0.35], [0.04, 0.62], ...curve(0.06, 0.64, 0.16, 0.72, -1, 3), [0.16, 0.9], [0.6, 0.93], [0.62, 0.95], [0.62, 1.08], ...curve(0.63, 1.1, 0.76, 1.22, 1, 4), [0.76, 1.27], [0, 1.36]]; G.as(CARVED, TRIMS); G.mould(0, E, FC, crown, false); G.mould(E, K.END, FC, crown)
	for (let x = 0.1; x < K.END - 0.1; x += G.fine ? 0.2 : 0.4) G.box(x, x + 0.115, FC + 0.735, FC + 0.89, S + 0.15, S + 0.27); for (let x = 0.3; x < K.END; x += 0.8) { G.box(x - 0.1, x + 0.1, FC + 0.79, FC + 0.92, S + 0.27, S + 0.55); G.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8).rotateZ(Math.PI / 2).translate(x, FC + 0.8, S + 0.5)) }
	G.as(WALL, STONE); G.box(0, K.END, FC + 1.3, K.TOP - 0.18, -0.25, S - 0.05); G.as(CARVED, TRIMS); G.mould(0, K.END, K.TOP - 0.2, [[0, 0], [0.05, 0.03], [0.09, 0.08], [0.09, 0.16], [-0.55, 0.2]], false, S - 0.05); for (const b of K.BAYS) G.box(b.x - b.w / 2 - 0.25, b.x - b.w / 2 + 0.25, FC + 1.34, K.TOP - 0.2, S - 0.06, S + 0.03)
	// ---- pipes, cables, lamps ----
	for (const x of [K.BAY * 5 + 0.25, K.BAY * 10, K.BAY * 12 + 0.6, K.ARC1 + 0.35, K.WING.door + K.BAYS.at(-1).w + 0.05, K.BAY * 3 - 0.2]) { G.as(PAINTED, 0xb9ab8f); for (const [y0, y1] of [[0.35, F1 - 0.3], [F1 + 0.35, F2 - 0.45], [F2 + 0.35, FC - 0.3]]) G.geo(new THREE.CylinderGeometry(0.055, 0.055, y1 - y0, 10).translate(x, (y0 + y1) / 2, S + 0.1)); for (const [y0, y1, z] of [[F1 - 0.3, F1 + 0.35, 0.2], [F2 - 0.45, F2 + 0.35, 0.28]]) G.geo(tube([[x, y0, S + 0.1], [x, y0 + 0.12, S + 0.11], [x, (y0 + y1) / 2, S + z], [x, y1 - 0.12, S + 0.11], [x, y1, S + 0.1]], 0.055, 10, 9)); G.geo(tube([[x, 0.4, S + 0.1], [x, 0.22, S + 0.12], [x, 0.12, S + 0.28]], 0.055, 6, 9)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.3, 10).translate(x, FC - 0.2, S + 0.13)); G.as(METAL, 0x6d6656); for (const y of [1.2, 3, 5.4, 7.2, 9.6, 11.6, 14]) G.geo(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 10).translate(x, y, S + 0.1)) }
	if (!G.fine) return
	G.as(METAL, 0x2a2927); for (const [x0, x1, y, sag] of [[K.BAY * 7.1, K.BAY * 10.9, F2 - 0.3, 0.12], [K.BAY * 7.1, K.BAY * 10.9, F2 - 0.36, 0.2], [K.BAY * 0.7, K.BAY * 5, F2 - 0.3, 0.16], [K.BAY * 7.2, K.BAY * 9.9, F3 - 0.22, 0.1]]) { const n = 12, P = []; for (let i = 0; i <= n; i++) P.push([x0 + (x1 - x0) * i / n, y - sag * Math.abs(Math.sin(i / n * Math.PI * 3)), S + 0.03]); G.geo(tube(P, 0.009, 60, 4)) }
	for (const b of K.BAYS) if (!b.axis && b.i % 2 && b.ac !== 1) G.geo(tube([[b.x + 1.9, F3, S + 0.02], [b.x + 1.86, F2 + 2, S + 0.025], [b.x + 1.92, F1 + 1.5, S + 0.02], [b.x + 1.9, F1 + 0.2, S + 0.02]], 0.008, 16, 4))
}
// the flower shop in the last doorway: open, a painted board under the arch, ivy up its sides, pots out on the paving
function flowers(G, h, wing) {
	const c = (h.x0 + h.x1) / 2, rnd = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v) }, b = wing.bays[K.WING.flowers]
	wing.shop(h.x0, h.x1, 0.02, h.y1, 'flowers'); doorStone(G, h)
	G.as(PAINTED, 0x5a1650); G.box(c - 0.98, c + 0.98, 2.55, 3.1, SKIN - 0.06, SKIN + 0.04); wing.sign(c - 0.9, c + 0.9, 2.6, 3.05, SKIN + 0.045, b)
	for (const s of [-1, 1]) foliage(G, 330, 5 + s, (p, q, r) => { const u = p ** 0.8; return u < 0.72 ? [c + s * (1.2 + 0.16 * (q - 0.5) * 2), 0.5 + u / 0.72 * 2.2, SKIN + 0.05 + 0.12 * r] : [c + s * Math.cos((u - 0.72) / 0.28 * 1.45) * (1.22 + 0.13 * (q - 0.5) * 2), 2.65 + Math.sin((u - 0.72) / 0.28 * 1.45) * 1.15, SKIN + 0.05 + 0.13 * r] }, 0.055)
	for (let i = 0; i < 14; i++) { // the pots, tall ones by the wall
		const s = i % 2 ? 1 : -1, k = i >> 1, back = k < 3, x = c + s * (back ? 1.28 + 0.24 * k : 1.12 + 0.2 * (k - 3)), z = SKIN + (back ? 0.27 : 0.62 + 0.1 * rnd(i)), H = back ? 0.3 : 0.2 + 0.06 * rnd(i + 3), r = back ? 0.13 : 0.1
		G.as(PAINTED, [0x2b2b2c, 0x8a4a30, 0x35566a, 0xb9a88c, 0x3a3a3a][i % 5]); G.geo(new THREE.CylinderGeometry(r, r * 0.76, H, G.fine ? 14 : 7).translate(x, H / 2, z)); G.as(PAINTED, 0x33261c); G.geo(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.01, 10).translate(x, H - 0.005, z))
		foliage(G, back ? 90 : 55, i + 20, (p, q, t) => { const a = q * 6.283, R = (back ? 0.24 : 0.17) * Math.sqrt(t); return [x + Math.cos(a) * R, H + 0.02 + p * (back ? 0.62 : 0.26), z + Math.sin(a) * R * 0.8] }, 0.06)
		if (!back) for (let j = 0; j < 7; j++) { const a = j * 2.4, R = 0.05 + 0.015 * j; G.as(PAINTED, [0xc22339, 0xf0b9c8, 0xf4d23c, 0xf6f2ea, 0x8f56a8][(i + (j > 4)) % 5]); G.geo(new THREE.SphereGeometry(0.028, 6, 4).scale(1, 0.7, 1).translate(x + Math.cos(a) * R, H + 0.27 + 0.03 * rnd(j + i), z + Math.sin(a) * R)) }
	}
}

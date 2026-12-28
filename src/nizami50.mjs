// Draws Nizami 50 (layout and sources: nizami50Core.mjs) with the parts of reliefKit.mjs.
import * as THREE from 'three'
import * as K from './nizami50Core.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, scroll, pediment, balusters, plants, balcony, cooler, column, pilaster, joinery, sill, COURSE, SURROUND, STONE, TRIMS, BASE, IRON, GREY, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=1'

// at: metres round the square's ORIGIN -> [x, z]; y: the paving's height; shop: what draws a shop window's glass and
// lettering on the first, straight wall (nizami.mjs). -> reliefKit.mjs' finish()
export function buildNizami50({ at, y, shop, sign, bays }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	draw(near, panes, shop, sign, bays); draw(far, [], () => {}, () => {}, bays)
	const house = finish(K.STRIP, { near, far, panes, at, y }); house.group.name = 'nizami-50'; return house
}
function draw(G, panes, shop, sign, bays) {
	const O = K.openings(), [, F1, F2, F3, FC] = K.FLOORS, S = SKIN
	// ---- the wall itself: a grid with the openings left out ----
	const holes = O.map(o => ({ ...o })), shops = [], real = []
	bays.forEach((b, i) => { const x = (i + 0.5) * K.BAY; if (b.t === 'real') { real.push(i); return } if (b.t === 'shop') { shops.push([b, x]); holes.push({ x0: x - K.SHOP.w / 2, x1: x + K.SHOP.w / 2, y0: -0.6, y1: K.SHOP.top, kind: 'shop' }) } else if (b.t === 'portal') holes.push({ x0: x - 1.15, x1: x + 1.15, y0: -0.6, y1: 3.75, kind: 'portal', arch: 1 }); else holes.push({ x0: x - 0.65, x1: x + 0.65, y0: 1, y1: 3.1, kind: 'barred' }) })
	for (const b of K.BAYS) if (b.west) holes.push(b.axis ? { x0: b.x - 1.15, x1: b.x + 1.15, y0: -0.6, y1: 3.75, kind: 'portal', arch: 1 } : { x0: b.x - 0.65, x1: b.x + 0.65, y0: 1, y1: 3.1, kind: 'barred' })
	if (real.length) holes.push({ x0: real[0] * K.BAY, x1: (real.at(-1) + 1) * K.BAY, y0: -0.6, y1: F1 - 0.02, kind: 'real' })
	const uniq = a => a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 1e-4), X = uniq([0, K.END, ...G.cuts(K.ARC0, K.ARC1), ...holes.flatMap(h => [h.x0, h.x1])]), Y = uniq([-0.6, 0.55, FC + 1.3, ...holes.flatMap(h => [h.y0, h.y1])])
	for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const cx = (X[i] + X[i - 1]) / 2, cy = (Y[j] + Y[j - 1]) / 2; if (holes.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue; G.as(WALL, cy < 0.55 ? BASE : STONE); G.quad([X[i - 1], Y[j - 1], S], [X[i], Y[j - 1], S], [X[i], Y[j], S], [X[i - 1], Y[j], S], [0, 0, 1]) }
	for (const h of holes) { // the sides of the openings, and the stone over the arched ones
		if (h.kind === 'real') continue; G.as(CARVED, STONE); const { x0, x1, y0 } = h, r = (x1 - x0) / 2, y1 = h.arch ? h.y1 - r : h.y1, c = (x0 + x1) / 2
		G.quad([x0, y0, 0], [x0, y0, S], [x0, y1, S], [x0, y1, 0], [1, 0, 0]); G.quad([x1, y0, 0], [x1, y0, S], [x1, y1, S], [x1, y1, 0], [-1, 0, 0]); const C = G.cuts(x0, x1); for (let i = 1; i < C.length; i++) { G.quad([C[i - 1], y0, 0], [C[i], y0, 0], [C[i], y0, S], [C[i - 1], y0, S], [0, 1, 0]); if (!h.arch) G.quad([C[i - 1], y1, 0], [C[i], y1, 0], [C[i], y1, S], [C[i - 1], y1, S], [0, -1, 0]) }
		if (h.arch) for (let i = 0; i < 18; i++) { const p = k => { const a = Math.PI * (1 - k / 18); return [c + Math.cos(a) * r, y1 + Math.sin(a) * r, [-Math.cos(a), -Math.sin(a), 0]] }, [ax, ay, na] = p(i), [bx, by, nb] = p(i + 1); G.quad([ax, ay, 0], [bx, by, 0], [bx, by, S], [ax, ay, S], na, nb, nb, na); G.as(WALL, STONE); G.quad([ax, ay, S], [bx, by, S], [bx, h.y1, S], [ax, h.y1, S], [0, 0, 1]); G.as(CARVED, TRIMS); for (const [u, v, z0, z1] of [[0, 0.17, 0.06, 0.06], [0.17, 0.25, 0.06, 0.1], [0.25, 0.25, 0.1, 0]]) { const q = (k, d, z) => { const a = Math.PI * (1 - k / 18); return [c + Math.cos(a) * (r + d), y1 + Math.sin(a) * (r + d), S + z] }; const mid = Math.PI * (1 - (i + 0.5) / 18); G.quad(q(i, u, z0), q(i + 1, u, z0), q(i + 1, v, z1), q(i, v, z1), u === v ? [Math.cos(mid), Math.sin(mid), 0] : [0, 0, 1]) } }
	}
	// ---- the ground floor ----
	for (const [b, x] of shops) {
		const h = K.SHOP.w / 2, top = K.SHOP.glass, a = x - h, e = x + h, dw = b.door ? 1.15 : 0, m = e - dw
		G.as(CARVED, TRIMS); G.frame(a, e, -0.6, K.SHOP.top, [[0.12, 0], [0.12, 0.04], [0.02, 0.055], [0, 0.03], [0, 0]])
		shop(a, m, b.door ? 0.1 : 0.45, top, b.kind); if (dw) shop(m, e, 0.06, top, b.kind)
		G.as(METAL, GREY); const f = (x0, x1, y0, y1) => { for (const [p, q, r, s] of [[x0, x1, y0, y0 + 0.06], [x0, x1, y1 - 0.06, y1], [x0, x0 + 0.05, y0 + 0.06, y1 - 0.06], [x1 - 0.05, x1, y0 + 0.06, y1 - 0.06]]) G.box(p, q, r, s, 0.05, 0.13) }
		f(a, m, b.door ? 0.1 : 0.45, top); if (dw) { f(m, e, 0.04, 2.35); f(m, e, 2.35, top); G.as(PAINTED, 0xc8c8c4); G.box(m + 0.13, m + 0.16, 0.8, 1.5, 0.15, 0.18) }
		G.as(CARVED, BASE); G.box(a, m, -0.6, b.door ? 0.1 : 0.45, 0, 0.2); if (dw) G.box(m, e, -0.6, 0.04, 0, S + 0.1)
		G.as(PAINTED, GREY); G.box(a, e, top, K.SHOP.top, 0, 0.17); sign(x - h * 0.92, x + h * 0.92, top + 0.1, K.SHOP.top - 0.1, 0.185, b)
		if (G.fine) for (const s of G.as(METAL, IRON) && [-0.9, 0, 0.9]) { G.geo(tube([[x + s, K.SHOP.top + 0.12, S], [x + s, K.SHOP.top + 0.2, S + 0.2], [x + s, K.SHOP.top + 0.13, S + 0.34]], 0.012, 6, 5)); G.geo(new THREE.CylinderGeometry(0.03, 0.065, 0.12, 10).rotateX(0.7).translate(x + s, K.SHOP.top + 0.08, S + 0.37)) }
	}
	for (const h of holes) {
		const c = (h.x0 + h.x1) / 2
		if (h.kind === 'barred') { G.as(CARVED, TRIMS); G.frame(h.x0, h.x1, h.y0, h.y1, SURROUND); sill(G, c, h.y0, 1.3); panes.push([h.x0, h.x1, h.y0, h.y1, 0.06, c, h.x0, h.x1, h.y0, h.y1]); G.as(METAL, IRON); for (let i = 1; i < 9; i++) { const x = h.x0 + 1.3 * i / 9; G.box(x - 0.009, x + 0.009, h.y0, h.y1, 0.2, 0.218) } for (const y of [1.3, 2.05, 2.8]) G.box(h.x0, h.x1, y - 0.012, y + 0.012, 0.195, 0.224) }
		if (h.kind === 'portal') { // panelled leaves under a fanlight, columns and a great keystone by them
			G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 0, 2.62, 0.02, 0.07); for (const s of [-1, 1]) for (const [y0, y1] of [[0.2, 0.75], [0.9, 1.7], [1.85, 2.45]]) { G.as(PAINTED, 0x4a2b1a); G.frame(c + s * 0.56 - 0.36, c + s * 0.56 + 0.36, y0, y1, [[0.06, 0], [0.05, 0.03], [0, 0.03], [-0.03, 0]], false, 0.07); G.box(c + s * 0.56 - 0.24, c + s * 0.56 + 0.24, y0 + 0.12, y1 - 0.12, 0.07, 0.1) } G.as(METAL, 0x9a7a3a); G.box(c + 0.06, c + 0.09, 1.05, 1.4, 0.1, 0.15); G.as(PAINTED, 0x3a2115); G.box(h.x0, h.x1, 2.6, 2.74, 0.02, 0.14); panes.push([h.x0, h.x1, 2.74, h.y1, 0.05, c, h.x0, h.x1, 0, h.y1]); for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; G.as(METAL, IRON); G.geo(tube([[c, 2.75, 0.08], [c + Math.cos(a) * 1.13, 2.62 + Math.sin(a) * 1.1, 0.08]], 0.012, 1, 4)) }
			scroll(G, c, h.y1 + 0.42, 0.3, 0.75, 0.3); G.as(CARVED, TRIMS); for (const s of [-1, 1]) { G.box(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 0.5, 2.5, S - 0.02, S + 0.08); G.mould(c + s * 1.5 - 0.2, c + s * 1.5 + 0.2, 2.48, [[0.08, 0], [0.12, 0.04], [0.15, 0.1], [0.15, 0.16], [0, 0.18]]) } G.as(CARVED, BASE); G.box(h.x0, h.x1, -0.6, 0.0, 0, S + 0.28)
		}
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
		if (b.axis) { const big = b.axis === 2; balcony(G, b.x, F1 + 0.18, big ? 3.5 : 2.6, 1.15, b.i, true); balcony(G, b.x, F2 + 0.16, big ? 3.9 : 2.6, 1.05, b.i + 1, true); balcony(G, b.x, F3 + 0.15, 2.3, 0.95, b.i + 2, true); if (big) for (const s of [-1, 1]) pilaster(G, b.x + s * 1.62, F2 + 0.16, FC, 0.46) }
		else { if (b.ac < 3) cooler(G, b.x - 1.45, F1 + 1.2 + 0.2 * b.ac, b.i); if (b.ac % 2) cooler(G, b.x + 1.45, F3 + 0.9, b.i + 1); if (b.ac === 4) cooler(G, b.x - 1.45, F2 + 1.9, b.i + 2) }
	}
	// ---- the round corner ----
	for (const s of [-1, 1]) { column(G, K.MID + s * 2.3, F2 + 0.12, FC, 0.27); scroll(G, K.MID + s * 1.95, F2 - 0.2, 0.34, 0.9, 0.42); for (const x of [0.58, 1.76]) { G.as(CARVED, TRIMS); G.box(K.MID + s * x - 0.09, K.MID + s * x + 0.09, 5.3, 7.9, S - 0.02, S + 0.13) } }
	for (const [y, w, d] of [[5.12, 3.9, 0.5], [F2 + 0.16, 4.1, 0.6], [F3 + 0.15, 3.7, 0.55]]) { const x0 = K.MID - w / 2, x1 = K.MID + w / 2; G.as(CARVED, TRIMS); G.mould(x0 + 0.1, x1 - 0.1, y - 0.24, [[0, 0], [d - 0.3, 0.02], ...curve(d - 0.28, 0.04, d - 0.14, 0.13, -1, 4), [d - 0.1, 0.14], [d - 0.1, 0.23], [0, 0.24]]); balusters(G, x0, x1, y, S + d - 0.14); plants(G, x0 + 0.2, x1 - 0.1, y + 0.7, S + d - 0.12, y) }
	G.as(CARVED, TRIMS); G.mould(K.MID - 2, K.MID + 2, 7.95, [[0, 0], [0.12, 0.02], [0.14, 0.08], [0.22, 0.14], [0.22, 0.2], [0, 0.22]])
	// ---- cornice and parapet ----
	G.as(CARVED, TRIMS); G.mould(0, K.END, FC, [[0, 0], [0.05, 0], [0.05, 0.14], [0.08, 0.14], [0.08, 0.28], [0.12, 0.33], [0.04, 0.35], [0.04, 0.62], ...curve(0.06, 0.64, 0.16, 0.72, -1, 3), [0.16, 0.9], [0.6, 0.93], [0.62, 0.95], [0.62, 1.08], ...curve(0.63, 1.1, 0.76, 1.22, 1, 4), [0.76, 1.27], [0, 1.36]], false)
	for (let x = 0.1; x < K.END - 0.1; x += G.fine ? 0.2 : 0.4) G.box(x, x + 0.115, FC + 0.735, FC + 0.89, S + 0.15, S + 0.27); for (let x = 0.3; x < K.END; x += 0.8) { G.box(x - 0.1, x + 0.1, FC + 0.79, FC + 0.92, S + 0.27, S + 0.55); G.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8).rotateZ(Math.PI / 2).translate(x, FC + 0.8, S + 0.5)) }
	G.as(WALL, STONE); G.box(0, K.END, FC + 1.3, K.TOP - 0.18, -0.25, S - 0.05); G.as(CARVED, TRIMS); G.mould(0, K.END, K.TOP - 0.2, [[0, 0], [0.05, 0.03], [0.09, 0.08], [0.09, 0.16], [-0.55, 0.2]], false, S - 0.05); for (const b of K.BAYS) G.box(b.x - b.w / 2 - 0.25, b.x - b.w / 2 + 0.25, FC + 1.34, K.TOP - 0.2, S - 0.06, S + 0.03)
	// ---- pipes, cables, lamps ----
	for (const x of [K.BAY * 5 + 0.25, K.BAY * 10, K.BAY * 12 + 0.6, K.ARC1 + 0.5, K.BAY * 3 - 0.2]) { G.as(PAINTED, 0xb9ab8f); for (const [y0, y1] of [[0.35, F1 - 0.3], [F1 + 0.35, F2 - 0.45], [F2 + 0.35, FC - 0.3]]) G.geo(new THREE.CylinderGeometry(0.055, 0.055, y1 - y0, 10).translate(x, (y0 + y1) / 2, S + 0.1)); for (const [y0, y1, z] of [[F1 - 0.3, F1 + 0.35, 0.2], [F2 - 0.45, F2 + 0.35, 0.28]]) G.geo(tube([[x, y0, S + 0.1], [x, y0 + 0.12, S + 0.11], [x, (y0 + y1) / 2, S + z], [x, y1 - 0.12, S + 0.11], [x, y1, S + 0.1]], 0.055, 10, 9)); G.geo(tube([[x, 0.4, S + 0.1], [x, 0.22, S + 0.12], [x, 0.12, S + 0.28]], 0.055, 6, 9)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.3, 10).translate(x, FC - 0.2, S + 0.13)); G.as(METAL, 0x6d6656); for (const y of [1.2, 3, 5.4, 7.2, 9.6, 11.6, 14]) G.geo(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 10).translate(x, y, S + 0.1)) }
	if (!G.fine) return
	G.as(METAL, 0x2a2927); for (const [x0, x1, y, sag] of [[K.BAY * 7.1, K.BAY * 10.9, F2 - 0.3, 0.12], [K.BAY * 7.1, K.BAY * 10.9, F2 - 0.36, 0.2], [K.BAY * 0.7, K.BAY * 5, F2 - 0.3, 0.16], [K.BAY * 7.2, K.BAY * 9.9, F3 - 0.22, 0.1]]) { const n = 12, P = []; for (let i = 0; i <= n; i++) P.push([x0 + (x1 - x0) * i / n, y - sag * Math.abs(Math.sin(i / n * Math.PI * 3)), S + 0.03]); G.geo(tube(P, 0.009, 60, 4)) }
	for (const b of K.BAYS) if (!b.axis && b.i % 2 && b.ac !== 1) G.geo(tube([[b.x + 1.9, F3, S + 0.02], [b.x + 1.86, F2 + 2, S + 0.025], [b.x + 1.92, F1 + 1.5, S + 0.02], [b.x + 1.9, F1 + 0.2, S + 0.02]], 0.008, 16, 4))
}

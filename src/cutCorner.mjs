// Draws the house of 1890 with a cut corner on Nizami and Gogol Street (layout and sources: cutCornerCore.mjs) with the
// parts of reliefKit.mjs: a banded ground floor, a pedimented porch of pilasters on each side and on the corner, plain
// balconies on boards, and the pipes, coolers and patched window frames that have come since.
import * as THREE from 'three'
import * as K from './cutCornerCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { builder, finish, curve, tube, scroll, pierce, bands, round, pediment, balusters, plants, cooler, pilaster, joinery, sill, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=3'

const S = SKIN, TINT = { [STONE]: 0xccba9b, [TRIMS]: 0xd9ccb2, [BASE]: 0x9f8764 }, BOARDS = 0x7d3d26, DOOR = 0x3a2115 // greyer than its neighbours, brown at the foot (photo)
const rnd = (a, b) => { const v = Math.sin(a * 91.7 + b * 12.9898) * 43758.5453; return v - Math.floor(v) }

// bays: [Gogol Street's, Nizami's] shops (nizamiCore.mjs); shop(side, x0, x1, y0, y1, kind), sign(side, x0, x1, y0, y1, z, b):
// their glass and lettering, x along that wall (nizami.mjs). -> reliefKit.mjs' finish()
export function buildCutCorner({ at, y, shop, sign, bays }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, shop, sign, bays); draw(far, [], () => {}, () => {}, bays)
	const house = finish(K.STRIP, { near, far, panes, at, y }); house.group.name = 'cut-corner'; return house
}
function balcony(G, b, i) { // boards on iron beams, a plain rail
	const y = b.f === 1 ? K.Y.f1 : K.Y.f2, d = b.f === 1 ? 1.15 : 1, z = S + d, w = b.x1 - b.x0
	G.as(METAL, 0x2c2320); const n = Math.max(2, Math.round(w / 1.1)); for (let k = 0; k <= n; k++) { const x = b.x0 + 0.1 + (w - 0.2) * k / n; G.box(x - 0.04, x + 0.04, y - 0.14, y - 0.04, 0.1, z - 0.04) }
	const m = G.fine ? 7 : 1; for (let k = 0; k < m; k++) { G.as(PAINTED, BOARDS, 0.8 + 0.4 * rnd(i, k)); G.box(b.x0, b.x1, y - 0.05, y, S + d * k / m + 0.004, S + d * (k + 1) / m - 0.004) }
	G.as(PAINTED, 0x33241d); G.box(b.x0 - 0.03, b.x1 + 0.03, y - 0.17, y + 0.03, z - 0.03, z + 0.03); for (const x of [b.x0, b.x1]) G.box(x - 0.03, x + 0.03, y - 0.17, y + 0.03, S - 0.02, z)
	balusters(G, b.x0 + 0.03, b.x1 - 0.03, y, z - 0.03); if (i % 3 === 1) plants(G, b.x0 + 0.2, b.x1 - 0.1, y + 0.7, z, i)
}
function draw(G, panes, shop, sign, bays) {
	const Y = K.Y, E = K.END, low = K.ground(bays), up = K.openings
	pierce(G, K.STRIP, [...low, ...up], Y.cornice + 0.2)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -0.6, -0.1], [x, -0.6, S], [x, Y.top - 0.1, S], [x, Y.top - 0.1, -0.1], [s, 0, 0])

	// ---- the ground floor: a brown foot, bands of stone over it but for the strips by the corner ----
	const solid = (y0, y1) => { const out = []; let x = 0; for (const h of [...low.filter(h => h.y0 < y1 && h.y1 + 0.2 > y0), { x0: E + 0.2, x1: E }]) { if (h.x0 - 0.2 - x > 0.15) out.push([x, h.x0 - 0.2]); x = h.x1 + 0.2 } return out }
	for (const [a, b] of solid(0, 1.3)) { G.as(CARVED, BASE); G.mould(a, b, -0.6, [[0.09, 0], [0.09, Y.base + 0.5], [0, Y.base + 0.5]], false); G.as(CARVED, TRIMS); G.mould(a, b, Y.base - 0.12, [[0.09, 0], [0.12, 0.02], [0.12, 0.09], [0.06, 0.13], [0, 0.15]], false); G.mould(a, b, -0.6, [[0.17, 0], [0.17, 0.72], [0.13, 0.78], [0.05, 0.8]], false) }
	const N = 8, H = (4.45 - Y.base - 0.05) / N, bare = [[K.off(0, 1.15), K.on(1, 0.3)], [K.on(1, K.LEN[1] - 0.3), K.off(2, 1.15)]]
	for (let k = 0; k < N; k++) {
		const y = Y.base + 0.05 + k * H
		for (const [a, b] of solid(y, y + H)) { let x = a; for (const [p, q] of [...bare, [b, b]]) { if (q <= x) continue; const e = Math.min(b, p); if (e - x > 0.1) { G.as(CARVED, STONE, 0.95 + 0.09 * rnd(k, Math.round(a))); G.mould(x, e, y, [[0, 0.02], [0.045, 0.025], [0.055, 0.045], [0.055, H - 0.045], [0.045, H - 0.025], [0, H - 0.02]], false) } x = Math.max(x, q); if (x >= b) break } }
	}
	low.forEach((h, i) => {
		const { x, x0, x1, b } = h, r = h.arch && h.y1 - h.rise
		if (h.kind === 'shop') {
			const o = K.on(h.side, 0), door = b.door, m = door ? x1 - 0.98 : x1, foot = 0.42
			G.as(CARVED, TRIMS); bands(G, h, 0, [[0.17, 0.21, 0.09]]); G.as(CARVED, BASE); G.box(x0, m, -0.6, foot, 0, S + 0.02); if (door) G.box(m, x1, -0.6, 0.05, 0, S + 0.1)
			shop(h.side, x0 - o, m - o, foot, h.y1, b.kind); if (door) shop(h.side, m - o, x1 - o, 0.06, h.y1, b.kind)
			G.as(METAL, IRON); for (const [p, q, y0] of door ? [[x0, m, foot], [m, x1, 0.05]] : [[x0, x1, foot]]) { G.box(p, p + 0.05, y0, r, 0.07, 0.15); G.box(q - 0.05, q, y0, r, 0.07, 0.15); G.box(p, q, y0, y0 + 0.06, 0.07, 0.15) } if (door) { G.box(m, x1, 2.4, 2.46, 0.07, 0.15); G.box(m + 0.12, m + 0.15, 0.85, 1.5, 0.15, 0.19) }
			G.as(PAINTED, 0x141416); G.box(x0, x1, 2.88, 3.4, 0.05, 0.13); if (b.name) sign(h.side, x0 + 0.08 - o, x1 - 0.08 - o, 2.92, 3.36, 0.14, b)
			G.as(METAL, 0xb8b6ae); G.box(x - 0.17, x + 0.17, h.y1 + 0.32, h.y1 + 0.38, S, S + 0.32) // the lamp over it
		} else if (h.kind === 'blank') {
			G.as(CARVED, TRIMS); G.frame(x0, x1, h.y0, h.y1, [[0.14, 0], [0.13, 0.06], [0.03, 0.06], [0, 0]]); sill(G, x, h.y0, x1 - x0); panes.push([x0, x1, h.y0, h.y1, 0.06, i, x0, x1, h.y0, h.y1]); G.as(METAL, IRON); for (let k = 1; k < 8; k++) { const c = x0 + (x1 - x0) * k / 8; G.box(c - 0.008, c + 0.008, h.y0, h.y1, 0.2, 0.216) } for (const y of [1.9, 2.45, 3]) G.box(x0, x1, y - 0.01, y + 0.01, 0.195, 0.22)
		} else { // panelled leaves under a fanlight
			const f = 2.55, w = (x1 - x0) / 2
			G.as(CARVED, TRIMS); bands(G, h, 0, [[0.17, 0.24, 0.1]]); G.as(PAINTED, DOOR); G.box(x0, x1, 0, f, 0.02, 0.07); G.box(x0, x1, f - 0.02, f + 0.1, 0.02, 0.14); G.box(x - 0.025, x + 0.025, 0, f, 0.07, 0.11)
			for (const s of [-1, 1]) for (const [y0, y1] of [[0.18, 0.75], [0.9, 1.7], [1.85, f - 0.15]]) { const c = x + s * w / 2, e = w / 2 - 0.09; G.as(PAINTED, 0x4c2c1b); G.frame(c - e, c + e, y0, y1, [[0.04, 0], [0.03, 0.025], [0, 0.025], [-0.03, 0]], false, 0.07) }
			panes.push([x0, x1, f + 0.08, h.y1, 0.06, i + 0.4, x0, x1, f, h.y1]); G.as(PAINTED, DOOR); for (const t of [-0.5, 0, 0.5]) G.box(x + t * w - 0.018, x + t * w + 0.018, f + 0.08, h.y1, 0.07, 0.11); G.as(METAL, 0x9a7a3a); G.box(x + 0.06, x + 0.085, 1.05, 1.35, 0.1, 0.15)
			if (h.kind === 'portal') scroll(G, x, h.y1 + 0.42, 0.28, 0.6, 0.24); G.as(CARVED, BASE); G.box(x0 - 0.15, x1 + 0.15, -0.6, 0, 0, S + 0.3)
		}
	})
	{ // the corner's step and its two handrails
		const a = K.on(1, 0.45), b = K.on(1, K.LEN[1] - 0.45); G.as(CARVED, BASE); G.box(a, b, -0.6, -0.02, S, S + 0.8)
		G.as(METAL, 0xa9a9a6); for (const x of [a + 0.22, b - 0.22]) G.geo(tube([[x, 0.95, S + 0.02], [x, 0.95, S + 0.2], [x, 0.72, S + 0.85], [x, 0, S + 0.87]], 0.02, G.fine ? 20 : 8, G.fine ? 7 : 4))
	}

	// ---- the bands between the storeys ----
	G.as(CARVED, TRIMS); G.mould(0, E, 4.45, [[0, 0], [0.05, 0.02], [0.05, 0.1], [0.1, 0.13], [0.16, 0.2], [0.16, 0.27], [0, 0.32]], false)
	G.mould(0, E, 7.96, [[0, 0], [0.04, 0.01], [0.04, 0.15], [0.08, 0.17], ...curve(0.09, 0.19, 0.24, 0.32, -1, 4), [0.3, 0.34], [0.3, 0.42], [0, 0.5]], false); G.mould(0, E, 9.8, [[0, 0], [0.05, 0.03], [0.05, 0.08], [0, 0.11]], false)

	// ---- the windows ----
	up.forEach((o, i) => {
		const h = { ...o, kind: rnd(i, 7) < (o.side === 1 || o.d < 3 || (o.porch && o.f === 1) ? 0.9 : 0.35) ? 'wood' : 'pvc' }, { x, w, f } = o; joinery(G, panes, h, i + 90)
		G.as(CARVED, TRIMS); if (o.porch || o.side === 1) G.frame(o.x0, o.x1, o.y0, o.y1, [[0.13, 0], [0.13, 0.04], [0.04, 0.05], [0, 0.03], [0, 0]]); else G.frame(o.x0, o.x1, o.y0, o.y1, [[0.2, 0], [0.2, 0.05], [0.16, 0.07], [0.07, 0.07], [0.06, 0.04], [0, 0.04], [0, 0]])
		if (!o.door) sill(G, x, o.y0, w); if (!o.porch && o.side !== 1 && f === 1) G.mould(x - w / 2 - 0.24, x + w / 2 + 0.24, o.y1 + 0.2, [[0, 0], [0.05, 0.02], [0.08, 0.07], [0.17, 0.1], [0.17, 0.16], [0, 0.2]])
		if (o.door || o.porch || o.d < 3) return
		if (rnd(i, 3) < 0.4 && f === 1) cooler(G, x + 0.93, o.y0 + 0.2, i)
	})
	for (const side of [0, 2]) cooler(G, K.off(side, 3.2), 6.75, side)

	// ---- the porches: pilasters, an entablature with dentils, a pediment ----
	for (const [c, half, wide] of [[K.off(0, K.PORCH), 0.98, 2.55], [K.off(2, K.PORCH), 0.98, 2.55], [K.on(1, K.LEN[1] / 2), 0.88, 0]]) {
		for (const s of [-1, 1]) { pilaster(G, c + s * half, Y.f1 + 0.1, 7.95, 0.34); if (wide) { G.as(CARVED, TRIMS); G.box(c + s * wide - 0.12, c + s * wide + 0.12, Y.f1 + 0.1, 7.75, S - 0.02, S + 0.09); G.mould(c + s * wide - 0.12, c + s * wide + 0.12, 7.74, [[0.09, 0], [0.14, 0.04], [0.18, 0.12], [0.18, 0.2], [0, 0.22]]) } }
		const h = half + 0.3; G.as(CARVED, TRIMS); G.box(c - h, c + h, 7.93, 8.2, S - 0.02, S + 0.24); for (let x = c - h + 0.04; x < c + h - 0.06; x += G.fine ? 0.17 : 0.34) G.box(x, x + 0.095, 8.2, 8.31, S, S + 0.36)
		pediment(G, c, 8.3, 2 * h - 0.3, 0.34, 0.36)
		for (const s of [-1, 1]) { G.as(CARVED, TRIMS); const q = c + s * half; G.box(q - 0.17, q + 0.17, Y.f2 + 0.05, Y.cornice, S - 0.02, S + 0.09); G.mould(q - 0.17, q + 0.17, 12.42, [[0.09, 0], [0.13, 0.03], [0.17, 0.1], [0.17, 0.18], [0, 0.2]]) }
	}
	// ---- cornice and parapet, a step where the plainer part begins ----
	G.as(CARVED, TRIMS); G.mould(0, E, Y.cornice, [[0, 0], [0.05, 0.01], [0.05, 0.13], [0.09, 0.15], ...curve(0.1, 0.18, 0.24, 0.32, -1, 4), [0.42, 0.34], [0.42, 0.45], [0.46, 0.5], [0.46, 0.54], [0, 0.62]], false)
	G.as(WALL, STONE); G.box(0, E, Y.cornice + 0.2, Y.top - 0.45, -0.3, S - 0.03); const u0 = K.off(0, 9.2), u1 = K.off(2, 9.2); G.box(u0, u1, Y.top - 0.46, Y.top - 0.1, -0.3, S - 0.03)
	G.as(CARVED, TRIMS); const cap = [[0, 0], [0.06, 0.03], [0.09, 0.08], [0.09, 0.13], [-0.32, 0.17]]; G.mould(0, u0, Y.top - 0.47, cap, false, S - 0.03); G.mould(u1, E, Y.top - 0.47, cap, false, S - 0.03); G.mould(u0, u1, Y.top - 0.12, cap, true, S - 0.03)

	// ---- what hangs on it ----
	K.balconies.forEach((b, i) => balcony(G, b, i))
	for (const x of [K.off(0, 9.2), K.off(2, 9.2), 0.35, E - 0.35, K.off(0, 0.55)]) { // pipes, kinked over the bands
		const z = S + 0.13; G.as(PAINTED, 0xbdb6a6); G.geo(tube([[x, 12.7, z], [x, 9.95, z], [x, 9.65, z + 0.04], [x, 8.6, z + 0.24], [x, 8.1, z + 0.24], [x, 7.7, z], [x, 5.1, z], [x, 4.85, z + 0.14], [x, 4.5, z + 0.14], [x, 4.2, z + 0.03], [x, 0.45, z + 0.06], [x, 0.18, z + 0.2]], 0.055, G.fine ? 60 : 22, G.fine ? 9 : 5)); G.geo(new THREE.CylinderGeometry(0.15, 0.06, 0.28, 10).translate(x, 12.6, z))
	}
	if (!G.fine) return
	G.as(METAL, 0x2a2927); for (const [a, b, y] of [[K.off(0, 23), K.off(0, 9.6), 7.88], [K.off(2, 9.6), K.off(2, 28), 7.88], [K.off(0, 22), K.off(0, 4), 4.38]]) { const n = 14, L = []; for (let i = 0; i <= n; i++) L.push([a + (b - a) * i / n, y - 0.1 * Math.abs(Math.sin(i / n * Math.PI * 4)), S + 0.075]); G.geo(tube(L, 0.009, 70, 4)) }
}

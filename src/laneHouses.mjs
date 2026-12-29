// Draws the two houses down the lane to Fountains Square (layout and sources: laneHousesCore.mjs) in the grooved stone of
// their neighbour (grooved.mjs), with what is their own: a glazed bay under a scaled dome, stepped gables, stairs down to a shop below.
import * as THREE from 'three'
import * as K from './laneHousesCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { groundFloor, storeys, terrace, slab, lattice, downpipe, spots, potted, rnd, Y, TINT, DARK } from './grooved.mjs?v=1'
import { builder, finish, curve, tube, scroll, pierce, cooler, STONE, TRIMS, BASE, IRON, WALL, CARVED, PAINTED, METAL } from './reliefKit.mjs?v=2'
import { sheet, lathe } from './xaqani.mjs?v=1'

const S = SKIN, PVC = 0xe9e8e3, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)

// shop(wall, x0, x1, y0, y1, z, kind): glass with a room behind, x along that wall (nizami.mjs) -> reliefKit.mjs' finish()
export function buildLaneHouses({ at, y, shop }) {
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes, shop); draw(far, [], () => {})
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.3, Y.f2, 9], deep: 4.7 }); house.group.name = 'lane-houses'; return house
}
// three sides of glass standing out over the lane, a low dome of scales on top
function glazedBay(G, panes, shelf) {
	const { x, w, front: f, out: o } = K.BAY, y0 = shelf, y1 = 13.0, P = [[x - w / 2, S], [x - f / 2, S + o], [x + f / 2, S + o], [x + w / 2, S]], near = G.fine
	const wall = (a, b, from, to, d = 0.06, hex = TRIMS, kind = CARVED) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]]; G.at(T(a[0], 0, a[1]).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(-t[1], t[0]))), () => { G.as(kind, hex); from(L, n, to, d) }) }
	for (let i = 1; i < 4; i++) {
		const [a, b] = [P[i - 1], P[i]], u = (e, d) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - d]
		wall(a, b, L => {
			G.box(0, L, y0, y0 + 0.72, -0.12, 0.05); G.box(0, L, y0 + 0.72, y0 + 0.8, -0.12, 0.1); if (near) G.frame(0.16, L - 0.16, y0 + 0.16, y0 + 0.58, [[0.05, 0], [0.04, 0.035], [0, 0.035], [-0.02, 0]], false, 0.05)
			for (const e of [0, L - 0.13]) G.box(e, e + 0.13, y0 + 0.8, y1 - 0.42, -0.1, 0.05); G.box(0, L, y1 - 0.42, y1 - 0.02, -0.12, 0.05); G.box(-0.04, L + 0.04, y1 - 0.08, y1 + 0.06, -0.12, 0.16); G.box(-0.02, L + 0.02, y1 - 0.42, y1 - 0.36, -0.12, 0.09)
			G.as(PAINTED, PVC); const lo = y0 + 0.8, hi = y1 - 0.42, mid = L > 1.4 ? [L / 2 - 0.04] : []; for (const e of [0.13, ...mid, L - 0.2]) G.box(e, e + 0.07, lo, hi, -0.06, 0.02); for (const h of [lo, hi - 0.62, hi - 0.07]) G.box(0.13, L - 0.13, h, h + 0.07, -0.06, 0.02)
		})
		const p = u(0.08, 0.03), q = u(0.92, 0.03); panes.push([p[0], q[0], y0 + 0.85, y1 - 0.45, p[1], 7 + i, P[0][0], P[3][0], y0 + 0.8, y1 - 0.42, q[1]])
	}
	// the dome: rows of zinc scales drawing in to a knob against the wall
	const ring = (t, j) => { const s = Math.cos(t), m = near ? 24 : 6; return Array.from({ length: m + 1 }, (_, i) => { const e = i / m * 3, k = Math.min(2, Math.floor(e)), v = e - k, a = P[k], b = P[k + 1], px = a[0] + (b[0] - a[0]) * v, pz = a[1] + (b[1] - a[1]) * v; return [x + (px - x) * (0.06 + 1.0 * s), y1 + 0.06 + 1.25 * Math.sin(t) , S - 0.1 + (pz - S + 0.16) * s] }) }, rows = near ? 9 : 4
	for (let j = 0; j < rows; j++) { const a = ring(j / rows * 1.5), b = ring((j + 1) / rows * 1.5); for (let i = 1; i < a.length; i++) { G.as(PAINTED, 0x9d9a8e, 0.82 + 0.3 * rnd(i + (j % 2) * 0.5, j)); const lift = near ? 0.018 : 0; sheet(G, [a[i - 1], a[i]].map(p => [p[0], p[1], p[2] + lift]), [b[i - 1], b[i]], [0, 0.6, 1]) } }
	G.as(PAINTED, 0x86837a); G.geo(lathe([[0.02, 0], [0.12, 0], [0.13, 0.06], [0.05, 0.12], [0.08, 0.2], [0.07, 0.28], [0.01, 0.5]], near ? 14 : 6).translate(x, y1 + 1.28, S - 0.02))
}
function gable(G, x) { // steps with scrolls leaning on them, a shell in the middle, a figure of leaves at the top
	const y = Y.top, near = G.fine; G.as(CARVED, TRIMS); G.box(x - 1.75, x + 1.75, y - 0.6, y + 0.32, -0.35, S + 0.14); G.mould(x - 1.78, x + 1.78, y + 0.3, [[0.14, 0], [0.22, 0.05], [0.24, 0.13], [-0.3, 0.16]]); G.box(x - 1.05, x + 1.05, y + 0.44, y + 1.02, -0.3, S + 0.12); G.mould(x - 1.08, x + 1.08, y + 1.0, [[0.12, 0], [0.2, 0.05], [0.22, 0.12], [-0.3, 0.15]]); G.box(x - 0.45, x + 0.45, y + 1.13, y + 1.45, -0.2, S + 0.1)
	for (const s of [-1, 1]) { const V = (cx, cy, r) => { for (let i = 0; i < (near ? 3 : 1); i++) G.geo(new THREE.TorusGeometry(r * (1 - i * 0.34), r * 0.17, near ? 6 : 4, near ? 20 : 8).translate(cx, cy, S + 0.02 + i * 0.03)); G.geo(new THREE.CylinderGeometry(r, r, 0.24, near ? 18 : 8).rotateX(Math.PI / 2).translate(cx, cy, S - 0.12)) }; V(x + s * 1.38, y + 0.7, 0.27); V(x + s * 0.7, y + 1.32, 0.2); G.geo(lathe([[0.02, 0], [0.13, 0], [0.13, 0.05], [0.06, 0.1], [0.15, 0.26], [0.14, 0.36], [0.05, 0.46], [0.01, 0.62]], near ? 12 : 6).translate(x + s * 1.66, y + 0.46, 0.05)) }
	for (let i = -3; i < 4; i++) { const a = i * 0.36; G.geo(new THREE.SphereGeometry(1, near ? 8 : 5, near ? 6 : 4).scale(0.075, 0.23, 0.07).translate(0, 0.24, 0).rotateZ(-a).translate(x, y + 0.52, S + 0.13)); G.geo(new THREE.SphereGeometry(1, near ? 8 : 5, near ? 6 : 4).scale(0.065, 0.28 - Math.abs(i) * 0.02, 0.07).translate(0, 0.26, 0).rotateZ(-a * 0.9).translate(x, y + 1.42, 0.12)) }
	G.geo(new THREE.SphereGeometry(0.1, 10, 7).translate(x, y + 0.53, S + 0.17)); G.geo(new THREE.SphereGeometry(0.1, 10, 7).translate(x, y + 1.46, 0.2))
}
// the stairs down to the shop below: in from the street under an iron arch, a low kerb and black panels of rings and rays on both
// sides, green matting before the first step
function stairs(G) {
	const Q = K.STAIRS, near = G.fine, a = K.on(0, Q.d - Q.w / 2), b = K.on(0, Q.d + Q.w / 2), z = Q.z1, top = Q.top, bar = (P, r = 0.022, n = 1) => G.geo(tube(P, r, n, near ? 6 : 3))
	G.as(CARVED, BASE); for (const [x0, x1] of [[a - 0.18, a], [b, b + 0.18]]) G.box(x0, x1, -1.2, top + 0.02, Q.z0 - 0.14, z + 0.05); G.box(a, b, -1.2, top + 0.02, Q.z0 - 0.14, Q.z0); G.box(a, b, -1.2, top, z - 0.02, z + 0.05); G.as(PAINTED, 0x2f5a34); G.box(a - 0.1, b + 0.1, -1.2, 0.07, z + 0.05, z + 0.65)
	const panels = (p, q, n) => { for (let i = 0; i < n; i++) { const at = (t, y) => [p[0] + (q[0] - p[0]) * (i + t) / n, top + y, p[1] + (q[1] - p[1]) * (i + t) / n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) / n, turn = Math.atan2(p[1] - q[1], q[0] - p[0]), c = at(0.5, 0.44)
		G.as(METAL, 0x1d1815); for (const t of [0.02, 0.98]) bar([at(t, 0), at(t, 0.88)], 0.03); for (const y of [0.1, 0.78, 0.85]) bar([at(0, y), at(1, y)], 0.02)
		G.at(T(...c).multiply(new THREE.Matrix4().makeRotationY(turn)), () => { for (const r of [0.17, 0.09]) G.geo(new THREE.TorusGeometry(r, 0.014, 5, near ? 24 : 8)); for (let k = 0; k < 8; k++) { const f = k * Math.PI / 4, m = Math.min((L / 2 - 0.03) / Math.max(1e-6, Math.abs(Math.cos(f))), 0.34 / Math.max(1e-6, Math.abs(Math.sin(f)))); bar([[Math.cos(f) * 0.17, Math.sin(f) * 0.17, 0], [Math.cos(f) * m, Math.sin(f) * m, 0]], 0.012) } }) } }
	for (const x of [a - 0.09, b + 0.09]) panels([x, Q.z0 - 0.08], [x, z], 3); panels([a - 0.09, Q.z0 - 0.08], [b + 0.09, Q.z0 - 0.08], 2); panels([b + 0.09, z + 0.06], [b + 0.85, z + 0.3], 1) // the last one is the gate, standing open
	const c = (a + b) / 2, w = Q.w / 2 + 0.09; G.as(METAL, 0x3a2a20); for (const e of [z, z - 0.2]) { for (const s of [-1, 1]) bar([[c + s * w, 0, e], [c + s * w, 2.2, e]], 0.028); bar(Array.from({ length: 11 }, (_, i) => { const f = Math.PI * i / 10; return [c - Math.cos(f) * w, 2.2 + Math.sin(f) * 0.6, e] }), 0.022, near ? 24 : 8); bar([[c - w, 2.2, e], [c + w, 2.2, e]], 0.012) }
	for (let i = 0; i < 5; i++) { const f = Math.PI * i / 4, q = [c - Math.cos(f) * w, 2.2 + Math.sin(f) * 0.6]; bar([[...q, z], [...q, z - 0.2]], 0.012) }
}
function draw(G, panes, shop) {
	const low = K.ground, up = K.windows, E = K.END, inside = h => ['open', 'way', 'rail', 'grille'].includes(h.kind), near = G.fine
	pierce(G, K.STRIP, [...low.map(h => ({ ...h, back: inside(h) ? -0.45 : 0 })), ...up], Y.top - 0.1)
	G.as(WALL, STONE); for (const [x, s] of [[0, -1], [E, 1]]) G.quad([x, -1, -0.1], [x, -1, S], [x, Y.top - 0.1, S], [x, Y.top - 0.1, -0.1], [s, 0, 0])
	groundFloor(G, K, low)
	for (const h of low) {
		if (h.kind === 'door') { const o = K.on(h.side, 0); G.as(CARVED, BASE); G.box(h.x0, h.x1, -1, 0.08, 0, S + 0.25); for (let i = 1; i < 7; i++) G.box(h.x0 - 0.25, h.x1 + 0.25, -1.3, 0.08 - i * 0.16, S - 0.05, S + 0.25 + i * 0.3); shop(h.side, h.x0 - o, h.x1 - o, 0.1, 2.5, 0.06, 'food'); panes.push([h.x0, h.x1, 2.5, h.y1, 0.06, 3.3, h.x0, h.x1, 2.5, h.y1]); G.as(METAL, DARK); for (const x of [h.x0, h.x - 0.03, h.x1 - 0.06]) G.box(x, x + 0.06, 0.08, x === h.x - 0.03 ? h.y1 : h.y1 - h.rise, 0.07, 0.15); for (const y of [0.08, 2.48]) G.box(h.x0, h.x1, y, y + 0.07, 0.07, 0.15) }
		if (h.kind === 'open' || h.kind === 'way') { G.as(CARVED, BASE); G.box(h.x0 - 0.15, h.x1 + 0.15, -1.2, 0.03, S - 0.05, S + 0.42) }
	}
	K.LOGGIAS.forEach((L, k) => terrace(G, K, shop, k, L, K.ground.filter(h => h.side === k && inside(h)).map(h => [h.d, 1.9]), [])) // the passage, glazed arches along its back
	storeys(G, K, up, panes)
	for (const b of K.balconies) {
		const y = b.f === 2 ? Y.f2 : Y.f3, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, long = b.w > 6; slab(G, x0, x1, y, b.out, !long)
		if (long) { const q = K.BAY; lattice(G, x0 + 0.03, q.x - q.w / 2 + 0.1, y, S + b.out - 0.1); lattice(G, q.x + q.w / 2 - 0.1, x1 - 0.03, y, S + b.out - 0.1) }
		for (const x of long ? [x0 + 0.4, b.x - 1.5, b.x + 1.5, x1 - 0.4] : [x0 + 0.38, x1 - 0.38]) scroll(G, x, y - 0.34, 0.27, 0.85, b.out - 0.32)
	}
	for (const [i, w] of up.entries()) { const n = up.slice(i + 1).find(q => q.f === w.f); if (!w.arch || !n?.arch || n.x - w.x > 1.3) continue; const x = (w.x + n.x) / 2, y = w.y1 - w.rise; G.as(CARVED, TRIMS); G.geo(new THREE.CylinderGeometry(0.062, 0.072, y - w.y0 - 0.2, near ? 12 : 5).translate(x, (y + w.y0) / 2, S + 0.09)); G.box(x - 0.11, x + 0.11, y - 0.12, y + 0.02, S - 0.02, S + 0.2); G.box(x - 0.11, x + 0.11, w.y0 - 0.02, w.y0 + 0.12, S - 0.02, S + 0.2) } // a little column between a pair
	glazedBay(G, panes, Y.f3); for (const x of K.GABLES) gable(G, x)
	// pilasters of stone blocks where one house ends and by the first axis
	for (const x of [K.on(0, 0.55), K.on(0, 3.35), K.on(0, K.LEN[0] - 0.4), K.on(1, 0.42), K.on(1, 3.95), K.on(1, K.LEN[1] - 0.5)]) for (const [y0, y1, n] of [[Y.f2 + 0.05, 9.15, 8], [Y.f3 + 0.1, 12.6, 6]]) { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { G.as(CARVED, TRIMS, 0.96 + 0.08 * rnd(i, x)); G.mould(x - 0.24, x + 0.24, y0 + i * h, [[0.05, 0.01], [0.1, 0.03], [0.1, h - 0.03], [0.05, h - 0.01]]) } }
	stairs(G)
	for (const x of [K.on(0, 3.7), K.on(0, K.LEN[0]) + 0.02, K.on(1, K.LEN[1] - 0.15)]) downpipe(G, x)
	spots(G, K, low.filter(h => h.kind !== 'door'))
	;[[0, 3.35, 7.7], [0, 7.1, 7.0], [0, 17.2, 7.1], [0, 13.9, 6.9], [1, 7.85, 7.2], [1, 11.65, 11.2], [1, 15.45, 7.0], [1, 15.45, 7.72], [1, 19.3, 11.1]].forEach(([k, d, y], i) => { if (d !== 3.35) cooler(G, K.on(k, d), y, i) })
	;[[0, 3.6, 0x24262a], [0, 10.45, 0xe6e3da], [0, 13.85, 0x24262a], [0, 17.2, 0x24262a], [1, 4.05, 0xe6e3da], [1, 7.85, 0xe6e3da], [1, 19.3, 0x24262a], [1, 23, 0x24262a]].forEach(([k, d, hex], i) => potted(G, K.on(k, d), 0.8, i + 5, hex))
	for (const [k, d] of [[0, 14.15], [1, 14.95]]) { G.as(PAINTED, 0x26282a); const x = K.on(k, d) + 0.55; G.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.85, near ? 16 : 7).translate(x, 0.42, 0.95)); if (near) for (let i = 0; i < 4; i++) G.geo(new THREE.TorusGeometry(0.245, 0.012, 4, 16).rotateX(Math.PI / 2).translate(x, 0.14 + i * 0.2, 0.95)) } // slatted bins
}

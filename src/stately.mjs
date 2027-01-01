// Landmarks modelled by hand from photos (Wikimedia Commons), on their OSM outlines: the Nizami Museum of Literature,
// the Opera and Ballet Theatre, the House of Government, the State Philharmonic, the Palace of Happiness. Heights are read off the photos against people and cars in
// them, to a metre or two; the backs, which few photos show, are kept simple.
import { statelyKit, facing, bays, COURSED, PLAIN, BRICK, TILE, LOZENGE, SCALE } from './statelyKit.mjs?v=2'
import { olympicStadium, historyMuseum } from './statelyMore.mjs?v=1'
import { tazaPir, ismailiyya, academy, nationalLibrary, dramaTheatre } from './statelyHalls.mjs?v=2'

// ---------- the Nizami Museum of Literature ----------
// cream walls behind white pilasters, blue tiles, and in the front to the poet's garden six tall ogee arches with six
// writers standing in them, a gallery of small arches over them
function writer(K, x, y, z, turn, hat) {
	const C = 0xf4f1e8, at = (r, h) => [r, y + h]
	K.lathe(x, z, [at(0.52, 0), at(0.5, 0.2), at(0.42, 1), at(0.4, 1.45), at(0.46, 1.95), at(0.4, 2.25), at(0.14, 2.42), at(0.13, 2.55)], C, { seg: 10 })
	K.lathe(x, z, [at(0, 2.5), at(0.19, 2.6), at(0.21, 2.78), at(0.12, 3), at(0, 3.02)], C, { seg: 8 })
	if (hat) K.lathe(x, z, [at(0.2, 2.84), at(0.31, 2.92), at(0.27, 3.08), at(0.05, 3.2), at(0, 3.2)], C, { seg: 8 })
	const w = K.plane([x, z], [x + Math.cos(turn), z + Math.sin(turn)])
	w.box(-0.52, -0.3, 1.15, 2.15, -0.05, 0.3, C); w.box(0.3, 0.5, 1.3, 2.15, -0.05, 0.36, C); w.box(0.05, 0.42, 1.25, 1.5, 0.3, 0.5, C)
}
export function nizamiMuseum(P) {
	const K = statelyKit(11), WALL = 0xd0c29b, WHITE = 0xf3efe4, TOP = 14.4
	const ws = K.walls(P), main = facing(ws, 250)
	const pinnacle = (w, x, y, z) => { w.box(x - 0.24, x + 0.24, y, y + 0.7, z - 0.24, z + 0.24, WHITE); const [X, Z] = w.at(x, z); K.lathe(X, Z, [[0.14, y + 0.7], [0.27, y + 1], [0.2, y + 1.3], [0.07, y + 1.5], [0.13, y + 1.65], [0, y + 2.2]], WHITE, { seg: 8 }) }
	const shopWindow = (o, W) => ({ x: o.x, y: 1.2, w: W, h: 2.7, glass: 0x4a6660, frame: 0.16, trim: WHITE, bars: [1, 1] })
	function plain(w, x0, x1) {
		const B = bays(x0, x1, 4.7), open = []
		for (const o of B) open.push(shopWindow(o, 2.1), { x: o.x, y: 7.5, w: 1.25, h: 2.7, k: 'point', trim: 0xffffff, fst: TILE, frame: 0.34, bars: [2, 3] }, { x: o.x, y: 11.5, w: 1.6, h: 1.95, trim: WHITE, frame: 0.18, sill: true })
		w.skin(x0, x1, 0, TOP, open, WALL, { trim: WHITE })
		for (const o of B) {
			w.ring({ x: o.x, y: 0.9, w: 2.7, h: 4.6, k: 'point' }, 0.26, 0, 0.16, WHITE)
			w.panel(o.x - 1.05, o.x + 1.05, 4.15, 4.6, 0.05, 0xffffff, TILE)
			w.panel(o.a + 0.45, o.b - 0.45, 10.55, 11.05, 0.05, 0xffffff, TILE)
			w.pilaster(o.a, 0.85, 0.8, TOP, 0.28, WHITE)
		}
		w.pilaster(x1, 0.85, 0.8, TOP, 0.28, WHITE)
	}
	const belts = (w, a, b) => { w.box(a, b, 0, 0.8, 0, 0.34, 0xb9b1a0); w.box(a, b, 5.9, 6.5, 0, 0.36, WHITE); w.box(a - 0.1, b + 0.1, 6.3, 6.5, 0, 0.5, WHITE) }
	const crown = (w, a, b) => { w.cornice(a, b, TOP - 0.1, 1.1, 0.85, WHITE); w.balustrade(a, b, TOP + 1, WHITE, { h: 1.05, bay: 4.7 }) }
	for (const w of ws) if (w !== main) { plain(w, 0, w.L); belts(w, 0, w.L); crown(w, 0, w.L); for (const o of bays(0, w.L, 9.4)) pinnacle(w, Math.max(0.3, o.a), TOP + 2, -0.2) }
	// the front: two wings and the loggia between them
	const w = main, C = w.L / 2, H = 11.1, x0 = C - H, x1 = C + H, B = bays(x0, x1, 3.7), F = 7.1
	plain(w, 0, x0); plain(w, x1, w.L); belts(w, 0, w.L); crown(w, 0, x0 - 0.2); crown(w, x1 + 0.2, w.L); w.cornice(x0, x1, TOP - 0.1, 1.1, 0.95, WHITE)
	w.skin(x0, x1, 0, F, B.map(o => shopWindow(o, 2)), WALL, { trim: WHITE })
	w.skin(x0, x1, F, TOP, B.map(o => ({ x: o.x, y: F, w: 2.7, h: 6.2, k: 'ogee', glass: 0, frame: 0.2, d: 0.12, trim: WHITE })), 0xffffff, { st: TILE })
	w.box(x0, x1, F - 0.5, F, -3, 0.1, WHITE); w.box(x0, x1, TOP - 0.3, TOP, -3, 0, WHITE); w.panel(x0, x1, F, TOP - 0.3, -2.9, 0x8fa09c, TILE)
	for (const x of [x0, x1]) w.box(x - 0.2, x + 0.2, F, TOP, -3, -0.4, WALL)
	B.forEach((o, i) => {
		w.panel(o.x - 1, o.x + 1, 4.2, 4.85, 0.05, 0xffffff, TILE); w.ring({ x: o.x, y: 4.15, w: 2.1, h: 0.75 }, 0.14, 0, 0.12, WHITE)
		w.pilaster(o.a, 0.8, 0.8, 6, 0.32, WHITE); w.pilaster(o.a, 0.62, F, TOP, 0.42, WHITE)
		for (const s of [-1, 1]) w.column(o.a + s * 0.42, F, 11.2, 0.17, -0.1, WHITE, 8)
		w.box(o.x - 0.62, o.x + 0.62, F, F + 0.85, -1.35, -0.1, WHITE)
		const [X, Z] = w.at(o.x, -0.72); writer(K, X, F + 0.85, Z, Math.atan2(w.at(1)[1] - w.at(0)[1], w.at(1)[0] - w.at(0)[0]), i % 2 === 0)
	})
	w.pilaster(x1, 0.8, 0.8, 6, 0.32, WHITE); w.pilaster(x1, 0.62, F, TOP, 0.42, WHITE)
	// the gallery on top: a room of its own, three small arches to a bay
	const G = TOP + 1, T = 19.3, box = [w.at(x0), w.at(x1), w.at(x1, -7.5), w.at(x0, -7.5)]
	w.skin(x0, x1, G, T, B.flatMap(o => [-1, 0, 1].map(k => ({ x: o.x + k * 1.02, y: G + 0.7, w: 0.78, h: 2.35, k: 'point', glass: 0, frame: 0.1, trim: WHITE }))), 0xffffff, { st: TILE, t: 0.35 })
	w.box(x0, x1, G, G + 0.7, -0.4, 0.06, WHITE)
	w.panel(x0, x1, G, T, -1.7, WALL)
	for (const o of B) { w.pilaster(o.a, 0.5, G, T, 0.22, WHITE); for (const k of [-0.51, 0.51]) w.cyl(o.x + k, G + 0.7, G + 2.4, 0.09, 0.08, 0.02, WHITE, 6) }
	w.pilaster(x1, 0.5, G, T, 0.22, WHITE)
	for (const q of K.walls(box)) if (q !== facing(K.walls(box), 250) && facing([q, w], 250) !== q) q.skin(0, q.L, G, T, [], WALL)
	K.slab(box, T - 0.3, T, 0xb7b0a0); w.cornice(x0, x1, T - 0.1, 0.7, 0.6, WHITE, { gap: 0.5 }); w.balustrade(x0, x1, T + 0.6, WHITE, { h: 1, bay: 3.7 })
	for (const o of B) pinnacle(w, Math.max(x0 + 0.25, o.a), T + 1.6, -0.15); pinnacle(w, x1 - 0.25, T + 1.6, -0.15)
	return K
}

// ---------- the Opera and Ballet Theatre ----------
// pale brick with dark carved stone: a porch under a great flat-arched window, between two towers with spikes on
export function operaTheatre(P) {
	const K = statelyKit(23), BRICKS = 0xd0ae7e, STONE = 0x857c6c, DARK = 0x6a6256, WOOD = 0x4d3424, ROOF = 0x7f9184, TOP = 15.2
	const ws = K.walls(P), main = facing(ws, 155), M = main.L / 2, w = main
	const rail = (q, x, y, z, h) => { const [X, Z] = q.at(x, z); K.lathe(X, Z, [[0.22, y], [0.3, y + 0.25], [0.12, y + 0.5], [0.07, y + h * 0.6], [0.2, y + h * 0.66], [0.05, y + h * 0.74], [0, y + h]], DARK, { seg: 7 }) }
	const carving = (q, x, W, y0, y1, z, hex = STONE) => { // a cartouche: raised panel, scrolls, a mask
		q.box(x - W / 2, x + W / 2, y0, y1, z, z + 0.22, hex); q.box(x - W * 0.3, x + W * 0.3, y0 + (y1 - y0) * 0.12, y1 - 0.15, z + 0.2, z + 0.4, DARK)
		for (const s of [-1, 1]) for (const k of [0.25, 0.55, 0.85]) q.fine(x + s * W * 0.36 - W * 0.1, x + s * W * 0.36 + W * 0.1, y0 + (y1 - y0) * k - 0.16, y0 + (y1 - y0) * k + 0.16, z + 0.2, z + 0.42, hex)
	}
	const frieze = (q, x0, x1, y0, y1, z) => { q.box(x0, x1, y0, y1, z, z + 0.16, STONE); for (const o of bays(x0, x1, 0.62)) q.put(ringlet(o.x, (y0 + y1) / 2, (y1 - y0) * 0.36, z + 0.16), DARK, PLAIN, 0, 0, K.small) }
	const ringlet = (x, y, r, z) => { const c = K.disc(r); return c.translate(x, y, z) }
	const upright = m => [m, 2 * M - m] // a thing on the left and its like on the right
	const open = [{ x: M, y: 8, w: 9.6, h: 6.4, k: 'seg', bars: [9, 4], frame: 0.4, d: 0.3, trim: STONE }]
	for (const d of [-3, 0, 3]) open.push({ x: M + d, y: 0.8, w: 2, h: 3.9, door: true, glass: WOOD, frame: 0.25, trim: STONE })
	for (const x of upright(3.65)) open.push({ x, y: 3.2, w: 3.1, h: 9.2, k: 'round', bars: [4, 6], frame: 0.42, d: 0.26, trim: STONE })
	for (const x of upright(8.1)) for (const [y, h] of [[2.6, 2.5], [6.2, 2.7], [10.5, 2.4]]) open.push({ x, y, w: 1.75, h, bars: [3, 3], frame: 0.24, trim: STONE })
	w.skin(0, w.L, 0, TOP, open, BRICKS, { st: BRICK, bar: WOOD })
	w.box(0, w.L, 0, 1.9, 0, 0.3, DARK)
	for (const x of upright(3.65)) { w.box(x - 1.55, x + 1.55, 8.6, 9.3, -0.4, 0.12, STONE); for (const s of [-0.75, 0.75]) w.column(x + s, 3.2, 8.6, 0.24, -0.1, DARK, 8) }
	for (const x of upright(8.1)) for (const y of [5.3, 9.35]) frieze(w, x - 1.05, x + 1.05, y, y + 0.75, 0.02)
	for (const m of [1, 6.3]) for (const x of upright(m)) { w.box(x - 0.72, x + 0.72, 1.9, 11, 0, 0.5, BRICKS, BRICK); carving(w, x, 1.5, 11, 15.4, 0.4); w.box(x - 0.6, x + 0.6, 15.4, 16.2, -0.4, 0.8, STONE); rail(w, x, 16.2, 0.2, 2.7) }
	// the great window: two carved piers in it, a band across, a carved arch over it, the parapet's teeth
	for (const s of [-1.85, 1.85]) { w.box(M + s - 0.32, M + s + 0.32, 8, 14, -0.45, 0.1, STONE); carving(w, M + s, 0.8, 11.6, 13.7, 0.05) }
	frieze(w, M - 4.7, M + 4.7, 10.1, 10.9, -0.35)
	w.ring({ x: M, y: 8, w: 10.4, h: 6.8, k: 'seg' }, 1.25, 0, 0.55, STONE); w.ring({ x: M, y: 8.2, w: 12.4, h: 7.8, k: 'seg' }, 0.4, 0, 0.95, DARK)
	for (const o of bays(M - 5, M + 5, 0.9)) { const r = 1 - ((o.x - M) / 6.2) ** 2; w.put(K.disc(0.36).translate(o.x, 14.25 + 1.15 * r, 0.56), DARK, PLAIN, 0, 0, K.small) }
	w.box(M - 5.6, M + 5.6, 14.6, 15.4, -0.5, 0.5, STONE); for (const d of [-2.4, 0, 2.4]) w.box(M + d - 0.75, M + d + 0.75, 16, 17, -0.4, 0.5, STONE)
	// the towers
	for (const x of upright(M - 6.4 < 0 ? 5 : M - 6.4)) {
		const W = 2.1, D = -3.4
		w.box(x - W, x + W, 0, 1.9, 0, 1.3, DARK); w.box(x - W, x + W, 1.9, 12.6, 0, 1, BRICKS, BRICK)
		w.dress({ x, y: 9.6, w: 0.9, h: 1.9, frame: 0.25, bars: [2, 3] }, 1.02, 0.1, STONE, WOOD)
		carving(w, x, 1.3, 6.3, 7.5, 1)
		w.box(x - W - 0.2, x + W + 0.2, 12.6, 15.2, D, 1.25, STONE); w.cornice(x - W - 0.2, x + W + 0.2, 14.4, 1.1, 0.6, DARK, { z: 1.25, gap: 0.6, brackets: true })
		for (const s of [-1, 1]) carving(w, x + s * 1.35, 1, 12.7, 14.3, 1.22)
		const T = [w.at(x - 1.85, 0.9), w.at(x + 1.85, 0.9), w.at(x + 1.85, -2.8), w.at(x - 1.85, -2.8)]
		K.hip(T, 15.5, 5, 0.09, BRICKS, BRICK)
		w.box(x - 1.95, x + 1.95, 15.5, 16, -2.9, 1, STONE); carving(w, x, 2.5, 16.2, 18.6, 0.62)
		const mid = w.at(x, -0.95), R = (r, y) => [r, y]
		w.box(x - 2.05, x + 2.05, 20.3, 20.75, -3, 1.1, STONE); K.lathe(...mid, [R(2.35, 20.75), R(2.75, 21.2), R(2.75, 21.7), R(2.2, 22.3), R(1.6, 22.5), R(1.6, 22.9), R(0.8, 23.2), R(0.35, 23.3), R(0.35, 23.6), R(0, 23.6)], STONE, { seg: 8 })
		rail(w, x, 23.5, -0.95, 3.2)
	}
	// the porch: steps, square piers, a balcony on them
	for (let k = 0; k < 5; k++) w.box(M - 6.6 + k * 0.3, M + 6.6 - k * 0.3, 0, 0.16 * (k + 1), 0, 7.4 - k * 0.45, 0x9b9486)
	for (const d of [-4.7, -1.6, 1.6, 4.7]) { w.box(M + d - 0.42, M + d + 0.42, 0.8, 5.2, 3.7, 4.55, DARK); w.box(M + d - 0.55, M + d + 0.55, 4.6, 5.2, 3.55, 4.7, STONE); w.box(M + d - 0.55, M + d + 0.55, 0.8, 1.4, 3.55, 4.7, STONE) }
	w.box(M - 5.5, M + 5.5, 5.2, 6.1, 0, 4.9, STONE); w.box(M - 5.75, M + 5.75, 6.1, 6.35, 0, 5.15, DARK)
	w.balustrade(M - 5.5, M + 5.5, 6.35, STONE, { z: 5, h: 1.1, bay: 3.6 })
	for (const s of [-1, 1]) { const a = w.at(M + s * 5.4, s < 0 ? 0.9 : 5), b = w.at(M + s * 5.4, s < 0 ? 5 : 0.9), q = K.plane(a, b); q.balustrade(0, q.L, 6.35, STONE, { h: 1.1, bay: 4 }) }
	w.box(6.9, 9.4, TOP - 0.7, TOP + 0.5, 0, 0.4, STONE); w.box(2 * M - 9.4, 2 * M - 6.9, TOP - 0.7, TOP + 0.5, 0, 0.4, STONE)
	// the other sides
	for (const q of ws) if (q !== main) {
		const B = bays(0, q.L, 4.7)
		q.skin(0, q.L, 0, TOP, B.flatMap(o => [{ x: o.x, y: 2.8, w: 1.7, h: 3.9, k: 'round', trim: STONE, bars: [2, 4] }, { x: o.x, y: 8.8, w: 1.7, h: 3.2, k: 'seg', trim: STONE, bars: [2, 3], sill: true }]), BRICKS, { st: BRICK })
		q.box(0, q.L, 0, 1.6, 0, 0.3, DARK); q.box(0, q.L, 7.6, 8, 0, 0.25, STONE); q.cornice(0, q.L, TOP - 0.7, 1.1, 0.6, STONE)
		for (const o of B) q.box(o.a - 0.4, o.a + 0.4, 1.6, TOP - 0.7, 0, 0.32, BRICKS, BRICK)
	}
	K.hip(P, TOP + 0.1, 3.4, 0.45, ROOF)
	const [cx, cz] = main.at(M, -30), t = main.at(M + 1, -30), u = [t[0] - cx, t[1] - cz], S = [[-12, -8], [12, -8], [12, 9], [-12, 9]].map(([a, b]) => [cx + u[0] * a - u[1] * b, cz + u[1] * a + u[0] * b]) // over the stage
	for (const q of K.walls(S)) { q.skin(0, q.L, 15, 21, [], BRICKS, { st: BRICK }); q.cornice(0, q.L, 20.4, 0.8, 0.4, STONE) }
	K.hip(S, 21, 1.8, 0.5, ROOF)
	return K
}

// ---------- the House of Government ----------
// a long block with a tower at each corner, open to the sea between two wings: a high plinth, a storey of arches on
// paired columns all round, five storeys of square windows, a row of stone teeth along the roof
export function houseOfGovernment(P) {
	const K = statelyKit(31), STONE = 0xc9ae7e, TRIM = 0xe2d0a6, SHADE = 0xad9468, GREEN = 0x3f7d6c, DEEP = 0x8a7450
	const [ux, uz, l] = (([a, b]) => { const x = b[0] - a[0], z = b[1] - a[1], q = Math.hypot(x, z); return [x / q, z / q, q] })([P[0], P[6]]) // along the north front
	const at = (u, d) => [P[0][0] + ux * u - uz * d, P[0][1] + uz * u + ux * d], U = l // d: towards the sea
	const rect = (u0, u1, d0, d1) => [at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)]
	const sides = (...a) => { const R = rect(...a), ws = K.walls(R), c = at((a[0] + a[1]) / 2, (a[2] + a[3]) / 2); const pick = (du, dd) => ws.reduce((m, w) => { const o = w.at(w.L / 2), q = (o[0] - c[0]) * (ux * du - uz * dd) + (o[1] - c[1]) * (uz * du + ux * dd); return !m || q > m[0] ? [q, w] : m }, null)[1]; return { n: pick(0, -1), s: pick(0, 1), w: pick(-1, 0), e: pick(1, 0), R } }
	const BASE = 7.6, A = 17.6, T = 35
	const teeth = (w, a, b, y) => { for (const o of bays(a, b, 1.5)) { w.box(o.x - 0.24, o.x + 0.24, y, y + 1.9, -0.5, 0, TRIM); w.box(o.x - 0.4, o.x + 0.4, y + 1.35, y + 1.6, -0.6, 0.1, TRIM) } w.box(a, b, y, y + 0.5, -0.55, 0.05, TRIM) }
	const plinth = (w, a, b) => { const B = bays(a, b, 5.2); w.skin(a, b, 0, BASE, B.flatMap(o => [{ x: o.x, y: 1.4, w: 1.5, h: 1.7, frame: 0.16, trim: TRIM }, { x: o.x, y: 4.4, w: 1.5, h: 1.9, frame: 0.16, trim: TRIM }]), SHADE, { st: COURSED }); w.box(a, b, BASE - 0.5, BASE, 0, 0.5, TRIM) }
	// the storey of arches: a wall of windows behind, arches on pairs of columns before it
	const arches = (w, a, b, gap, solid) => {
		const B = bays(a, b, gap), W = B[0].s - 1.5
		w.skin(a, b, BASE, A, B.map(o => ({ x: o.x, y: BASE, w: W, h: 8.6, k: 'round', glass: 0, frame: 0.3, d: 0.18, trim: TRIM })), STONE, { t: 0.7 })
		w.skin(a, b, BASE, A, B.flatMap(o => [{ x: o.x, y: BASE + 0.8, w: 1.9, h: 3, frame: 0.18, trim: TRIM }, { x: o.x, y: BASE + 4.9, w: 1.9, h: 2.4, frame: 0.18, trim: TRIM }]), DEEP, { z: -3 })
		w.box(a, b, BASE, BASE + 0.12, -3, 0, TRIM); w.box(a, b, A - 1.1, A - 0.9, -3, -0.7, TRIM)
		for (const o of [...B, { a: b }]) for (const s of [-0.42, 0.42]) { const x = o.a + s; if (x > a - 0.1 && x < b + 0.1) w.column(x, BASE, BASE + 8.6 - W / 2, 0.32, 0.12, TRIM, 8) }
		if (!solid) w.cornice(a, b, A - 0.7, 1.2, 0.8, TRIM, { gap: 0.8 })
	}
	const block = (w, a, b) => {
		const B = bays(a, b, 3.9), open = []
		for (const o of B) { for (let k = 0; k < 4; k++) open.push({ x: o.x, y: A + 1.5 + k * 3.35, w: 1.7, h: 1.95, frame: 0.3, d: 0.2, trim: TRIM, bars: [2, 2] }); open.push({ x: o.x, y: A + 14.7, w: 1.2, h: 1.2, k: 'disc', frame: 0.26, trim: TRIM, bars: [1, 1] }) }
		w.skin(a, b, A, T, open, STONE)
		for (const y of [A + 0.8, A + 14.1]) w.box(a, b, y, y + 0.25, 0, 0.2, TRIM)
		w.cornice(a, b, T - 0.9, 1.1, 0.8, TRIM); teeth(w, a, b, T + 0.2)
	}
	const spike = (p, y) => K.lathe(...p, [[0.55, y], [0.55, y + 1.6], [0.8, y + 1.8], [0.5, y + 2.1], [0.42, y + 3.6], [0.62, y + 3.8], [0.3, y + 4.2], [0, y + 6.4]], TRIM, { seg: 8 })
	function tower(u0, u1, d0, d1) {
		const S = sides(u0, u1, d0, d1)
		for (const k of ['n', 's', 'w', 'e']) {
			const w = S[k], M = w.L / 2
			plinth(w, 0, w.L); arches(w, 0, w.L, 6.9)
			// two storeys of loggias: one great arch between pairs of openings on columns
			for (const [y0, y1] of [[A, 26.3], [26.3, T]]) {
				const h = y1 - y0, open = [{ x: M, y: y0 + 1.1, w: 5, h: h - 2, k: 'round', glass: 0, frame: 0.35, d: 0.25, trim: TRIM }]
				for (const s of [-1, 1]) { for (const o of [4.7, 7.1]) open.push({ x: M + s * o, y: y0 + 1.1, w: 1.75, h: h - 4.1, k: 'round', glass: 0, frame: 0.16, trim: TRIM }); open.push({ x: M + s * 5.9, y: y1 - 2.1, w: 1.15, h: 1.15, k: 'disc', frame: 0.24, trim: TRIM, bars: [1, 1] }) }
				w.skin(0, w.L, y0, y1, open, STONE, { t: 0.7 })
				w.skin(0.7, w.L - 0.7, y0, y1, [{ x: M, y: y0 + 1.3, w: 3.2, h: h - 3, k: 'round', frame: 0.25, trim: TRIM, bars: [4, 5] }], DEEP, { z: -2.6 })
				w.box(0.5, w.L - 0.5, y0 + 0.9, y0 + 1.1, -2.6, -0.1, TRIM); w.box(0, w.L, y0 + 0.75, y0 + 1.1, 0, 0.3, TRIM)
				for (const s of [-1, 1]) for (const o of [3.55, 5.9, 8.25]) w.column(M + s * o, y0 + 1.1, y1 - 3.7, 0.26, 0.1, TRIM, 8)
				w.balustrade(M - 2.5, M + 2.5, y0 + 1.1, TRIM, { z: -0.2, h: 0.95, bay: 5 }); w.cornice(0, w.L, y1 - 0.55, 0.9, 0.6, TRIM)
			}
			w.skin(0, w.L, T, 41, [-1, 0, 1].map(o => ({ x: M + o * 1.5, y: T + 1.6, w: 0.95, h: 2.5, k: 'round', frame: 0.2, trim: TRIM })), STONE)
			for (const o of bays(0, w.L, 3.1)) if (Math.abs(o.x - M) > 3) w.ring({ x: o.x, y: T + 1.5, w: 1.5, h: 2.7 }, 0.18, 0, 0.12, TRIM)
			w.cornice(0, w.L, 39.9, 1.4, 1.1, TRIM, { gap: 1.1, brackets: true }); teeth(w, 0.8, w.L - 0.8, 41.3)
		}
		for (const [a, b] of [[u0, d0], [u1, d0], [u1, d1], [u0, d1]]) { const s = a === u0 ? 0.7 : -0.7, t = b === d0 ? 0.7 : -0.7; spike(at(a + s, b + t), 41.2) }
		K.slab(S.R, 40.6, 41, 0xb5a887); K.hip(rect((u0 + u1) / 2 - 3.4, (u0 + u1) / 2 + 3.4, (d0 + d1) / 2 - 3.4, (d0 + d1) / 2 + 3.4), 41, 4, 0.98, GREEN)
	}
	tower(0, 20, 0, 19); tower(U - 20, U, 0, 19); tower(-0.6, 20.6, 46.8, 67.5); tower(U - 21, U, 48, 69)
	const bar = sides(20, U - 20, 4, 19), west = sides(3.6, 18.2, 19, 46.8), east = sides(U - 18.4, U - 3.2, 19, 48)
	for (const [w, gap] of [[bar.n, 4.6], [bar.s, 4.6], [west.w, 4.7], [west.e, 4.7], [east.w, 4.7], [east.e, 4.7]]) { plinth(w, 0, w.L); arches(w, 0, w.L, gap); block(w, 0, w.L) }
	for (const S of [bar, west, east]) K.slab(S.R, T - 0.4, T + 0.1, 0xb5a887)
	// the way in on the north, and the great stair to the sea between the wings
	bar.n.box(U / 2 - 23.6, U / 2 - 16.4, 0, 6.9, 0, 0.7, TRIM); bar.n.box(U / 2 - 22, U / 2 - 18, 0.3, 5.6, 0.65, 0.8, 0x3a2a1c)
	K.slab(rect(18.2, U - 18.4, 19, 50), 0, BASE - 0.1, SHADE, COURSED)
	const S = sides(20.6, U - 21, 19, 50).s
	for (let k = 0; k < 19; k++) S.box(13, S.L - 13, 0, BASE - 0.1 - k * 0.39, k * 0.62, (k + 1) * 0.62, 0xd3c29c)
	for (const [a, b] of [[0, 13], [S.L - 13, S.L]]) { S.balustrade(a, b, BASE - 0.1, TRIM, { h: 1.1, bay: 4.3 }); S.box(a, b, BASE - 0.6, BASE - 0.1, 0, 0.4, TRIM) }
	for (const x of [12.2, S.L - 12.2]) S.box(x - 0.8, x + 0.8, 0, 3.4, 0, 12.4, SHADE, COURSED)
	return K
}

// ---------- the State Philharmonic ----------
// yellow and white: a rotunda under a scaled dome between two bell towers, a long wing with timber galleries,
// and at the garden's gate a ten-sided pavilion one goes in by. The plot falls 8 m to the lower street: there the yellow
// walls go on down over a basement with small windows (photo of 2016); its depth is the terrain's, its windows a guess
export function philharmonic(P) {
	const K = statelyKit(41), Y = 0xd9a13c, W = 0xefe8d4, ROOF = 0x9c8648, WOOD = 0x54331f, GOLD = 0xc99a3b, STONE = 0xbdb39d
	const O = P[0], at = (e, n) => [O[0] + e, O[1] - n]
	const crown = (w, y, hex = W) => { w.cornice(0, w.L, y - 0.7, 0.9, 0.55, hex, { gap: 0.55 }); w.balustrade(0, w.L, y + 0.2, hex, { h: 1, bay: 4.4 }) }
	const urn = (p, y) => K.lathe(...p, [[0.3, y], [0.34, y + 0.25], [0.14, y + 0.4], [0.4, y + 0.9], [0.42, y + 1.15], [0.16, y + 1.35], [0, y + 1.8]], W, { seg: 8 })
	const DOWN = -5.4, below = w => { w.skin(0, w.L, DOWN, 0, w.L < 3 ? [] : bays(0, w.L, 4.4).map(o => ({ x: o.x, y: -1.9, w: 1.2, h: 1, k: 'seg', frame: 0.16, trim: W, bars: [2, 1] })), Y); w.box(0, w.L, -0.12, 0.06, 0, 0.14, W) }
	// the low body with its terrace, up to the wing's back wall (the wing has the street side to itself)
	const a = at(-6.7, -66.8), b = at(43, -90.4), dx = (b[0] - a[0]) / 55, dz = (b[1] - a[1]) / 55, D = 13, wing = [a, b, [b[0] + dz * D, b[1] - dx * D], [a[0] + dz * D, a[1] - dx * D]]
	const body = [at(0, 0), at(11.6, -18.5), at(7, -26.9), at(4, -41), wing[3], wing[2], at(69.6, -39.6)]
	for (const [i, w] of K.walls(body).entries()) {
		if (i === 4) continue // inside the wing
		below(w)
		if (w.L < 6) { w.skin(0, w.L, 0, 7.4, [], Y); continue }
		const B = bays(0, w.L, 4.6)
		w.skin(0, w.L, 0, 7.4, B.map(o => ({ x: o.x, y: 1.5, w: 1.9, h: 3.9, k: 'round', frame: 0.28, trim: W, bars: [2, 4] })), Y)
		w.box(0, w.L, 0, 0.9, 0, 0.3, STONE); for (const o of B) w.pilaster(o.a, 0.7, 0.9, 6.7, 0.22, W); crown(w, 7.4)
	}
	K.slab(body, 7, 7.35, 0xd8ceb4)
	// the hall: the rotunda in two storeys, then its dome
	const c = at(5, -41), R = 14.2
	for (const w of K.walls(K.gon(...c, R, 22))) {
		below(w)
		const M = w.L / 2
		w.skin(0, w.L, 0, 6.4, [{ x: M, y: 1.6, w: 1.7, h: 3.5, frame: 0.24, trim: W, bars: [2, 3] }], Y); w.box(0, w.L, 0, 0.9, 0, 0.25, STONE)
		w.pilaster(0, 0.7, 0.9, 6.3, 0.35, W); w.cornice(0, w.L, 6.2, 0.8, 0.5, W, { gap: 0.5 }); w.balustrade(0, w.L, 7, W, { h: 0.9, bay: 4.1, z: 0.3 })
		w.skin(0, w.L, 6.4, 13, [{ x: M, y: 8.3, w: 2.2, h: 3.4, k: 'round', frame: 0.3, d: 0.2, trim: W, glass: 0xefe6cd, bars: [1, 1] }], Y); w.box(-0.3, 0.3, 7, 12.6, 0, 0.25, W); w.cornice(0, w.L, 12.4, 1, 0.7, W, { gap: 0.5 })
	}
	K.lathe(...c, [[14.6, 13.4], [14, 14], [12.6, 15.1], [10.4, 16.4], [7.6, 17.6], [4.6, 18.4], [3.4, 18.6]], ROOF, { seg: 44, st: SCALE, a: 0.42 })
	K.lathe(...c, [[3.6, 18.5], [3.6, 19], [3, 19.1], [3, 20.6], [3.5, 20.8], [3.4, 21.1], [2.2, 21.9], [0.8, 22.3], [0.3, 22.4], [0.2, 23.4], [0, 23.5]], GOLD, { seg: 16 })
	for (const w of K.walls(K.gon(...c, 3.05, 12))) w.panel(0.25, w.L - 0.25, 19.3, 20.4, 0.06, 0x3c3a34)
	// a bell tower: a plain shaft, an open belfry behind a balcony, a lantern of columns, a gilt figure
	for (const [e, n] of [[2.5, -58.5], [10.5, -24.5]]) {
		const p = at(e, n), q = r => K.gon(...p, r * Math.SQRT2, 4, 0.25 * Math.PI + 0.42)
		for (const w of K.walls(q(2.5))) {
			const M = w.L / 2
			w.skin(0, w.L, 0, 22.1, [{ x: M, y: 13, w: 0.7, h: 4, k: 'round', frame: 0.2, trim: W, bars: [1, 2] }], Y); for (const x of [0.3, w.L - 0.3]) w.box(x - 0.3, x + 0.3, 0.9, 21.5, 0, 0.12, W)
			w.box(0, w.L, 11.4, 11.8, 0, 0.2, W); w.cornice(0, w.L, 21.3, 1.1, 0.75, W, { gap: 0.6, brackets: true }); w.balustrade(-0.5, w.L + 0.5, 22.4, W, { h: 0.95, bay: 3, z: 0.55 })
		}
		for (const w of K.walls(q(2))) { const M = w.L / 2; w.skin(0, w.L, 22.4, 27.1, [{ x: M, y: 23.2, w: 2, h: 3.1, k: 'round', glass: 0, frame: 0.24, trim: W }], Y, { t: 0.4 }); for (const x of [0.35, w.L - 0.35]) w.column(x, 22.4, 26.6, 0.2, 0.18, W, 8); w.cornice(0, w.L, 26.5, 0.8, 0.5, W, { gap: 0.45 }) }
		K.slab(q(2.1), 27, 27.4, W)
		for (const s of K.gon(...p, 1.25, 8)) K.lathe(...s, [[0.2, 27.4], [0.14, 27.7], [0.13, 29.9], [0.22, 30.2]], W, { seg: 6 })
		K.lathe(...p, [[1.65, 30.1], [1.65, 30.5], [1.35, 30.6], [1.2, 31.2], [0.7, 31.7], [0.3, 31.9]], W, { seg: 16 }); K.lathe(...p, [[0.35, 31.8], [0.16, 32.1], [0.42, 32.6], [0.34, 33.3], [0.12, 33.5], [0.18, 33.8], [0, 34]], GOLD, { seg: 8 })
	}
	// the wing to the south: two storeys over a basement, timber galleries hung on the upper one
	const H = 13.6
	const gallery = (w, x0, x1, y0, y1, d) => {
		w.box(x0, x1, y0, y0 + 1, 0, d, WOOD); w.box(x0 - 0.15, x1 + 0.15, y1 - 0.5, y1, 0, d + 0.2, WOOD); w.box(x0 + 0.1, x1 - 0.1, y0 + 1, y1 - 0.5, 0, d - 0.12, 0x6f6a5a)
		for (const o of bays(x0, x1, 1.5)) { w.box(o.a - 0.09, o.a + 0.09, y0 + 1, y1 - 0.5, d - 0.14, d, WOOD); w.fine(o.x - 0.04, o.x + 0.04, y0 + 1, y1 - 0.5, d - 0.12, d - 0.03, WOOD); w.ring({ x: o.x, y: y0 + 1, w: o.s - 0.2, h: y1 - y0 - 1.5, k: 'round' }, 0.1, d - 0.12, 0.08, WOOD) }
		w.box(x1 - 0.09, x1 + 0.09, y0 + 1, y1 - 0.5, d - 0.14, d, WOOD); for (const o of bays(x0, x1, 2.6)) w.box(o.x - 0.14, o.x + 0.14, y0 - 0.9, y0, 0, d * 0.7, W)
	}
	const ww = K.walls(wing), south = facing(ww, 205)
	for (const w of ww) {
		below(w)
		const B = bays(0, w.L, 4.2), open = []
		for (const o of B) open.push({ x: o.x, y: 0.5, w: 1.3, h: 1.1, k: 'seg', frame: 0.14, trim: W, bars: [2, 1] }, { x: o.x, y: 3.1, w: 1.5, h: 2.8, frame: 0.22, trim: W, hood: true, bars: [2, 3] }, { x: o.x, y: 8.5, w: 1.6, h: 3.1, k: 'round', frame: 0.24, trim: W, bars: [2, 3] })
		w.skin(0, w.L, 0, H, open, Y); w.box(0, w.L, 2.1, 2.4, 0, 0.2, W); w.box(0, w.L, 7.1, 7.6, 0, 0.3, W); crown(w, H)
		for (const x of [0.5, w.L - 0.5]) { w.box(x - 0.5, x + 0.5, 0, H, 0, 0.2, W); w.box(x - 0.7, x + 0.7, H, H + 2.4, -1.2, 0.2, Y); w.box(x - 0.85, x + 0.85, H + 2.4, H + 2.7, -1.35, 0.35, W); urn(w.at(x, -0.5), H + 2.7) }
		if (w === south) gallery(w, 13, w.L - 9, 8, 12.4, 1.6)
		else if (w.L < 20) gallery(w, w.L / 2 - 3, w.L / 2 + 3, 8, 12.4, 1.8)
	}
	K.slab(wing, H - 0.4, H, 0xd8ceb4)
	// the pavilion
	const g = at(-3.9, -7.4)
	for (const w of K.walls(K.gon(...g, 6.6, 10, 0.1))) {
		const M = w.L / 2
		w.skin(0, w.L, 0.45, 6, [{ x: M, y: 0.5, w: 2.1, h: 3.3, door: true, glass: WOOD, frame: 0.2, trim: W }, { x: M, y: 4.25, w: 1.2, h: 1.2, k: 'disc', frame: 0.22, trim: W, bars: [1, 1] }], Y)
		for (const x of [0, w.L]) { w.box(x - 0.16, x + 0.16, 0.45, 5.9, 0, 0.3, W) } for (const [p, q] of [[0.2, M - 1.3], [M + 1.3, w.L - 0.2]]) w.panel(p, q, 0.7, 5.6, 0.03, Y, LOZENGE)
		w.box(0, w.L, 5.9, 6.5, 0, 0.25, W); for (const o of bays(0, w.L, 0.7)) w.put(K.disc(0.24).translate(o.x, 6.2, 0.27), W, PLAIN, 0, 0, K.small); w.cornice(0, w.L, 6.4, 0.8, 0.6, W, { gap: 0.45 })
	}
	K.lathe(...g, [[7.5, DOWN], [7.5, 0.22], [7, 0.23], [7, 0.45], [0, 0.46]], 0x6e4a3e, { seg: 10, from: 0.1 })
	K.lathe(...g, [[7.1, 7.1], [6.6, 7.6], [5.3, 8.5], [3.4, 9.2], [1.9, 9.5]], ROOF, { seg: 30, st: SCALE, a: 0.36 }); K.lathe(...g, [[1.9, 9.4], [1.9, 9.7], [1.6, 9.8], [1.6, 10.5], [1.9, 10.7], [1.2, 11.2], [0.2, 11.5], [0.1, 12.2], [0, 12.2]], GOLD, { seg: 14 })
	return K
}

// ---------- the Palace of Happiness ----------
// Mukhtarov's house, French Gothic in honey limestone: at the street corner a tall gabled bay with the door, an oriel
// turret on each side of it, a spire behind; then gables, a loggia of traceried arches, a long wing with pinnacles.
// Two outlines: the wing, then the corner
export function palaceOfHappiness(_, all) {
	const K = statelyKit(53), S = 0xc0a97c, T = 0xdccaa0, WOOD = 0x54361f, SLATE = 0x8093a0, H = 17.5
	const [wing, corner] = all
	const pinnacle = (p, y, k = 1) => K.lathe(...p, [[0.3 * k, y], [0.3 * k, y + 1.1 * k], [0.46 * k, y + 1.25 * k], [0.2 * k, y + 1.5 * k], [0.14 * k, y + 2.2 * k], [0.28 * k, y + 2.35 * k], [0.1 * k, y + 2.6 * k], [0, y + 3.4 * k]], T, { seg: 6 })
	const crockets = (w, x, W, y, rise, z) => { for (const s of [-1, 1]) for (const k of [0.2, 0.42, 0.64, 0.86]) w.box(x + s * W / 2 * (1 - k) - 0.17, x + s * W / 2 * (1 - k) + 0.17, y + rise * k - 0.05, y + rise * k + 0.42, z - 0.35, z + 0.1, T) }
	const tracery = (w, x0, x1, y, h, z) => { // a pierced parapet: small pointed arches between rails
		w.box(x0, x1, y, y + 0.18, z - 0.25, z + 0.05, T); w.box(x0, x1, y + h - 0.2, y + h, z - 0.3, z + 0.1, T)
		for (const o of bays(x0, x1, 0.95)) { w.box(o.a - 0.07, o.a + 0.07, y, y + h, z - 0.22, z, T); w.put(K.disc(0.36).translate(o.x, y + h * 0.52, z - 0.1), T, PLAIN, 0, 0, K.small) }
	}
	const carved = (w, x0, x1, y0, y1, z) => { w.box(x0, x1, y0, y1, z, z + 0.1, T); for (const o of bays(x0 + 0.1, x1 - 0.1, 0.8)) { w.fine(o.x - 0.27, o.x + 0.27, y0 + 0.18, y1 - 0.18, z + 0.1, z + 0.2, S); w.fine(o.x - 0.12, o.x + 0.12, y0 + 0.4, y1 - 0.4, z + 0.2, z + 0.28, T) } }
	const ground = (o, W = 1.7) => [{ x: o, y: 0.5, w: 1.3, h: 0.9, frame: 0, bars: [2, 1], bar: WOOD }, { x: o, y: 3.4, w: W, h: 3, frame: 0.2, trim: T, bars: [3, 3], sill: true }]
	const courses = (w, a, b) => { w.box(a, b, 0, 1.8, 0, 0.22, S, COURSED); w.box(a, b, 8.3, 8.65, 0, 0.3, T) }
	const parapet = (w, a, b) => { w.cornice(a, b, H - 0.7, 0.9, 0.5, T, { gap: 0.6 }); w.box(a, b, H + 0.2, H + 0.9, -0.3, 0.05, T) }
	// a gabled bay 5.4 m wide standing a little out
	function gabled(w, x, z = 0.45) {
		const W = 5.4, l = x - W / 2, r = x + W / 2
		w.skin(l, r, 0, 19, [{ x, y: 2.4, w: 3, h: 4.6, k: 'round', frame: 0.4, d: 0.25, trim: T, bars: [3, 4] }, { x, y: 9.7, w: 3.6, h: 4.3, frame: 0.25, trim: T, bars: [3, 4] }, ...[-1.15, 0, 1.15].map(d => ({ x: x + d, y: 16.6, w: 0.95, h: 1.5, k: 'round', frame: 0.14, trim: T, bars: [1, 1] }))], S, { z, t: 0.95, bar: WOOD })
		for (const s of [-0.6, 0.6]) w.box(x + s - 0.12, x + s + 0.12, 9.7, 14, z - 0.8, z + 0.05, T)
		carved(w, x - 2, x + 2, 14.6, 16.1, z); w.gable(x, W + 0.2, 19, 5, z, 0.9, S); w.ring({ x, y: 19.3, w: 1.5, h: 1.5, k: 'disc' }, 0.22, z, 0.14, T); w.put(K.pane(0.75).translate(x, 20.05, z + 0.04), 0x3b4048)
		crockets(w, x, W + 0.4, 19, 5, z); pinnacle(w.at(x, z - 0.4), 23.7, 1); for (const s of [l, r]) { w.box(s - 0.28, s + 0.28, 1.8, 19.2, 0, z + 0.25, T); pinnacle(w.at(s, z - 0.1), 19.2, 0.9) }
	}
	// tall lights between buttresses with pinnacles on
	function lights(w, x0, x1) {
		const B = bays(x0, x1, 4.3), open = []
		for (const o of B) open.push(...ground(o.x), { x: o.x, y: 9.8, w: 2.3, h: 5.4, k: 'point', frame: 0.28, d: 0.2, trim: T, bars: [3, 4] })
		w.skin(x0, x1, 0, H, open, S, { bar: WOOD }); courses(w, x0, x1); parapet(w, x0, x1)
		for (const o of B) { w.box(o.a - 0.26, o.a + 0.26, 1.8, H + 0.6, 0, 0.5, T); pinnacle(w.at(o.a, 0.1), H + 0.6, 0.85); carved(w, o.x - 1.2, o.x + 1.2, 15.5, 16.5, 0) }
	}
	// the loggia: three great pointed arches, each parted by a slim shaft into two with a rose over them
	function loggia(w, x0, x1) {
		const B = bays(x0, x1, 4), W = B[0].s - 0.75, y = 9.2, h = 6.9
		w.skin(x0, x1, 0, y, B.flatMap(o => ground(o.x, 2.3)), S, { bar: WOOD })
		w.skin(x0, x1, y, H, B.map(o => ({ x: o.x, y, w: W, h, k: 'point', glass: 0, frame: 0.2, trim: T })), S)
		w.skin(x0, x1, y, H, B.map(o => ({ x: o.x, y: y + 0.3, w: 1.9, h: 3.4, frame: 0.18, trim: T, bars: [3, 4] })), 0x86744f, { z: -2.3, bar: WOOD }); w.box(x0, x1, y - 0.3, y, -2.3, 0.35, T); w.box(x0, x1, H - 0.6, H - 0.3, -2.3, -0.4, S)
		for (const o of B) {
			tracery(w, o.x - W / 2, o.x + W / 2, y, 1.15, 0); w.cyl(o.x, y + 1.1, y + 4.2, 0.11, 0.1, -0.12, T, 6)
			for (const s of [-1, 1]) w.ring({ x: o.x + s * W / 4, y: y + 1.2, w: W / 2 - 0.22, h: 4.3, k: 'point' }, 0.1, -0.22, 0.2, T)
			w.put(K.disc(0.62).translate(o.x, y + 5.25, -0.12), T); w.box(o.a - 0.26, o.a + 0.26, 7.6, H + 0.6, 0, 0.45, T); pinnacle(w.at(o.a, 0.1), H + 0.6, 0.85)
		}
		courses(w, x0, x1); parapet(w, x0, x1)
	}
	// an oriel turret with a slate cap, hung on a corner
	function oriel(p, near) {
		K.lathe(...p, [[0.15, 4.6], [0.9, 6], [1.9, 7.6], [2.25, 8.1], [2.25, 8.6]], T, { seg: 8, from: near })
		for (const w of K.walls(K.gon(...p, 2.15, 8, near))) {
			const M = w.L / 2; w.skin(0, w.L, 8.6, 18.6, [{ x: M, y: 10.2, w: 1.05, h: 3.4, frame: 0.1, trim: T, bars: [2, 3] }, { x: M, y: 14, w: 1.05, h: 1.7, frame: 0.1, trim: T, bars: [2, 1] }], S, { t: 0.25, bar: WOOD })
			w.box(-0.1, 0.1, 8.6, 18.6, -0.05, 0.14, T); carved(w, 0.2, w.L - 0.2, 8.8, 9.9, 0); carved(w, 0.2, w.L - 0.2, 16.1, 17.4, 0); w.box(-0.1, w.L + 0.1, 18.2, 18.8, 0, 0.3, T)
		}
		K.lathe(...p, [[2.6, 18.8], [2.5, 19.3], [2.35, 20], [1.9, 20.9], [1.2, 21.6], [0.6, 22.1], [0.5, 22.6]], SLATE, { seg: 16, st: SCALE, a: 0.34 }); K.lathe(...p, [[0.55, 22.5], [0.7, 22.8], [0.3, 23.2], [0.42, 23.6], [0.12, 24], [0.08, 26.6], [0, 26.8]], T, { seg: 8 })
	}
	const cw = K.walls(corner), front = facing(cw.filter(w => w.L > 8 && w.L < 14), 292), left = facing(cw.filter(w => w.L > 14), 340), right = facing(cw.filter(w => w.L > 14), 225)
	for (const w of cw) {
		if (w === front) continue
		if (w === left) { const x = w.L - 5.4; gabled(w, x); loggia(w, 0.4, x - 2.7); w.skin(x + 2.7, w.L, 0, H, [], S); w.skin(0, 0.4, 0, H, [], S); courses(w, x + 2.7, w.L); continue }
		if (w === right) { const x = 5.4; gabled(w, x); lights(w, x + 2.7, w.L); w.skin(0, x - 2.7, 0, H, [], S); courses(w, 0, x - 2.7); continue }
		w.skin(0, w.L, 0, H, w.L < 6 ? [] : bays(1, w.L - 1, 4.5).flatMap(o => ground(o.x)), S, { bar: WOOD }); parapet(w, 0, w.L)
	}
	{ // the entrance bay
		const w = front, x = w.L / 2, W = 7.8, l = x - W / 2, r = x + W / 2, z = 0.9, t = 1.1
		w.skin(0, w.L, 0, H, [], S)
		w.skin(l, r, 0, 23, [{ x, y: 0.8, w: 5, h: 5.9, k: 'round', glass: 0x5a5348, frame: 0, bars: [1, 1] }, { x, y: 11.2, w: 5, h: 4.4, frame: 0.25, trim: T, bars: [4, 4] }, ...[-1.95, -0.65, 0.65, 1.95].map(d => ({ x: x + d, y: 18.7, w: 0.95, h: 1.5, k: 'round', frame: 0.16, trim: T, bars: [1, 1] }))], S, { z, t, bar: WOOD })
		for (const s of [-1.25, 0, 1.25]) w.box(x + s - 0.13, x + s + 0.13, 11.2, 15.6, z - 0.9, z + 0.05, T)
		for (const [e, d] of [[0.35, 0.5], [0.8, 0.36], [1.25, 0.22]]) w.ring({ x, y: 0.8, w: 5 + (e - 0.35) * 2, h: 5.9 + (e - 0.35), k: 'round' }, 0.4, z, d, e === 0.8 ? S : T) // the arch in steps
		w.box(x - 1.15, x + 1.15, 0.8, 3.9, z - 1, z - 0.55, WOOD); w.fine(x - 0.03, x + 0.03, 0.8, 3.7, z - 0.55, z - 0.5, 0x2a1b10); w.box(x - 2.5, x + 2.5, 3.9, 4.4, z - 1, z - 0.4, T)
		for (const s of [-1.35, 1.35]) w.box(x + s - 0.18, x + s + 0.18, 0.8, 6, z - 1, z - 0.45, T); for (let k = 0; k < 10; k++) w.fine(x - 2.3 + k * 0.5, x - 2.1 + k * 0.5, 4.4, 4.75, z - 0.75, z - 0.45, T)
		for (let k = 0; k < 5; k++) w.box(x - 4.4 + k * 0.35, x + 4.4 - k * 0.35, 0, 0.16 * (k + 1), 0, 4 - k * 0.42, 0xb9ab8c)
		w.box(l, r, 8.4, 8.75, z, z + 0.95, T); tracery(w, l + 0.1, r - 0.1, 8.75, 1.9, z + 0.9); for (const s of [l + 0.3, r - 0.3]) w.box(s - 0.35, s + 0.35, 7.4, 10.9, z, z + 1, T)
		w.gable(x, 2.6, 7.6, 3.2, z + 1.05, 0.2, T); pinnacle(w.at(x, z + 0.9), 10.6, 0.7) // the ogee's point over the door
		carved(w, x - 2.9, x + 2.9, 16.3, 18.1, z); w.ring({ x, y: 20.9, w: 2.2, h: 2.2, k: 'disc' }, 0.4, z, 0.25, T); w.put(K.pane(1.1).translate(x, 22, z + 0.08), 0x33383f)
		w.gable(x, W, 23, 5, z, 1, S); crockets(w, x, W + 0.3, 23, 5, z)
		for (const s of [l + 0.35, r - 0.35]) { w.box(s - 0.4, s + 0.4, 0.8, 25.2, z - 1, z + 0.25, T); w.box(s - 0.55, s + 0.55, 18, 18.5, z, z + 0.45, T); pinnacle(w.at(s, z - 0.3), 25.2, 0.9) }
		for (const s of [-1, 1]) { w.box(Math.min(x + s * 0.8, x + s * 3.6), Math.max(x + s * 0.8, x + s * 3.6), 26.9, 27.2, z - 0.5, z - 0.1, T); for (const d of [1.5, 2.2, 2.9]) w.box(x + s * d - 0.08, x + s * d + 0.08, 24, 26.9, z - 0.4, z - 0.2, T) }
		const [X, Z] = w.at(x, z - 0.4); w.box(x - 0.4, x + 0.4, 27.6, 28.3, z - 0.8, z, T); writer(K, X, 28.3, Z, Math.atan2(w.at(1)[1] - w.at(0)[1], w.at(1)[0] - w.at(0)[0]), false)
		oriel(w.at(0.2, -0.2), 0.3); oriel(w.at(w.L - 0.2, -0.2), 0.3)
		// the spire behind the gable
		const p = w.at(x, -6)
		for (const q of K.walls(K.gon(...p, 3.3, 8, 0.4))) { q.skin(0, q.L, 21, 27, [{ x: q.L / 2, y: 23.4, w: 1.2, h: 2.4, k: 'round', frame: 0.18, trim: T, bars: [2, 1] }], S, { t: 0.3 }); q.box(-0.12, 0.12, 21, 27, 0, 0.2, T); q.box(-0.1, q.L + 0.1, 26.7, 27.2, 0, 0.4, T); tracery(q, 0, q.L, 27.2, 1, 0.35) }
		for (const q of K.gon(...p, 3.6, 8, 0.4)) pinnacle(q, 27.2, 0.75)
		K.lathe(...p, [[3.2, 27.2], [2.7, 28.4], [1.9, 29.4], [1.7, 29.6]], SLATE, { seg: 8, st: SCALE, a: 0.3, from: 0.4 }); for (const q of K.gon(...p, 1.3, 8, 0.4)) K.lathe(...q, [[0.16, 29.5], [0.14, 32], [0.2, 32.2]], T, { seg: 5 })
		K.lathe(...p, [[1.75, 32.1], [1.7, 32.5], [1.1, 33.2], [0.6, 34], [0.55, 34.6], [0.7, 34.8], [0.25, 35.4], [0.1, 38], [0, 38.2]], T, { seg: 8 })
	}
	K.hip(corner, H + 0.3, 5.5, 0.55, SLATE, SCALE)
	{
		const ws = K.walls(wing), west = facing(ws, 262), end = facing(ws, 170)
		for (const w of ws) w === west || w === end ? lights(w, 0, w.L) : (w.skin(0, w.L, 0, H, w.L > 9 ? bays(0.5, w.L - 0.5, 4.4).flatMap(o => [...ground(o.x), { x: o.x, y: 10, w: 1.7, h: 3.6, frame: 0.2, trim: T }]) : [], S, { bar: WOOD }), parapet(w, 0, w.L))
		K.hip(wing, H + 0.3, 3, 0.4, SLATE, SCALE)
	}
	return K
}

// by the ids of data/city_detail.json's sights; P: the outline in scene metres, all: every outline of the sight
export const STATELY = { 'taza-pir': tazaPir, ismailiyya, academy, 'akhundov-library': nationalLibrary, 'drama-theatre': dramaTheatre, 'nizami-museum': nizamiMuseum, opera: operaTheatre, 'house-of-government': houseOfGovernment, philharmonic, 'palace-of-happiness': palaceOfHappiness, 'olympic-stadium': olympicStadium, 'history-museum': historyMuseum }

// The house of Isa bey Hajinski (1912) by the Maiden Tower, and the four-storey house on the avenue that joins it, from
// photos and street panoramas (looked at 2026-12-28, not copied or traced), on OSM's two outlines.
//
// Five storeys of pale stone. On the corner an eight-sided tower on a corbel, with an open loggia under a swelling metal
// dome; to the south a porch on square pillars carrying two storeys and a round bay; to the avenue three tall arches on
// columns, balconies and a small loggia; a stepped gable between turrets over each. The neighbour is plain: windows in
// pairs, iron balconies, round dormers along its parapet, shops below.
// Heights are read off a photo of the corner and one square to the south front, against the fronts' lengths on the map:
// good to two metres. Guesses: the backs, the roofs, how far porch, tower and balconies stand out, the lighting. Carving and
// blue tiles are only hinted at; the shops' names are left out.
import { plan, tools } from './cityMosques.mjs?v=5'
import { oldStone, PAVE, ASHLAR, RUSTIC, CARVED, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=4'

const PALE = 0xcfc3a6, TRIM = 0xb9aa8a, NEXT = 0xc6b898, METAL = 0x9ba1a4, SEAM = 0x868d92, GLASS = 0x34424b, WOOD = 0x573522, SHOP = 0x262c30, TILE = 0x6f8fa3
const PANE = { em: [0.62, 0.46, 0.24] }, DIM = { em: [0.05, 0.05, 0.05] }, LIT = { em: [0.8, 0.62, 0.36] }

// s runs west along the south front from the corner tower, d north along the avenue
export function hajinskiHouse(spec, proj, uNight, ground = null) {
	const { xz, y, box } = plan(spec, proj, ground), { m, flat, block, grow, turn, column, opening, pierced } = tools(xz), FOOT = y - 3
	const v = (s, d, h) => { const [x, z] = xz(s, d); return [x, y + h, z] }, { house: A, annex: B, storeys: [F1, F2, F3, F4, H], next: [N1, N2, N3, NH], tower: { at: C, r: R, loggia: L, eave: E, dome: TOP } } = spec, W = A[1][0], D = A[4][1], END = B[4][1]

	// ---------- a wall: k along it, o out of it ----------
	const wall = (p, q, inn) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let n = [-u[1], u[0]]; if ((inn[0] - p[0]) * n[0] + (inn[1] - p[1]) * n[1] > 0) n = [-n[0], -n[1]]; const sd = (k, o) => [p[0] + u[0] * k + n[0] * o, p[1] + u[1] * k + n[1] * o]; return { l, sd, at: (k, o, h) => v(...sd(k, o), h), put: (k, w, a, b, col, o, out, square = true) => opening(p, q, inn, k, w, y + a, y + b, col, o, { out, square }), box: (a, b, o0, o1) => [xz(...sd(a, o0)), xz(...sd(b, o0)), xz(...sd(b, o1)), xz(...sd(a, o1))] } }
	const window = (w, k, wide, a, b, { arched = false, tile = false } = {}) => { w.put(k, wide + 0.4, a - 0.15, b + 0.25, TRIM, PLAIN, 0.06, !arched); w.put(k, wide + 0.6, a - 0.35, a - 0.15, TRIM, PLAIN, 0.14); w.put(k, wide, a, b, GLASS, PANE, 0.09, !arched); w.put(k, 0.08, a, b - (arched ? 0.1 : 0), WOOD, UNLIT, 0.12); w.put(k, wide, b - (b - a) * 0.36, b - (b - a) * 0.36 + 0.08, WOOD, UNLIT, 0.12); if (tile) w.put(k, wide, a - 0.95, a - 0.45, TILE, PLAIN, 0.07) }
	const rail = (P, h) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3)); for (const g of [0.12, 1]) m.strut(v(...a, h + g), v(...b, h + g), 0.035, IRON); for (let j = 0; j <= n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; m.strut(v(...p, h), v(...p, h + 1), 0.016, IRON) } } }
	const balcony = (w, a, b, out, h, iron = true) => { block(w.box(a, b, -0.1, out), y + h - 0.3, y + h, TRIM, PLAIN, PAVE); block(w.box(a + 0.2, b - 0.2, -0.1, out * 0.6), y + h - 0.6, y + h - 0.3, TRIM, PLAIN, TRIM); if (iron) rail([w.sd(a + 0.08, 0), w.sd(a + 0.08, out - 0.08), w.sd(b - 0.08, out - 0.08), w.sd(b - 0.08, 0)], h) }
	const shop = (w, k, wide, h) => { w.put(k, wide + 0.4, 0, h + 0.25, TRIM, PLAIN, 0.06); w.put(k, wide, 0.15, h, SHOP, LIT, 0.09); w.put(k, 0.08, 0.15, h, WOOD, UNLIT, 0.12); w.put(k, wide, h - 0.8, h - 0.72, WOOD, UNLIT, 0.12) }
	// a row of little arches under the cornice
	const frieze = (w, a, b, h) => { const n = Math.round((b - a) / 0.85); for (let i = 0; i < n; i++) w.put(a + (i + 0.5) * (b - a) / n, 0.5, h - 1.35, h - 0.55, TRIM, UNLIT, 0.05, false) }
	const band = (P, a, b, o, col = TRIM) => block(grow(P, o), y + a, y + b, col, PLAIN, METAL)

	// ---------- the bodies ----------
	const PA = A.map(p => xz(...p)), PB = B.map(p => xz(...p))
	block(PA, FOOT, y + H, PALE, ASHLAR, METAL); band(PA, F1 - 0.45, F1 - 0.2, 0.12); band(PA, H - 0.45, H - 0.15, 0.3); band(PA, H - 0.15, H + 0.12, 0.5, PALE)
	block(PB, FOOT, y + N1, NEXT, RUSTIC, METAL); m.wall(PB, y + N1, y + NH, NEXT, ASHLAR, true); flat(PB, y + NH + 0.12, METAL); band(PB, N1 - 0.5, N1 - 0.2, 0.15); band(PB, N3 - 1.05, N3 - 0.8, 0.2); band(PB, NH - 0.45, NH - 0.15, 0.3); band(PB, NH - 0.15, NH + 0.1, 0.5, NEXT)
	// low hipped roofs, one pitch, meeting in valleys
	const hip = ([s0, s1, d0, d1], h) => { const i = 0.9, P = [[s0 + i, d0 + i], [s1 - i, d0 + i], [s1 - i, d1 - i], [s0 + i, d1 - i]], k = Math.min(s1 - s0, d1 - d0) / 2 - i, T = [[s0 + i + k, d0 + i + k], [s1 - i - k, d0 + i + k], [s1 - i - k, d1 - i - k], [s0 + i + k, d1 - i - k]]; P.forEach((p, j) => { const l = (j + 1) % 4; m.quad(v(...p, h), v(...P[l], h), v(...T[l], h + k * 0.4), v(...T[j], h + k * 0.4), j % 2 ? SEAM : METAL, { ...DIM, face: 1 }) }) }
	for (const r of spec.roofs[0]) hip(r, H + 0.13); for (const r of spec.roofs[1]) hip(r, NH + 0.13)

	// a stepped gable between two turrets
	const gable = (w, k) => {
		const P = [[-3, 0], [-3, 1.1], [-2.3, 1.5], [-2.1, 2.3], [-1.3, 2.9], [-1.2, 3.8], [-0.6, 4.1], [-0.55, 5], [0, 5.5], [0.55, 5], [0.6, 4.1], [1.2, 3.8], [1.3, 2.9], [2.1, 2.3], [2.3, 1.5], [3, 1.1], [3, 0]], h = H + 0.1
		for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; for (const o of [0.12, -0.5]) m.tri(w.at(k, o, h), w.at(k + a[0], o, h + a[1]), w.at(k + b[0], o, h + b[1]), PALE, ASHLAR); m.quad(w.at(k + a[0], 0.12, h + a[1]), w.at(k + b[0], 0.12, h + b[1]), w.at(k + b[0], -0.5, h + b[1]), w.at(k + a[0], -0.5, h + a[1]), TRIM, { ...PLAIN, face: 1 }) }
		for (const f of [-0.75, 0, 0.75]) m.strut(w.at(k + f, 0.16, h + 0.4), w.at(k + f, 0.16, h + (f ? 3.4 : 4.4)), 0.13, TRIM, PLAIN)
		for (const [f, a, b, r] of [[-3.5, -1.8, 2.5, 0.52], [3.5, -1.8, 2.5, 0.52]]) turn(xz(...w.sd(k + f, 0.1)), [[0.05, y + h + a - 0.9], [r, y + h + a], [r, y + h + b], [r + 0.18, y + h + b + 0.1], [r + 0.18, y + h + b + 0.4], [0.35, y + h + b + 0.8], [0.03, y + h + b + 2.6]], PALE, PLAIN, 8)
		m.strut(w.at(k, -0.2, h + 5.4), w.at(k, -0.2, h + 7.2), 0.05, TRIM)
	}
	// a round bay: eight-sided, `n` storeys of windows on the sides that look out
	const bay = (w, k, o, r, h0, h1, floors, foot) => {
		const c = w.sd(k, o), c2 = xz(...c), P = [...Array(8)].map((_, i) => { const a = (i + 0.5) * Math.PI / 4; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] })
		block(P.map(p => xz(...p)), y + h0, y + h1, PALE, ASHLAR, PAVE); if (foot) turn(c2, [[0.1, y + h0 - foot], [r * 0.55, y + h0 - foot * 0.55], [r, y + h0]], TRIM, CARVED, 16)
		P.forEach((p, i) => { const q = P[(i + 1) % 8], M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], a = w.sd(k, 0), b = w.sd(k, 1), n = [b[0] - a[0], b[1] - a[1]]; if ((M[0] - c[0]) * n[0] + (M[1] - c[1]) * n[1] < 0.3 * r) return; const f = wall(p, q, c); for (const [a, b, arched] of floors) window(f, f.l / 2, f.l * 0.62, a, b, { arched, tile: true }) })
		return P
	}

	// ---------- the south front ----------
	const south = wall([0, 0], [W, 0], [W / 2, 5]), px = 19.2
	frieze(south, 3, px - 3.8, H); frieze(south, px + 3.8, W, H)
	for (const [k, w] of [[5.7, 2.4], [11, 2.2]]) shop(south, k, w, 3.7)
	for (const k of [5, 6.6]) window(south, k, 0.8, F1 + 0.7, F1 + 2.9, { arched: true, tile: true })
	window(south, 11.2, 1.8, F1 + 0.7, F1 + 2.9, { arched: true }); south.put(5.8, 2.5, F2 + 0.1, F2 + 3.6, TRIM, CARVED, 0.05, false); window(south, 5.8, 1.7, F2 + 0.2, F2 + 3.1, { arched: true }); balcony(south, 4.8, 6.8, 0.6, F2 + 0.15)
	for (const k of [10.6, 11.9]) { window(south, k, 0.9, F2 + 0.8, F2 + 3, { tile: true }); window(south, k, 0.9, F3 + 0.5, F3 + 2.9, { arched: true, tile: true }); window(south, k, 0.8, F4 + 0.7, F4 + 2.3, { arched: true }) }
	window(south, 5.6, 1, F3 + 0.6, F3 + 2.8); balcony(south, 2.6, 7.6, 1.2, F4 + 0.1); window(south, 5, 1.2, F4 + 0.15, F4 + 2.7, { arched: true }); window(south, 14.4, 0.8, F4 + 0.7, F4 + 2.3, { arched: true })
	for (const [k, w] of [[25, 1.5], [28.2, 0.8]]) { window(south, k, w, F1 + 0.7, F1 + 2.9); window(south, k, w, F2 + 0.7, F2 + 2.9, { tile: true }); window(south, k, w, F3 + 0.6, F3 + 2.8, { arched: w > 1 }); for (const f of w > 1 ? [-0.55, 0.55] : [0]) window(south, k + f, 0.7, F4 + 0.7, F4 + 2.3, { arched: true }) }
	window(south, 26.6, 1.1, 1.4, 3.4)
	// the porch: pillars, two storeys over them, the round bay and its balcony
	{
		const a = 14.6, b = 23.8, o = spec.porch, f = wall([a, -o], [b, -o], [px, 5]); block(south.box(a, b, -0.1, o), y + F1 - 0.7, y + F3 - 0.4, PALE, ASHLAR, PAVE); block(south.box(a - 0.12, b + 0.12, -0.1, o + 0.12), y + F1 - 0.5, y + F1 - 0.25, TRIM, PLAIN, TRIM); block(south.box(a - 0.12, b + 0.12, -0.1, o + 0.12), y + F3 - 0.55, y + F3 - 0.3, TRIM, PLAIN, PAVE)
		for (const k of [a + 0.4, a + 3, b - 3, b - 0.4]) { block(south.box(k - 0.4, k + 0.4, o - 0.85, o), FOOT, y + F1 - 0.7, PALE, ASHLAR, TRIM); block(south.box(k - 0.52, k + 0.52, o - 0.97, o + 0.12), y + F1 - 1.2, y + F1 - 0.95, TRIM, PLAIN, TRIM) }
		flat(south.box(a, b, 0, o), y + 0.1, PAVE)
		for (const k of [1.5, f.l - 1.5]) { window(f, k, 1.9, F1 + 0.6, F1 + 2.9, { tile: true }); window(f, k, 1.9, F2 + 0.6, F2 + 2.9, { tile: true }) }
		rail([south.sd(a + 0.1, 0), south.sd(a + 0.1, o - 0.1), south.sd(px - 2, o - 0.1)], F3 - 0.3); rail([south.sd(px + 2, o - 0.1), south.sd(b - 0.1, o - 0.1), south.sd(b - 0.1, 0)], F3 - 0.3)
		const P = bay(south, px, o - 0.5, 1.95, F1 - 0.4, F4 - 0.1, [[F1 + 0.9, F1 + 2.9], [F2 + 0.7, F2 + 2.9, true], [F3 + 0.6, F3 + 2.8]], 1.3)
		rail([...P.filter(p => p[1] < 0).sort((p, q) => p[0] - q[0])], F4 - 0.1)
		window(south, px, 1.8, F4 + 0.1, F4 + 2.7, { arched: true }); for (const k of [15.9, 22.5]) window(south, k, 1.3, F3 + 0.3, F3 + 2.8)
		// the door under the porch, windows beside it
		south.put(px, 2.4, 0.1, 4, TRIM, PLAIN, 0.06); south.put(px, 1.9, 0.1, 3.7, GLASS, LIT, 0.09); south.put(px, 1.9, 0.1, 2.7, WOOD, UNLIT, 0.12); for (const f of [-0.45, 0.45]) south.put(px + f, 0.55, 1, 2.4, GLASS, LIT, 0.15); south.put(px, 0.06, 0.1, 2.7, IRON, UNLIT, 0.16); for (const k of [16.4, 22]) shop(south, k, 1.8, 3.5)
	}
	gable(south, px)

	// ---------- the avenue front: arches on columns, balconies, the small loggia ----------
	const east = wall([0, 0], [0, D], [5, D / 2]), c = 9.7
	frieze(east, 3, c - 3.8, H); frieze(east, c + 3.8, D, H)
	for (const k of [6.7, 12.7]) shop(east, k, 2, 3.8); shop(east, 15.9, 1.7, 3.8); shop(east, 4, 1.4, 3.6)
	east.put(c, 2.9, 0, 4.5, TRIM, CARVED, 0.06, false); east.put(c, 2.2, 0.1, 4.1, GLASS, LIT, 0.09, false); east.put(c, 2.2, 0.1, 2.7, WOOD, UNLIT, 0.12); for (const f of [-0.55, 0.55]) east.put(c + f, 0.65, 1, 2.4, GLASS, LIT, 0.15); east.put(c, 0.07, 0.1, 2.7, IRON, UNLIT, 0.16)
	for (const k of [5.2, 8.25, 11.15, 14.2]) block(east.box(k - 0.35, k + 0.35, 0, 0.45), FOOT, y + F1 - 0.3, PALE, ASHLAR, TRIM)
	balcony(east, c - 4.9, c + 4.9, 1.45, F1)
	for (const k of [c - 2.9, c, c + 2.9]) { window(east, k, 1.8, F1 + 0.1, F1 + 2.9); window(east, k, 1.7, F2 + 0.2, F2 + 2.9, { arched: true }) }
	pierced(xz(...east.sd(c - 4.7, 0.95)), xz(...east.sd(c + 4.7, 0.95)), 0.55, y + F2 + 1.1, y + F3 - 0.3, [-2.95, 0, 2.95].map(k => [c + k - c + 4.7, 2.3, y + F3 - 0.75]), PALE, { ...ASHLAR, round: true })
	for (const k of [-4.42, -1.47, 1.47, 4.42]) column(...xz(...east.sd(c + k, 0.95)), y + F1, y + F2 + 1.1, 0.27)
	for (const k of [-4.6, 4.6]) block(east.box(c + k - 0.14, c + k + 0.14, 0, 0.8), y + F2 + 1.1, y + F3 - 0.3, PALE, ASHLAR, TRIM)
	block(east.box(c - 4.8, c + 4.8, -0.1, 1.3), y + F3 - 0.5, y + F3 - 0.25, TRIM, PLAIN, PAVE); balcony(east, c - 5.3, c + 5.3, 1.8, F3)
	east.put(c, 4, F3, F3 + 3.4, TRIM, CARVED, 0.05, false); window(east, c, 3.2, F3 + 0.1, F3 + 3, { arched: true }); for (const k of [-3.9, 3.9]) window(east, c + k, 0.9, F3 + 0.3, F3 + 2.5)
	balcony(east, c - 2.7, c + 2.7, 1.35, F4, false); pierced(xz(...east.sd(c - 2.6, 1.1)), xz(...east.sd(c + 2.6, 1.1)), 0.35, y + F4, y + F4 + 3.3, [-1.6, 0, 1.6].map(k => [k + 2.6, 1.2, y + F4 + 2.8, y + F4 + 0.85]), PALE, { ...PLAIN, round: true }); for (const k of [-2.45, 2.45]) pierced(xz(...east.sd(c + k, 0)), xz(...east.sd(c + k, 1.1)), 0.3, y + F4, y + F4 + 3.3, [[0.5, 0.7, y + F4 + 2.7, y + F4 + 0.85]], PALE, { ...PLAIN, round: true })
	m.quad(east.at(c - 2.8, 1.4, F4 + 3.3), east.at(c + 2.8, 1.4, F4 + 3.3), east.at(c + 2.4, 0, F4 + 4.7), east.at(c - 2.4, 0, F4 + 4.7), METAL, DIM); for (const f of [-1, 1]) m.tri(east.at(c + f * 2.8, 1.4, F4 + 3.3), east.at(c + f * 2.8, 0, F4 + 3.3), east.at(c + f * 2.4, 0, F4 + 4.7), SEAM, DIM); for (const k of [-1.6, 0, 1.6]) window(east, c + k, 1, F4 + 0.1, F4 + 2.5, { arched: true })
	for (const k of [4.1, 14.1]) window(east, k, 0.8, F4 + 0.7, F4 + 2.3, { arched: true }); balcony(east, 2.6, 5.4, 1.1, F4 + 0.1); east.put(3.9, 2.3, F2 + 0.1, F2 + 3.5, TRIM, CARVED, 0.05, false); window(east, 3.9, 1.5, F2 + 0.2, F2 + 3, { arched: true }); window(east, 3.9, 0.8, F1 + 0.6, F1 + 2.8, { arched: true }); window(east, 3.9, 0.8, F3 + 0.6, F3 + 2.6)
	{ const P = bay(east, 16.7, 0.1, 1.25, F1 - 0.1, F4, [[F1 + 0.9, F1 + 2.8], [F2 + 0.8, F2 + 2.9], [F3 + 0.7, F3 + 2.8, true]], 1.5); rail(P.filter(p => p[0] < 0.1).sort((p, q) => p[1] - q[1]), F4); window(east, 16.7, 1.5, F4 + 0.1, F4 + 2.7, { arched: true }) }
	gable(east, c)

	// ---------- the corner tower ----------
	const o = xz(...C), P = [...Array(8)].map((_, i) => { const a = (i + 0.5) * Math.PI / 4; return [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R] }), Q = P.map(p => xz(...p)), up = (a, b, d, col = TRIM) => block(grow(Q, d), y + a, y + b, col, PLAIN, METAL)
	turn(o, [[1.5, FOOT], [1.5, y + 3.2], [1.9, y + 3.4], [1.7, y + 3.6], [R * 0.97, y + F1 - 0.2]], PALE, CARVED, 16)
	block(Q, y + F1 - 0.25, y + L, PALE, ASHLAR, PAVE); for (const [a, b, d] of [[F1 - 0.3, F1, 0.15], [F3 - 0.55, F3 - 0.35, 0.12], [F4 - 0.5, F4 - 0.3, 0.12], [L - 0.3, L, 0.2], [E - 1.2, E - 1, 0.12], [E - 0.35, E, 0.45]]) up(a, b, d)
	P.forEach((p, i) => {
		const q = P[(i + 1) % 8], f = wall(p, q, C), M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], low = M[0] < 0 || M[1] < 0
		if (low) { window(f, f.l / 2, 0.95, F1 + 0.8, F1 + 3); window(f, f.l / 2, 0.95, F2 + 0.7, F2 + 3, { tile: true }); window(f, f.l / 2, 1.25, F3 + 0.6, F3 + 2.8); f.put(f.l / 2, 1.5, F4 - 1.25, F4 - 0.6, TILE, PLAIN, 0.06); if (i % 2) for (const k of [-0.42, 0.42]) window(f, f.l / 2 + k, 0.5, F4 + 0.8, F4 + 3, { arched: true }); else window(f, f.l / 2, 0.95, F4 + 0.8, F4 + 3.1) } else window(f, f.l / 2, 0.8, H + 0.2 > L - 2 ? L - 0.1 : H + 0.6, L, {})
		pierced(xz(...p), xz(...q), 0.35, y + L, y + E - 0.3, [[f.l / 2, f.l - 0.75, y + E - 1.25]], PALE, { ...PLAIN, round: true }); rail([p, q], L); frieze(f, 0.1, f.l - 0.1, E + 0.25); turn(xz(...p), [[0.26, y + L], [0.2, y + L + 0.3], [0.2, y + E - 2], [0.32, y + E - 1.7]], TRIM, PLAIN, 8)
	})
	flat(Q, y + E - 0.32, TRIM)
	{ const h = TOP - E; turn(o, [[R + 0.3, y + E], [R * 0.78, y + E + h * 0.2], [R * 0.7, y + E + h * 0.27], [R * 0.86, y + E + h * 0.42], [R * 0.84, y + E + h * 0.58], [R * 0.6, y + E + h * 0.78], [R * 0.25, y + E + h * 0.9], [0.08, y + TOP]], METAL, DIM, 24); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = [C[0] + Math.cos(a) * R * 0.8, C[1] + Math.sin(a) * R * 0.8]; turn(xz(...k), [[0.3, y + E + h * 0.4], [0.3, y + E + h * 0.55], [0.02, y + E + h * 0.68]], SEAM, DIM, 8) } m.strut(v(...C, TOP - 0.1), v(...C, TOP + 2.2), 0.05, TRIM) }

	// ---------- the neighbour on the avenue ----------
	const next = wall([0, D], [0, END], [5, D + 10]), G = next.l / 7
	for (let j = 0; j < 7; j++) {
		const k = (j + 0.5) * G, K = j === 3 ? [0] : [-0.8, 0.8]; for (const e of K) { window(next, k + e, 1.05, N1 + 0.6, N1 + 2.7); window(next, k + e, 1.05, N2 + 0.2, N2 + 2.6); window(next, k + e, 1.05, N3 + 0.3, N3 + 2.4) }
		if (!(j % 2)) balcony(next, k - 2, k + 2, 0.9, N2); next.put(k, 3, N2 + 3, N2 + 3.2, TRIM, PLAIN, 0.2)
		if (j === 3 || j === 4) { next.put(k, 2.4, 0, 3.7, TRIM, PLAIN, 0.06); next.put(k, 1.9, 0.1, 3.4, GLASS, LIT, 0.09); next.put(k, 1.9, 0.1, 2.6, WOOD, UNLIT, 0.12); for (const e of [-0.45, 0.45]) next.put(k + e, 0.55, 1, 2.3, GLASS, LIT, 0.15); next.put(k, 0.06, 0.1, 2.6, IRON, UNLIT, 0.16) } else shop(next, k, 2.8, 3.4)
		// the round dormer over it
		if (j) { const e = j * G; block(next.box(e - 0.75, e + 0.75, -0.6, 0.1), y + NH, y + NH + 0.9, NEXT, PLAIN, TRIM); const c0 = next.at(e, 0.14, NH + 0.9); for (let i = 0; i < 8; i++) { const g = i => next.at(e + Math.cos(i / 8 * Math.PI) * 0.75, 0.1, NH + 0.9 + Math.sin(i / 8 * Math.PI) * 0.75), b = i => next.at(e + Math.cos(i / 8 * Math.PI) * 0.75, -0.6, NH + 0.9 + Math.sin(i / 8 * Math.PI) * 0.75); m.tri(c0, g(i), g(i + 1), NEXT, PLAIN); m.quad(g(i), g(i + 1), b(i + 1), b(i), TRIM, { ...PLAIN, face: 1 }) } next.put(e, 0.6, NH + 0.5, NH + 1.2, GLASS, PANE, 0.18, false) }
	}
	for (const [a, b] of [[0.2, next.l]]) { block(next.box(a, b, -0.3, 0), y + NH, y + NH + 0.75, NEXT, PLAIN, TRIM) }

	// ---------- the other sides: plain rows ----------
	const plain = (P, i, floors) => { const p = P[i], q = P[(i + 1) % P.length], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], w = wall(p, q, [mid[0] + n[0], mid[1] + n[1]]), N = Math.max(1, Math.round((l - 0.8) / 3.1)); for (let j = 0; j < N; j++) for (const h of floors) window(w, 0.4 + (j + 0.5) * (l - 0.8) / N, 1, h, h + 2) }
	for (const i of [1, 2, 3]) plain(A, i, [1.5, F1 + 0.8, F2 + 0.8, F3 + 0.8, F4 + 0.7]); plain(A, 4, [NH + 1.6, F4 + 0.7].filter(h => h > F4)); for (const i of [1, 2, 3, 4]) plain(B, i, [1.5, N1 + 0.6, N2 + 0.5, N3 + 0.3])
	return m.mesh(oldStone(uNight, 0.5))
}

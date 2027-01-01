// The Museum Center on Neftchilar avenue (Hasan Majidov; built as the Lenin Museum, about 1960), from photos, panoramas and
// aerial imagery (looked at 2026-12-28, not copied or traced).
//
// A stone block 11 bays by 9 behind one great order: twelve free columns before the avenue front, columns half sunk in the
// walls on the other sides, an entablature with a toothed cornice, a rusticated foot with splayed steps, and a low dome on
// the round hall between two courts. OSM's outline is some 5 m too long: it runs from the leaning roof's edge on the west to
// the foot of the wall on the east. The size here is the roof's in aerial imagery, and the bays agree with it.
// Heights are scaled from a photo square to the front: 20.4 m to the parapet, good to a metre; the dome's top (26.5 m) to
// about two. Guesses: the courts' walls, the back's small windows, the lighting. Capitals are simplified.
import { plan } from './cityMosques.mjs?v=5'
import { frontKit, GLASS, PANE, DIM, LIT } from './frontKit.mjs?v=4'
import { stone, PAVE, ASHLAR, CARVED, RUSTIC, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=4'

const WALL = 0xcdb291, SHAFT = 0xdcc2a0, TRIM = 0xd8bd9a, FOOTING = 0xc0a486, STEPS = 0xb18e7e, WOOD = 0x5a3226, BAR = 0x5b4a3c, ROOF = 0xa39b8e, LEAD = 0xa9a89f, LAMP = 0xf2ecd8, DARK = 0x3a3a38

// s runs east-north-east along the avenue from the front's middle, d in from the line of the front columns
export function museumCenter(spec, proj, uNight, ground = null) {
	const pl = plan(spec, proj, ground), { xz, y, box } = pl, { m, flat, block, turn, v, wall, door, rail } = frontKit(pl, TRIM, WOOD)
	const { bays: [nx, nd, b], floor: F, order: [C, A, K, T], court: [c0, c1, e0, e1], dome: [dd, dr, d0, d1], r } = spec, FOOT = y - 3
	const S = nx * b / 2, D = nd * b, W = S - 0.1, G = b + 0.15, B = D - 0.1, inn = [0, D / 2]

	// ---------- the foot, the steps, the lamps ----------
	block(box(-S - 1.3, S + 1.3, -1.6, D + 1.3), FOOT, y + F - 0.22, FOOTING, RUSTIC, PAVE); block(box(-S - 1.45, S + 1.45, -1.75, D + 1.45), y + F - 0.22, y + F, TRIM, PLAIN, PAVE)
	const N = 10, w0 = spec.steps; for (let i = 0; i < N; i++) { const o = i * 0.36; block(box(-w0 - o * 1.3, w0 + o * 1.3, -2.1 - o, -1.5), FOOT, y + F - i * F / N, i % 2 ? STEPS : 0xa88474, PLAIN, STEPS) }
	for (const f of [-1, 1]) {
		const s = f * b * 4, d = -1; block(box(s - 0.55, s + 0.55, d - 0.55, d + 0.55), y + F, y + F + 1.1, TRIM, PLAIN, TRIM)
		const c = xz(s, d); turn(c, [[0.3, y + F + 1.1], [0.14, y + F + 1.5], [0.1, y + F + 4], [0.2, y + F + 4.1]], DARK, PLAIN, 8)
		for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI, R = i ? 0.75 : 0, h = i ? 4.6 : 5.5, x = c[0] + Math.cos(a) * R, z = c[1] + Math.sin(a) * R; m.strut([c[0], y + F + 4, c[1]], [x, y + F + h, z], 0.05, DARK); turn([x, z], [[0.02, y + F + h], [0.24, y + F + h + 0.2], [0.24, y + F + h + 0.4], [0.02, y + F + h + 0.62]], LAMP, LIT, 8) }
	}

	// ---------- the walls round the two courts ----------
	const Y = y + K - 0.4
	for (const q of [[-W, -c1, G, B], [c1, W, G, B], [-c1, c1, G, e0], [-c1, c1, e1, B], [-c0, c0, e0, e1]]) block(box(...q), FOOT, Y, WALL, ASHLAR, ROOF)
	for (const f of [-1, 1]) for (const [p, q, j] of [[[f * c0, e0], [f * c0, e1], [0, 22]], [[f * c1, e0], [f * c1, e1], [f * 30, 22]]]) { const w = wall(p, q, j); for (let k = 2.2; k < w.l - 1; k += 4) for (const [a, h] of [[F + 4, F + 6.6], [F + 8.8, F + 12]]) { w.put(k, 2, a - 0.15, h + 0.15, TRIM, PLAIN, 0.04); w.put(k, 1.7, a, h, GLASS, PANE, 0.07) } }

	// ---------- the order ----------
	const column = (s, d, n = 14, R = r) => {
		const c = xz(s, d), h0 = y + F, h1 = y + C, q = 1.45 * R / r; block(box(s - R * 1.35, s + R * 1.35, d - R * 1.35, d + R * 1.35), h0, h0 + 0.28, TRIM, PLAIN, TRIM)
		turn(c, [[R * 1.28, h0 + 0.28], [R * 1.3, h0 + 0.45], [R * 1.08, h0 + 0.62], [R, h0 + 0.75], [R * 0.99, h0 + 5], [R * 0.86, h1 - q - 0.1]], SHAFT, PLAIN, n); turn(c, [[R * 0.86, h1 - q - 0.1], [R * 0.98, h1 - q], [R * 0.88, h1 - q + 0.08]], TRIM, PLAIN, n)
		turn(c, [[R * 0.88, h1 - q + 0.08], [R * 1.12, h1 - q * 0.6], [R * 1.04, h1 - q * 0.55], [R * 1.4, h1 - 0.22]], TRIM, CARVED, n)
		for (const i of [-1, 1]) for (const j of [-1, 1]) turn(xz(s + i * R * 1.12, d + j * R * 1.12), [[0.05, h1 - 0.62], [0.2, h1 - 0.5], [0.2, h1 - 0.3], [0.1, h1 - 0.2]], TRIM, PLAIN, 6)
		block(box(s - R * 1.4, s + R * 1.4, d - R * 1.4, d + R * 1.4), h1 - 0.22, h1, TRIM, PLAIN, TRIM)
	}
	for (let i = 0; i <= nx; i++) { column(-S + i * b, 0, 18); column(-S + i * b, D, 12) }
	for (const f of [-1, 1]) for (let j = 1; j < nd; j++) column(f * S, j * b, 12)
	const front = wall([-W, G], [W, G], inn), back = wall([-W, B], [W, B], inn), west = wall([-W, G], [-W, B], inn), east = wall([W, G], [W, B], inn)
	for (let i = 1; i < nx; i++) { const k = W - S + i * b; block(front.box(k - 0.55, k + 0.55, -0.05, 0.28), y + F, y + C - 1.3, SHAFT, PLAIN, TRIM); block(front.box(k - 0.72, k + 0.72, -0.05, 0.42), y + C - 1.3, y + C, TRIM, CARVED, TRIM) }

	// ---------- the windows: square below, tall in the middle, round-headed above ----------
	const round = (w, k, wide, a, t, col, o, out) => { const R = wide / 2, h = t - R; w.put(k, wide, a, h, col, o, out); for (let i = 0; i < 10; i++) { const p = i / 10 * Math.PI, q = (i + 1) / 10 * Math.PI; m.tri(w.at(k, out, h), w.at(k + Math.cos(p) * R, out, h + Math.sin(p) * R), w.at(k + Math.cos(q) * R, out, h + Math.sin(q) * R), col, o) } }
	const pane = (w, k, wide, a, t) => { w.put(k, wide + 0.44, a - 0.16, t + 0.22, TRIM, PLAIN, 0.06); w.put(k, wide, a, t, GLASS, PANE, 0.1); for (const e of [-1, 1]) w.put(k + e * wide / 6, 0.09, a, t, BAR, UNLIT, 0.13); if (t - a > 2) w.put(k, wide, a + (t - a) * 0.7, a + (t - a) * 0.7 + 0.09, BAR, UNLIT, 0.13) }
	const arched = (w, k, a, t) => { round(w, k, 2.5, a - 0.2, t + 0.38, TRIM, PLAIN, 0.06); round(w, k, 1.8, a, t, GLASS, PANE, 0.1); for (const e of [-0.3, 0.3]) w.put(k + e, 0.09, a, t - 0.25, BAR, UNLIT, 0.13); w.put(k, 1.8, t - 0.95, t - 0.86, BAR, UNLIT, 0.13); block(w.box(k - 1.35, k + 1.35, 0, 0.22), y + a - 0.42, y + a - 0.2, TRIM, PLAIN, TRIM) }
	const bay = (w, k, low = true) => { if (low) pane(w, k, 1.6, F + 0.85, F + 2.55); pane(w, k, 1.75, F + 4.05, F + 6.7); arched(w, k, F + 8.75, F + 12.25) }
	for (let i = 0; i < nx; i++) {
		const k = W - S + (i + 0.5) * b, mid = Math.abs(i - (nx - 1) / 2)
		bay(front, k, mid > 1); if (mid <= 1) { door(front, k, 1.9, F, F + 2.85); block(front.box(k - 0.7, k + 0.7, 0, 0.2), y + F + 3.15, y + F + 3.85, TRIM, CARVED, TRIM) }
		// the back: the five middle bays have one tall window from the first floor to the arch, the door in the middle
		if (mid > 2) bay(back, k); else { round(back, k, 2.5, F + 3.7, F + 12.6, TRIM, PLAIN, 0.06); round(back, k, 1.8, F + 3.9, F + 12.25, GLASS, PANE, 0.1); for (const e of [-0.3, 0.3]) back.put(k + e, 0.09, F + 3.9, F + 12, BAR, UNLIT, 0.13); back.put(k, 1.8, F + 7.4, F + 8.3, TRIM, PLAIN, 0.14); if (mid) pane(back, k, 1.1, F + 0.7, F + 2.4); else door(back, k, 2, F, F + 3) }
	}
	for (const w of [west, east]) for (let j = 1; j < nd; j++) bay(w, (j + 0.5) * b - G)
	block(box(-2.6, 2.6, D + 1.2, D + 2.4), FOOT, y + F, FOOTING, PLAIN, PAVE); for (let i = 1; i < 6; i++) block(box(-2.6, 2.6, D + 2.4, D + 2.4 + i * 0.34), FOOT, y + F - i * F / 6, STEPS, PLAIN, STEPS)

	// ---------- the entablature, a frame round the roof: architrave, teeth, cornice, parapet ----------
	const frame = (o, h0, h1, col, st, top) => { const a = S + o, i = W - 1; for (const q of [[-a, a, -o, G], [-a, a, B - 1, D + o], [-a, -i, G, B - 1], [i, a, G, B - 1]]) block(box(...q), y + h0, y + h1, col, st, top) }
	frame(0.72, C, C + 0.75, TRIM, PLAIN, TRIM); frame(0.8, C + 0.75, A - 0.3, WALL, PLAIN, TRIM); frame(0.98, A - 0.3, A, TRIM, CARVED, TRIM); frame(1.05, A, A + 0.75, WALL, PLAIN, TRIM); frame(1.75, A + 0.75, K - 0.35, TRIM, CARVED, TRIM); frame(1.95, K - 0.35, K, TRIM, PLAIN, ROOF)
	{ const a = S + 0.7, z0 = -0.7, z1 = D + 0.7, t = 0.6; for (const q of [[-a, a, z0, z0 + t], [-a, a, z1 - t, z1], [-a, t - a, z0 + t, z1 - t], [a - t, a, z0 + t, z1 - t]]) block(box(...q), y + K, y + T, WALL, PLAIN, TRIM) }
	flat([[-S - 0.7, -0.7], [S + 0.7, -0.7], [S + 0.7, G], [-S - 0.7, G]].map(p => xz(...p)), y + C - 0.01, TRIM, LIT)
	const teeth = (p, q) => { const w = wall(p, q, inn), n = Math.round(w.l / 0.78); for (let i = 0; i < n; i++) { const k = (i + 0.5) * w.l / n; block(w.box(k - 0.2, k + 0.2, 0, 0.5), y + A + 0.12, y + A + 0.75, TRIM, PLAIN, TRIM) } }
	{ const a = S + 1.05, z0 = -1.05, z1 = D + 1.05; teeth([-a, z0], [a, z0]); teeth([-a, z1], [a, z1]); teeth([-a, z0], [-a, z1]); teeth([a, z0], [a, z1]) }

	// ---------- the roof: skylights, the round hall's dome with its glass eye ----------
	const lit = (s, d, a, c, h = 0.9) => { block(box(s - a, s + a, d - c, d + c), Y, Y + h * 0.5, TRIM, PLAIN, ROOF); const P = [[s - a, d - c], [s + a, d - c], [s + a, d + c], [s - a, d + c]], R = a > c ? [[s - a + c, d], [s + a - c, d]] : [[s, d - c + a], [s, d + c - a]], u = p => v(...p, K - 0.4 + h * 0.5), t = p => v(...p, K - 0.4 + h); const L = a > c ? [[0, 1, 1, 0], [2, 3, 0, 1]] : [[1, 2, 1, 0], [3, 0, 0, 1]]; for (const [i, j, g, e] of L) m.quad(u(P[i]), u(P[j]), t(R[g]), t(R[e]), LEAD, { ...PANE, face: 1 }); const Q = a > c ? [[1, 2, 1], [3, 0, 0]] : [[0, 1, 0], [2, 3, 1]]; for (const [i, j, g] of Q) m.tri(u(P[i]), u(P[j]), t(R[g]), LEAD, { ...PANE, face: 1 }) }
	for (const s of [-16, -5.5, 5.5, 16]) { lit(s, 7.4, 2.6, 0.9); lit(s, 11.8, 2.4, 1.3) } for (const s of [-13, 0, 13]) lit(s, D - 4.6, s ? 2.4 : 4, 1.1)
	for (const f of [-1, 1]) { for (const d of [18, 25.5]) lit(f * 21, d, 1, 2.4); for (const d of [9.5, D - 5]) turn(xz(f * 21.4, d), [[1.5, Y], [1.5, Y + 0.6], [0.9, Y + 1.1], [0.02, Y + 1.35]], LEAD, DIM, 12) }
	{ const c = xz(0, dd), h = d1 - d0, P = 9, p = i => { const a = i / P * Math.PI / 2; return [Math.cos(a) * dr, y + d0 + Math.sin(a) * h] }
		turn(c, [[dr + 0.35, Y], [dr + 0.35, y + d0 - 0.3], [dr + 0.55, y + d0 - 0.25], [dr + 0.55, y + d0], [dr, y + d0]], TRIM, PLAIN, 40); const prof = Array.from({ length: P + 1 }, (_, i) => p(i)); prof[P][0] = 0.02
		turn(c, prof.slice(0, 6), LEAD, DIM, 40); turn(c, prof.slice(5), 0xc3c6bd, PANE, 40)
		for (let i = 0; i < 20; i++) { const a = i / 10 * Math.PI; for (let j = 0; j < P - 1; j++) { const [r0, h0] = p(j), [r1, h1] = p(j + 1); m.strut([c[0] + Math.cos(a) * r0, h0, c[1] + Math.sin(a) * r0], [c[0] + Math.cos(a) * r1, h1, c[1] + Math.sin(a) * r1], 0.07, 0x8f8f88) } } }
	m.strut(v(0, 2, T), v(0, 2, T + 3), 0.05, IRON)
	return m.mesh(stone(uNight))
}

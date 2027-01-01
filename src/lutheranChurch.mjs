// The Lutheran Church of the Saviour (Adolf Eichler, 1896-99), from street panoramas, photos old and new and aerial imagery
// (looked at 2026-12-28, not copied or traced), on OSM's outline (way 285609946), which takes in the buttresses.
//
// A Gothic hall of pale limestone under one red tiled roof: six bays of lancets between buttresses, a frieze of small arches
// under the eaves, a pinnacle on each front corner. The tower stands before the gable: the door under a steep gable, a tall
// window, a balustrade, an eight-sided belfry with a gable on every side and a grey spire. A low wing fills each side of it.
// Heights are from an old photo taken square to the front, scaled by the hall's width, give or take two metres. Guesses:
// the apse (aerial imagery barely shows it), the back wall, the lighting. The court's railings and gate are not drawn.
import { plan, tools } from './cityMosques.mjs?v=6'
import { oldStone, STONE, PALE, TRIM, PAVE, ASHLAR, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const TILE = 0x86493c, SPIRE = 0x8d9698, GLASS = 0x35424a, WOOD = 0x40342c, IRON = 0x4a4e50
const PANE = { em: [0.6, 0.45, 0.24] }, DIM = { em: [0.05, 0.05, 0.05] }, ROOFING = { em: [0.05, 0.025, 0.015] }

// s runs from the street end into the church, d across it
export function lutheranChurch(spec, proj, uNight, ground = null) {
	const { xz, y, box } = plan(spec, proj, ground), { m, flat, block, turn, opening, framed } = tools(xz), FOOT = y - 2, I = [15, 0]
	const v = (s, d, h) => { const [x, z] = xz(s, d); return [x, y + h, z] }, { half: W, eave: E, ridge: R, gable: G, length: L, tower: T, storey: H, belfry: B, spire: Z } = spec
	const bars = (p, q, inn, k, w, y0, y1) => { opening(p, q, inn, k, 0.09, y0, y1 - 0.3, IRON, UNLIT, { out: 0.14, square: true }); for (let h = y0 + 1.1; h < y1 - w * 0.6; h += 1.1) opening(p, q, inn, k, w, h, h + 0.07, IRON, UNLIT, { out: 0.14, square: true }) }
	const lancet = (p, q, inn, k, w, y0, y1) => { opening(p, q, inn, k, w + 1, y0 - 0.35, y1 + 0.6, TRIM, PLAIN, { out: 0.04 }); framed(p, q, inn, k, w, y0, y1, PALE, GLASS, PANE); bars(p, q, inn, k, w, y0, y1) }
	const pinnacle = (s, d, h0, h1, r) => { const c = xz(s, d); turn(c, [[r, y + h0], [r, y + h0 + (h1 - h0) * 0.5], [r * 1.35, y + h0 + (h1 - h0) * 0.53], [r * 1.1, y + h0 + (h1 - h0) * 0.58], [0.02, y + h1]], PALE, PLAIN, 8) }

	// the hall and its gables, the tiled roof standing out over the eaves
	block(box(G, L, -W, W), FOOT, y + E, STONE, ASHLAR)
	for (const s of [G, L]) m.tri(v(s, -W, E), v(s, W, E), v(s, 0, R), STONE, { ...ASHLAR, uv: [[-W, E], [W, E], [0, R]] })
	const k = (R - E) / W, e = 0.45, S0 = G - 0.35, S1 = L + 0.35
	for (const f of [-1, 1]) {
		m.quad(v(S0, f * (W + e), E - e * k + 0.25), v(S1, f * (W + e), E - e * k + 0.25), v(S1, 0, R + 0.25), v(S0, 0, R + 0.25), TILE, { ...ROOFING, face: 1 }); m.quad(v(S0, f * (W + e), E - e * k), v(S1, f * (W + e), E - e * k), v(S1, 0, R), v(S0, 0, R), WOOD, { face: -1 })
		m.quad(v(S0, f * (W + e), E - e * k), v(S1, f * (W + e), E - e * k), v(S1, f * (W + e), E - e * k + 0.25), v(S0, f * (W + e), E - e * k + 0.25), TILE, ROOFING); for (const s of [S0, S1]) m.quad(v(s, f * (W + e), E - e * k), v(s, 0, R), v(s, 0, R + 0.25), v(s, f * (W + e), E - e * k + 0.25), PALE, PLAIN)
		// bays: a lancet, a buttress in two steps, the frieze
		const n = spec.bays, b = (L - G) / n, p = [G, f * W], q = [L, f * W]
		for (let i = 0; i < n; i++) lancet(p, q, I, (i + 0.5) * b, 1.45, y + 2.6, y + 8)
		for (let i = 0; i <= n; i++) { const s = G + Math.min(Math.max(i * b, 0.45), L - G - 0.45); block(box(s - 0.45, s + 0.45, f * (W - 0.1), f * (W + 0.95)), FOOT, y + 4.6, STONE, ASHLAR, TRIM); block(box(s - 0.4, s + 0.4, f * (W - 0.1), f * (W + 0.55)), y + 4.6, y + 9.4, STONE, ASHLAR, TRIM) }
		for (let i = 0, c = Math.round((L - G) / 0.75); i < c; i++) opening(p, q, I, (i + 0.5) * (L - G) / c, 0.5, y + E - 1.25, y + E - 0.45, TRIM, PLAIN, { out: 0.05 })
		opening(p, q, I, (L - G) / 2, L - G, y + 0, y + 0.8, TRIM, PLAIN, { out: 0.12, square: true })
		// small dormers
		for (let i = 0; i < 3; i++) { const s = G + (L - G) * (i + 0.8) / 3.4, d = W * 0.5, h = R - d * k + 0.25, o = [v(s - 0.6, f * (d + 0.9), h - 0.9 * k), v(s + 0.6, f * (d + 0.9), h - 0.9 * k), v(s, f * (d + 0.9), h + 0.75)], t = v(s, f * (d - 0.95), h + 0.75); m.tri(...o, WOOD, UNLIT); m.quad(o[0], o[2], t, v(s - 0.6, f * d, h), TILE, { ...ROOFING, face: 1 }); m.quad(o[1], o[2], t, v(s + 0.6, f * d, h), TILE, { ...ROOFING, face: 1 }) }
		block(box(G - 0.3, G + 0.7, f * W - 0.5, f * W + 0.5), y + E - 1, y + E + 1.2, PALE, ASHLAR); pinnacle(G + 0.2, f * W, E + 1.2, E + 4.6, 0.42); pinnacle(L - 0.2, f * W, E, E + 2.6, 0.34)
		// the wing beside the tower, its roof leaning on the gable
		const w0 = spec.wing, i0 = f * 2.9, i1 = f * (W - 0.15); block(box(w0, G, i0, i1), FOOT, y + 8.8, STONE, ASHLAR); m.quad(v(w0 - 0.25, i0, 8.75), v(w0 - 0.25, i1 + f * 0.25, 8.75), v(G, i1 + f * 0.25, 10.4), v(G, i0, 10.4), TILE, { ...ROOFING, face: 1 }); m.tri(v(w0, i1, 8.8), v(G, i1, 8.8), v(G, i1, 10.4), STONE, PLAIN)
		const a = [w0, i0], c = [w0, i1], mid = (W - 0.15 - 2.9) / 2 + 0.35
		for (const t of [-0.55, 0.55]) framed(a, c, I, mid + t, 0.6, y + 6, y + 7.7, TRIM, GLASS, PANE); framed(a, c, I, mid, 1.3, y + 1, y + 4.8, TRIM, STONE, ASHLAR); block(box(w0 - 0.5, w0 + 0.4, f * (W - 0.7), f * (W + 0.35)), FOOT, y + 7.6, STONE, ASHLAR, TRIM)
		lancet([w0, i1], [G, i1], I, (G - w0) / 2, 1.1, y + 2.6, y + 7)
	}
	// a five-sided apse, low, at the far end
	{ const A = [[L - 0.1, -3.6], [L + 1.7, -3.6], [L + 3.4, -1.7], [L + 3.4, 1.7], [L + 1.7, 3.6], [L - 0.1, 3.6]]; block(A.map(p => xz(...p)), FOOT, y + 7.6, STONE, ASHLAR); for (let i = 0; i < 5; i++) m.tri(v(...A[i], 7.6), v(...A[i + 1], 7.6), v(L, 0, 10.6), TILE, { ...ROOFING, face: 1 }) }

	// ---------- the tower: middle at s = T[0], half as wide as T[1] ----------
	const [c, t] = T, F = c - t, faces = [[[F, -t], [F, t]], [[c - t, -t], [c + t, -t]], [[c - t, t], [c + t, t]], [[c + t, -t], [c + t, t]]], C = [c, 0]
	block(box(c - t, c + t, -t, t), FOOT, y + H, STONE, ASHLAR)
	for (const i of [-1, 1]) for (const j of [-1, 1]) for (const [w, o, h] of [[0.75, 1.15, 9], [0.65, 0.75, 15.5], [0.55, 0.4, H - 1]]) { const s = c + i * t, d = j * t; block(box(s - i * w * 1.6, s + i * o, d - j * w * 0.9, d + j * 0.12), h === 9 ? FOOT : y + 8.9, y + h, STONE, ASHLAR, TRIM); block(box(s - i * w * 0.9, s + i * 0.12, d - j * w * 1.6, d + j * o), h === 9 ? FOOT : y + 8.9, y + h, STONE, ASHLAR, TRIM) }
	for (const h of [10.2, H - 0.5]) block(box(c - t - 0.2, c + t + 0.2, -t - 0.2, t + 0.2), y + h, y + h + 0.35, TRIM, PLAIN)
	faces.forEach(([p, q], i) => { if (i < 3) lancet(p, q, C, t, 2, y + 11.8, y + 18) })
	// the balustrade: a pierced rail between corner posts
	const N = t + 0.35; block(box(c - N, c + N, -N, N), y + H - 0.15, y + H + 0.25, TRIM, PLAIN, PAVE)
	for (const [p, q] of [[[c - N, -N], [c - N, N]], [[c + N, -N], [c + N, N]], [[c - N, -N], [c + N, -N]], [[c - N, N], [c + N, N]]]) { opening(p, q, C, N, N * 2, y + H + 0.25, y + H + 1.75, PALE, PLAIN, { out: 0, square: true }); for (let i = 0; i < 9; i++) opening(p, q, C, (i + 0.5) * N * 2 / 9, 0.38, y + H + 0.45, y + H + 1.45, WOOD, UNLIT, { out: 0.04 }) }
	for (const i of [-1, 1]) for (const j of [-1, 1]) { block(box(c + i * N - 0.42, c + i * N + 0.42, j * N - 0.42, j * N + 0.42), y + H, y + H + 1.9, PALE, ASHLAR); pinnacle(c + i * N, j * N, H + 1.9, H + 3.6, 0.4) }
	// the belfry, its gables and pinnacles
	const r = t * 1.04, oct = (q, o = 0) => { const g = (q + 0.5) * Math.PI / 4; return [c + Math.cos(g) * (r + o), Math.sin(g) * (r + o)] }
	block(Array.from({ length: 8 }, (_, i) => xz(...oct(i))), y + H, y + B, STONE, ASHLAR)
	for (let i = 0; i < 8; i++) {
		const p = oct(i), q = oct(i + 1), l = Math.hypot(p[0] - q[0], p[1] - q[1]), M = oct(i, 0.12), Q = oct(i + 1, 0.12), mid = [(M[0] + Q[0]) / 2, (M[1] + Q[1]) / 2]
		framed(p, q, C, l / 2, i % 2 ? 1.35 : 0.85, y + H + 1.9, y + B - 1.1, TRIM, WOOD, UNLIT)
		m.tri(v(...M, B - 0.7), v(...Q, B - 0.7), v(...mid, B + 2.4), PALE, PLAIN); for (const o of [M, Q]) m.tri(v(...o, B - 0.7), v(...mid, B + 2.4), v(c, 0, B + 2.4), SPIRE, { ...DIM, face: 1 })
		const [s, d] = oct(i, 0.1); block(box(s - 0.24, s + 0.24, d - 0.24, d + 0.24), y + H + 1, y + B - 0.4, PALE, ASHLAR); pinnacle(s, d, B - 0.4, B + 2, 0.3); m.strut(v(...mid, B + 2.3), v(...mid, B + 3), 0.09, TRIM)
	}
	for (let i = 0; i < 8; i++) { const f = 0.93, P = o => [c + (oct(i + o)[0] - c) * f, oct(i + o)[1] * f], n = o => [c + (oct(i + o)[0] - c) * 0.06, oct(i + o)[1] * 0.06]; m.quad(v(...P(0), B), v(...P(1), B), v(...n(1), Z), v(...n(0), Z), SPIRE, DIM) }
	const o = xz(c, 0); turn(o, [[0.18, y + Z - 0.1], [0.5, y + Z + 0.15], [0.5, y + Z + 0.4], [0.1, y + Z + 0.7]], IRON, UNLIT, 10); m.strut(v(c, 0, Z + 0.6), v(c, 0, Z + 2.8), 0.07, 0xc9a24a, PLAIN); m.strut(v(c, -0.55, Z + 2), v(c, 0.55, Z + 2), 0.07, 0xc9a24a, PLAIN)

	// the door: a gabled porch, small gabled piers beside it, steps
	const D = F - 1.1, g = 2.3; block(box(D, F, -g, g), FOOT, y + 5.4, STONE, ASHLAR); m.tri(v(D, -g - 0.15, 5.3), v(D, g + 0.15, 5.3), v(D, 0, 9.6), PALE, PLAIN); for (const f of [-1, 1]) m.quad(v(D - 0.1, f * (g + 0.2), 5.2), v(F, f * (g + 0.2), 5.2), v(F, 0, 9.75), v(D - 0.1, 0, 9.75), TRIM, { ...PLAIN, face: 1 })
	for (const [w, h, col, u, out] of [[3.6, 6.2, TRIM, CARVED, 0.04], [3.1, 5.8, PALE, PLAIN, 0.07], [2.5, 5.3, WOOD, UNLIT, 0.1]]) opening([D, -g], [D, g], C, g, w, y + 0.5, y + h, col, u, { out }); opening([D, -g], [D, g], C, g, 0.08, y + 0.5, y + 3.6, IRON, UNLIT, { out: 0.13, square: true }); opening([D, -g], [D, g], C, g, 2.4, y + 3.6, y + 3.72, IRON, UNLIT, { out: 0.13, square: true })
	opening([D, -g], [D, g], C, g, 0.7, y + 6.9, y + 8, TRIM, CARVED, { out: 0.05 }); m.strut(v(D, 0, 9.6), v(D, 0, 11), 0.09, TRIM, PLAIN); m.strut(v(D, -0.35, 10.6), v(D, 0.35, 10.6), 0.08, TRIM, PLAIN)
	for (const f of [-1, 1]) { block(box(D - 0.1, D + 0.8, f * g, f * (g + 0.85)), FOOT, y + 5, STONE, ASHLAR); pinnacle(D + 0.35, f * (g + 0.42), 5, 7, 0.45) }
	for (let i = 0; i < 4; i++) block(box(D - 0.5 - i * 0.38, D + 0.1, -1.9 - i * 0.25, 1.9 + i * 0.25), FOOT, y + 0.48 - i * 0.13, TRIM, PLAIN, PAVE)
	return m.mesh(oldStone(uNight, 0.5))
}

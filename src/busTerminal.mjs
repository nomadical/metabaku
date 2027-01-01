// Baku International Bus Terminal (2009), from street panoramas of the highway side (July 2022), photos of the front and
// aerial imagery (looked at 2026-12-28, not copied or traced), on OSM's deck, drums and halls.
//
// A long shopping podium in grey panels with a yellow stripe. On its highway half lies a deck that runs out over the front
// doors. Six blue drums with round ends cross the deck, three and three, each between two white lattice masts with stays;
// glazed galleries join them. In the gap stands a glass-vaulted hall with four pairs of steel chimneys, and a cream canopy
// over the bridge to the highway. The podium's other half is a roof terrace with stair houses.
// Heights are from the panoramas, give or take two metres. Guesses: the podium's height (it hides behind the bus stands),
// its far end by the hotel, the stays' exact ends. The lettering on the front is not drawn.
import { Mesher, material } from './stadiumMall.mjs?v=19'

const PANEL = 0xc4c8cb, PALE = 0xdcdedd, YELLOW = 0xdfae2a, BLUE = 0x44597c, NAVY = 0x35466a, GREEN = 0x5d7b76, SHOP = 0x3c4a50, PAVE = 0xa9a8a2, ROOF = 0x9c9f9e, STEEL = 0xe4e6e4, PIPE = 0xaab2b6, CREAM = 0xd9c59a, DARK = 0x3a3f42
const COOL = [0.08, 0.09, 0.1], SEA = [0.05, 0.1, 0.24], SHOPLIT = [0.5, 0.42, 0.27], HALL = [0.3, 0.34, 0.28]
const FOOT = -4

// spec.at: the deck's north corner; spec.turn: the bearing of its long side. s runs along it, t from it to the highway
export function busTerminal(spec, proj, uNight) {
	const m = new Mesher(), [ox, oz] = proj(...spec.at), a = spec.turn * Math.PI / 180, u = [Math.sin(a), -Math.cos(a)], v = [-Math.cos(a), -Math.sin(a)]
	const { length: L, width: W, deck, terrace, drums, drum, hall, bridge, front, end } = spec
	const at = (s, t, y) => [ox + u[0] * s + v[0] * t, y, oz + u[1] * s + v[1] * t], xz = (s, t) => { const p = at(s, t, 0); return [p[0], p[2]] }
	const box = (s0, s1, t0, t1, y0, y1, col, o = { em: COOL }, top = col) => m.prism([xz(s0, t0), xz(s1, t0), xz(s1, t1), xz(s0, t1)], y0, y1, col, o, top)
	const flat = (s0, s1, t0, t1, y, col, face = 1, o = {}) => m.quad(at(s0, t0, y), at(s1, t0, y), at(s1, t1, y), at(s0, t1, y), col, { face, ...o })
	// a thin square bar between two points [s, t, y]
	const bar = (p, q, r, col = STEEL, em = COOL) => {
		const A = at(...p), B = at(...q), d = B.map((x, i) => x - A[i]), l = Math.hypot(...d), n = Math.abs(d[1]) > 0.9 * l ? [1, 0, 0] : [0, 1, 0]
		const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], k = x => { const h = Math.hypot(...x); return x.map(e => e / h * r) }, e = k(c(d, n)), f = k(c(d, e))
		const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => e.map((x, w) => x * i + f[w] * j)), add = (X, Y) => X.map((x, i) => x + Y[i])
		for (let i = 0; i < 4; i++) m.quad(add(A, C[i]), add(A, C[(i + 1) % 4]), add(B, C[(i + 1) % 4]), add(B, C[i]), col, { em })
	}
	// a storey of shop glass, the yellow stripe and grey panels along a wall from [s, t] to [s, t], facing out by [i, j]
	const shopfront = ([s0, t0], [s1, t1], [i, j]) => {
		const l = Math.hypot(s1 - s0, t1 - t0), P = (k, o, y) => at(s0 + (s1 - s0) * k / l + i * o, t0 + (t1 - t0) * k / l + j * o, y), strip = (k0, k1, o, y0, y1, col, x = {}) => m.quad(P(k0, o, y0), P(k1, o, y0), P(k1, o, y1), P(k0, o, y1), col, x)
		strip(0, l, 0.06, 0, 3.1, SHOP, { k: 8, uv: [[0, 0], [l, 0], [l, 3.1], [0, 3.1]], em: SHOPLIT }); strip(0, l, 0.3, 3.3, 4.2, YELLOW, { em: [0.3, 0.22, 0.05] })
		for (let k = 0; k <= l; k += 6) strip(Math.max(0, k - 0.35), Math.min(l, k + 0.35), 0.25, FOOT, 3.2, PANEL, { em: COOL })
		for (let k = 6; k < l; k += 6) strip(k - 0.03, k + 0.03, 0.05, 4.2, terrace, ROOF)
	}
	const rail = (p, q, y) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 3); for (const h of [0.6, 1.1]) bar([...p, y + h], [...q, y + h], 0.04); for (let i = 0; i <= n; i++) { const s = p[0] + (q[0] - p[0]) * i / n, t = p[1] + (q[1] - p[1]) * i / n; bar([s, t, y], [s, t, y + 1.1], 0.05) } }

	// the podium: the terrace side and what stands under the deck
	const T = -spec.side
	box(front, end, T, W - 3, FOOT, terrace, PANEL, { em: COOL }, PAVE)
	box(front, end, T, T + 0.4, terrace, terrace + 0.9, PALE); box(front, front + 0.4, T, 0, terrace, terrace + 0.9, PALE); box(end - 0.4, end, T, 0, terrace, terrace + 0.9, PALE)
	shopfront([front, T], [front, W - 3], [-1, 0]); shopfront([front, T], [end, T], [0, -1])
	for (const s of spec.houses) { box(s - 7.5, s + 7.5, T + 15, T + 24, terrace, terrace + 3.2, PALE, { em: COOL }, ROOF); m.quad(...[[s - 6.5, 0.4], [s + 6.5, 0.4], [s + 6.5, 2.6], [s - 6.5, 2.6]].map(([q, y]) => at(q, T + 14.95, terrace + y)), SHOP, { em: SHOPLIT }) }

	// the deck, open under its front, and the bridge to the highway
	const slab = (s0, s1, t0, t1, d) => { box(s0, s1, t0, t1, deck - d, deck, PALE, { em: [0.14, 0.15, 0.16] }, PAVE); flat(s0, s1, t0, t1, deck - d, DARK, -1) }
	slab(0, L, 0, W, 2.4); slab(bridge[0], bridge[1], W, bridge[2], 1.6)
	for (let s = 2; s < front; s += 3.4) bar([s, 0.5, deck - 2.6], [s, W - 0.5, deck - 2.6], 0.14, STEEL, [0, 0, 0]); for (let t = 3; t < W; t += 5) bar([0.5, t, deck - 2.75], [front, t, deck - 2.75], 0.14, STEEL, [0, 0, 0])
	for (const t of [8, W / 2, W - 8]) box(front - 7.6, front - 6.4, t - 0.6, t + 0.6, FOOT, deck - 2.4, PANEL)
	for (let s = front + 8; s < L; s += 14) box(s - 0.5, s + 0.5, W - 1.6, W - 0.6, FOOT, deck - 2.4, PANEL)
	for (const s of [bridge[0] + 2, (bridge[0] + bridge[1]) / 2, bridge[1] - 2]) box(s - 0.5, s + 0.5, bridge[2] - 4, bridge[2] - 3, FOOT, deck - 1.6, PANEL)
	rail([0.3, 0.3], [0.3, W - 0.3], deck); rail([0.3, W - 0.3], [bridge[0], W - 0.3], deck); rail([bridge[1], W - 0.3], [L, W - 0.3], deck); rail([0.3, 0.3], [L, 0.3], deck)
	for (const s of [bridge[0] + 0.3, bridge[1] - 0.3]) rail([s, W], [s, bridge[2]], deck)

	// the drums: straight sides, round ends, across the middle of the deck
	const [half, R, high] = drum, mid = spec.middle, top = deck + high
	const outline = (s, r, N = 14) => [1, -1].flatMap(d => Array.from({ length: N + 1 }, (_, i) => { const q = i / N * Math.PI; return [s + Math.cos(q) * r * d, mid + d * (half - R) + Math.sin(q) * r * d] }))
	const mast = (s, d) => {
		const t = mid + d * (half + 1.5), h = deck + spec.mast, w = 1.05, c = [[s - w, t - 0.6], [s + w, t - 0.6], [s + w, t + 0.6], [s - w, t + 0.6]], n = 8, y = k => deck + (h - deck) * k / n
		for (const [q, r] of c) bar([q, r, deck], [q, r, h], 0.11)
		for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const A = c[i], B = c[(i + 1) % 4]; bar([...A, y(k + 1)], [...B, y(k + 1)], 0.07); bar([...A, y(k)], [...B, y(k + 1)], 0.06) }
		for (const e of [-1, 1]) { bar([s + e * w, t, h], [s + e * 1.9, t, h + 0.5], 0.12); for (const q of [13, 17]) bar([s + e * w, t, h - 0.2], [s + e * q, t + d * 1.2, deck], 0.045, 0xb9bec0); bar([s, t, h - 1.4], [s + e * 3.2, mid + d * (half - 4.5), top], 0.09) }
	}
	for (const s of drums) {
		const P = outline(s, R), xs = P.map(p => xz(...p)); m.wall(xs, deck, top, BLUE, { em: SEA }, true)
		for (const y of [0.25, 0.5, 0.75]) m.wall(outline(s, R + 0.03).map(p => xz(...p)), deck + high * y, deck + high * y + 0.08, NAVY, {}, true)
		m.cap(xs, top - 0.7, ROOF); m.wall(outline(s, R - 0.35).map(p => xz(...p)), top - 0.7, top, NAVY, {}, true)
		const I = outline(s, R - 0.35), n = P.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(at(...P[i], top), at(...P[j], top), at(...I[j], top), at(...I[i], top), PALE, { face: 1, em: SEA }) }
		for (const d of [-1, 1]) mast(s, d)
	}

	// the galleries between the drums: green glass under a pale fascia, a skylight on the roof
	const g = deck + spec.gallery
	for (let i = 0; i < drums.length; i++) if (i % 3 < 2) {
		const s0 = drums[i] + R - 1, s1 = drums[i + 1] - R + 1, t0 = mid - half + 5, t1 = mid + half - 5, c = (s0 + s1) / 2, l = s1 - s0
		for (const [t, d] of [[t0, -1], [t1, 1]]) {
			m.quad(at(s0, t, deck), at(s1, t, deck), at(s1, t, g - 2.8), at(s0, t, g - 2.8), GREEN, { k: 8, uv: [[0, 0], [l, 0], [l, 6], [0, 6]], em: HALL })
			m.quad(at(s0, t + d * 1.6, g - 2.8), at(s1, t + d * 1.6, g - 2.8), at(s1, t + d * 0.4, g), at(s0, t + d * 0.4, g), PALE, { em: [0.14, 0.15, 0.16] }); flat(s0, s1, Math.min(t, t + d * 1.6), Math.max(t, t + d * 1.6), g - 2.8, PALE, -1)
			for (const e of [-1, 1]) bar([c + e * (l / 2 - 0.5), t + d * 1.2, g - 1], [c + e * (l / 2 - 6), t + d * 4.5, deck], 0.2)
			for (const [q0, q1, y0, y1] of [[-2, -1.75, 0, 2.8], [1.75, 2, 0, 2.8], [-2, 2, 2.6, 2.85]]) box(c + q0, c + q1, Math.min(t, t + d * 0.9), Math.max(t, t + d * 0.9), deck + y0, deck + y1, STEEL)
		}
		flat(s0, s1, t0 - 0.4, t1 + 0.4, g, PALE); box(c - 8, c + 8, mid - 8, mid + 8, g, g + 1.6, PALE, { em: COOL }, ROOF)
		m.quad(at(c - 6.5, mid - 6.5, g + 1.65), at(c + 6.5, mid - 6.5, g + 1.65), at(c + 6.5, mid + 6.5, g + 1.65), at(c - 6.5, mid + 6.5, g + 1.65), GREEN, { face: 1, k: 8, uv: [[0, 0], [13, 0], [13, 13], [0, 13]], em: HALL })
	}

	// the hall: glass walls under a glass vault that spans it from side to side, its ribs; the chimneys
	const [h0, h1, k0, k1] = hall, e = deck + 7.5, c = deck + 11.5, N = 12, arch = i => { const x = i / N * 2 - 1; return [k0 + (k1 - k0) * i / N, e + (c - e) * (1 - x * x)] }
	for (const t of [k0, k1]) m.quad(at(h0, t, deck), at(h1, t, deck), at(h1, t, e), at(h0, t, e), GREEN, { k: 8, uv: [[0, 0], [h1 - h0, 0], [h1 - h0, 7.5], [0, 7.5]], em: HALL })
	for (let i = 0; i < N; i++) {
		const [t, y] = arch(i), [r, z] = arch(i + 1)
		m.quad(at(h0, t, y), at(h1, t, y), at(h1, r, z), at(h0, r, z), 0x6f97a8, { face: 1, k: 8, uv: [[0, t], [h1 - h0, t], [h1 - h0, r], [0, r]], em: [0.12, 0.15, 0.14] })
		for (const s of [h0, h1]) m.quad(at(s, t, deck), at(s, r, deck), at(s, r, z), at(s, t, y), GREEN, { em: HALL })
		for (let s = h0; s <= h1 + 0.1; s += (h1 - h0) / 6) bar([s, t, y + 0.1], [s, r, z + 0.1], 0.16)
	}
	for (const s of [h0 + 3, h1 - 3]) for (const t of [k0 + 5, k1 - 5]) for (const q of [-1.6, 1.6]) {
		const y1 = deck + spec.chimney; m.strut(at(s + q, t, deck + 6), at(s + q, t, y1), 1, PIPE, { em: COOL }); m.cap(Array.from({ length: 8 }, (_, i) => xz(s + q + Math.cos(i / 4 * Math.PI), t + Math.sin(i / 4 * Math.PI))), y1 - 0.4, DARK)
		for (let y = deck + 10; y < y1; y += 4) m.strut(at(s + q, t, y), at(s + q, t, y + 0.12), 1.06, 0x8b9499)
	}
	// the cream canopy, curving down from the hall to the kerb on slanting legs
	const K = 8, curve = i => { const x = i / K; return [k1 - 1 + (bridge[2] - 8 - k1) * x, deck + 8.2 - 4.4 * x * x] }
	for (let i = 0; i < K; i++) { const [t, y] = curve(i), [r, z] = curve(i + 1); for (const [d, f] of [[0, 1], [-0.25, -1]]) m.quad(at(h0 + 1, t, y + d), at(h1 - 1, t, y + d), at(h1 - 1, r, z + d), at(h0 + 1, r, z + d), CREAM, { face: f, em: f > 0 ? COOL : [0.4, 0.33, 0.2] }) }
	for (let i = 0; i <= 4; i++) { const s = h0 + 2 + (h1 - h0 - 4) * i / 4, [t, y] = curve(5); bar([s, t, deck], [s, t, y - 0.2], 0.16) }
	return m.mesh(material(uNight))
}

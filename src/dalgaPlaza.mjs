// Dalğa Plaza, the office building on Neftçilər avenue, from street panoramas of the avenue front and both ends and
// aerial imagery (looked at 2026-12-27, not copied or traced) on OSM's outline.
//
// A dark glass block on a stone base with arches. Before it a row of seven white columns, three, one and three, under
// a long cornice; the bay behind the middle one is the way in. Above the cornice the glass steps back twice, the top
// floor behind red posts under a flat white roof that rises to an arch in the middle. A stone shaft with small windows
// runs up both ends and over the roof; the south one has balconies.
// Heights are from the panoramas, give or take two metres. The back, towards the sea, is a guess: plain glass.
import * as THREE from 'three'
import { Mesher, material } from './stadiumMall.mjs?v=17'

const GLASS = 0x3a4d50, STONE = 0xd3cdbf, WHITE = 0xdedace, SHAFT = 0xcdc8bd, ROOF = 0xb5b1a8, RED = 0x74333a, WINDOW = 0x232c35, GREEN = 0x2f5a34, DOOR = 0x3a4247
const FOOT = -4, GLOW = [0.05, 0.045, 0.035]

export function dalgaPlaza(spec, proj, uNight) {
	const [A, B, C] = spec.ring.slice(0, 3).map(([lon, lat]) => proj(lon, lat)), m = new Mesher(), { base, cornice, shoulder, tier, roof, crown, shaft } = spec
	// s along the avenue front from its north end, n in from it
	const L = Math.hypot(B[0] - A[0], B[1] - A[1]), D = Math.hypot(C[0] - B[0], C[1] - B[1]), a = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], b = [(C[0] - B[0]) / D, (C[1] - B[1]) / D]
	const at = (s, n, y) => [A[0] + a[0] * s + b[0] * n, y, A[1] + a[1] * s + b[1] * n], xz = (s, n) => { const q = at(s, n, 0); return [q[0], q[2]] }
	const box = (s0, s1, n0, n1, y0, y1, col, o = {}, top = col) => m.prism([[s0, n0], [s1, n0], [s1, n1], [s0, n1]].map(p => xz(...p)), y0, y1, col, o, top)
	// an upright panel on the avenue side, a flat one across an end
	const front = (s0, s1, y0, y1, n, col, o = {}) => m.quad(at(s0, n, y0), at(s1, n, y0), at(s1, n, y1), at(s0, n, y1), col, { uv: [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], ...o })
	const end = (s, n0, n1, y0, y1, col, o = {}) => m.quad(at(s, n0, y0), at(s, n1, y0), at(s, n1, y1), at(s, n0, y1), col, { uv: [[n0, y0], [n1, y0], [n1, y1], [n0, y1]], ...o })
	const mid = L / 2, col = Array.from({ length: 7 }, (_, i) => mid + (i - 3) * spec.pitch), G = { k: 8 }

	// base, glass block, the cornice round its shoulders
	box(0, L, 0, D, FOOT, base, STONE, { em: GLOW }); box(0.6, L - 0.6, 1.4, D - 0.4, base, shoulder - 0.6, GLASS, G, ROOF)
	box(0.2, L - 0.2, 1, D - 0.1, shoulder - 0.6, shoulder, WHITE, { em: GLOW }, ROOF)

	// arches in the base, two each side; the way in between them, under a glass canopy
	for (const k of [0, 1, 4, 5]) {
		const c = (col[k] + col[k + 1]) / 2, r = 1.7, N = 10, y = 1.7
		front(c - r, c + r, 0.2, y, -0.95, WINDOW, { em: [0.3, 0.24, 0.15] })
		for (let i = 0; i < N; i++) { const p = j => at(c + Math.cos(j / N * Math.PI) * r, -0.95, y + Math.sin(j / N * Math.PI) * r); m.tri(at(c, -0.95, y), p(i), p(i + 1), WINDOW, { em: [0.3, 0.24, 0.15] }) }
	}
	front(col[2] + 1.2, col[4] - 1.2, 0, base, -0.03, DOOR, { k: 8 }); front(col[3] - 4, col[3] - 1.4, 0, 2.7, -0.08, WINDOW, { em: [0.55, 0.45, 0.3] }); front(col[3] + 1.4, col[3] + 4, 0, 2.7, -0.08, WINDOW, { em: [0.55, 0.45, 0.3] })
	for (const [s0, s1] of [[col[2] + 1.3, col[3] - 1.1], [col[3] + 1.1, col[4] - 1.3]]) box(s0, s1, -4, -0.1, 3.1, 3.25, 0x9fb0ae)

	// plinths, columns, the entablature with a break over each column, rails between the columns
	for (const [i, j] of [[0, 2], [3, 3], [4, 6]]) box(col[i] - 1.2, col[j] + 1.2, -0.9, 0.2, FOOT, base + 0.4, STONE, { em: GLOW })
	const tube = (s, r0, r1, y0, y1) => { for (let i = 0; i < 12; i++) { const q = (j, r, y) => at(s + Math.cos(j / 6 * Math.PI) * r, Math.sin(j / 6 * Math.PI) * r, y); m.quad(q(i, r0, y0), q(i + 1, r0, y0), q(i + 1, r1, y1), q(i, r1, y1), WHITE, { em: GLOW }) } }
	const cap = cornice - 4.4
	for (const s of col) {
		box(s - 1, s + 1, -0.95, 0.95, base, base + 1.3, WHITE); tube(s, 0.78, 0.64, base + 1.3, cap - 0.6); tube(s, 0.68, 0.98, cap - 0.6, cap)
		box(s - 0.95, s + 0.95, -0.95, 0.95, cap, cap + 0.35, WHITE); box(s - 0.6, s + 0.6, -0.75, 1.4, cap + 1.6, cornice - 1.2, WHITE)
	}
	const s0 = col[0] - 1.4, s1 = col[6] + 1.4
	box(s0, s1, -0.9, 1.4, cap + 0.35, cap + 1.6, WHITE, { em: GLOW }); box(s0 - 0.3, s1 + 0.3, -1.3, 1.4, cornice - 1.2, cornice, WHITE, { em: GLOW })
	for (const k of [0, 1, 4, 5]) {
		const u0 = col[k] + 1, u1 = col[k + 1] - 1
		box(u0, u1, -0.6, -0.3, base + 1.2, base + 1.4, WHITE)
		for (let u = u0 + 0.25; u < u1; u += 0.5) box(u - 0.09, u + 0.09, -0.54, -0.36, base + 0.4, base + 1.2, WHITE)
	}

	// tall white frames in the glass with a small balcony: in the bays beside the way in and past the last columns
	for (const c of [...[0, 1, 4, 5].map(k => (col[k] + col[k + 1]) / 2), col[0] - 3.4, col[6] + 3.4]) {
		const w = 1.7, y0 = base, y1 = base + 9
		for (const s of [c - w, c + w - 0.4]) box(s, s + 0.4, 0.95, 1.4, y0, y1, WHITE)
		box(c - w, c + w, 0.95, 1.4, y1 - 0.5, y1, WHITE); box(c - w + 0.4, c + w - 0.4, 0.5, 1.4, y0 + 3.6, y0 + 3.8, STONE); for (const y of [3.95, 4.25, 4.55]) box(c - w + 0.4, c + w - 0.4, 0.5, 0.56, y0 + y, y0 + y + 0.07, RED)
		for (const s of [c - w + 0.42, c, c + w - 0.5]) box(s, s + 0.08, 0.5, 0.58, y0 + 3.8, y0 + 4.65, RED)
	}

	// the two steps back: glass, then the top floor behind red posts; round bushes on the ledges
	const [t0, t1] = [3, L - 3], [p0, p1] = [5, L - 5], g0 = mid - 5.4, g1 = mid + 5.4
	box(t0, t1, 3, D - 0.4, shoulder, tier - 0.7, GLASS, G, ROOF)
	for (const [q0, q1] of [[t0 - 0.3, g0], [g1, t1 + 0.3]]) box(q0, q1, 2.5, 5, tier - 0.7, tier, WHITE, { em: GLOW })
	box(p0, p1, 5, D - 0.4, tier - 0.7, roof - 0.8, GLASS, G, ROOF)
	for (const [q0, q1] of [[p0 - 0.6, g0], [g1, p1 + 0.6]]) {
		box(q0, q1, 3, D - 0.2, roof - 0.8, roof, WHITE, { em: GLOW }, ROOF)
		for (let i = 0; i < 4; i++) { const s = q0 + 0.6 + (q1 - q0 - 1.2) * i / 3; box(s - 0.22, s + 0.22, 3.2, 3.64, tier, roof - 0.8, RED) }
	}
	for (let i = 0; i < 10; i++) if (i < 4 || i > 5) {
		const s = s0 + 1 + (s1 - s0 - 2) * i / 9, y = shoulder + 0.9
		for (let j = 0; j < 8; j++) { const p = k => at(s + Math.cos(k / 4 * Math.PI) * 0.95, 1.9 + Math.sin(k / 4 * Math.PI) * 0.95, y); m.tri(p(j), p(j + 1), at(s, 1.9, y + 0.95), GREEN); m.tri(p(j), p(j + 1), at(s, 1.9, shoulder), GREEN) }
	}

	// the middle: a bowed glass front through both steps, under a round white roof that runs back over the building
	const N = 12, bow = t => 3.6 - 2 * 4 * t * (1 - t), arch = t => roof + (crown - roof) * Math.sqrt(4 * t * (1 - t)), S = t => g0 + (g1 - g0) * t
	for (let i = 0; i < N; i++) {
		const t = i / N, u = (i + 1) / N, y = Math.max(0, arch(t) - 0.8), z = Math.max(0, arch(u) - 0.8)
		m.quad(at(S(t), bow(t), shoulder), at(S(u), bow(u), shoulder), at(S(u), bow(u), z), at(S(t), bow(t), y), GLASS, { k: 8, uv: [[S(t), shoulder], [S(u), shoulder], [S(u), z], [S(t), y]] })
		const f = p => bow(p) - 0.7
		m.quad(at(S(t), f(t), arch(t)), at(S(u), f(u), arch(u)), at(S(u), D - 0.2, arch(u)), at(S(t), D - 0.2, arch(t)), WHITE, { face: 1 })
		m.quad(at(S(t), f(t), arch(t)), at(S(u), f(u), arch(u)), at(S(u), f(u), z), at(S(t), f(t), y), WHITE, { em: GLOW })
		m.quad(at(S(t), f(t), y), at(S(u), f(u), z), at(S(u), bow(u), z), at(S(t), bow(t), y), WHITE, { face: -1 })
		m.quad(at(S(t), D - 0.2, roof - 0.8), at(S(u), D - 0.2, roof - 0.8), at(S(u), D - 0.2, arch(u)), at(S(t), D - 0.2, arch(t)), WHITE)
	}

	// the shafts up both ends: a window a floor; balconies on the south one
	const [n0, n1] = spec.shaftAt
	for (const [s, out] of [[0, -1], [L, 1]]) {
		const e = s + out * 0.5, i = s - out * 5.5
		box(Math.min(e, i), Math.max(e, i), n0, n1, FOOT, shaft, SHAFT, { em: GLOW }, ROOF)
		for (let y = base + 1.4, f = 0; y < shaft - 2; y += 3.6, f++) {
			const lit = Math.sin(f * 12.9898 + s) * 43758.5453 % 1 > 0.2 ? [0.35, 0.28, 0.17] : [0, 0, 0]
			end(e + out * 0.04, n0 + 1.4, n0 + 2.6, y, y + 1.5, WINDOW, { em: lit })
			if (out > 0) { box(e, e + 1, n1 - 2.6, n1 + 0.2, y - 0.9, y + 0.2, WHITE); end(e + 0.04, n1 - 2.2, n1 - 0.4, y + 0.2, y + 1.7, WINDOW, { em: lit }) }
		}
	}
	return m.mesh(material(uNight))
}

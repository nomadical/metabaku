// The old railway station on 28 May square (the Tiflis station, 1880s), from photos old and new and aerial imagery (looked at
// 2026-12-28, not copied or traced), on OSM's outlines (ways 249188770, 1374974685-8). Not the Sabunchu station of 1926 with
// its two domed towers, which stands to the west.
//
// A long Moorish front in bands of pale and tawny stone under a toothed parapet: a middle block with two great gates, keyhole
// windows, a stepped-forward portal with a round window over twin doors, and a grey four-sided dome; a lower wing of five bays
// each side; an end block with a small domed tower. A timber porch stands on the platform's end.
// Heights are scaled from a photo taken square to the front by the middle block's width on the map, give or take a metre.
// Guesses: the platform side, the porch's size, how the roofs meet, the lighting.
import { plan, tools } from './cityMosques.mjs?v=5'
import { oldStone, PAVE, ASHLAR, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const LIGHT = 0xd3ccbc, TAWNY = 0xb09c7c, TRIM = 0xc4b9a0, METAL = 0x9aa0a4, SEAM = 0x868d92, GLASS = 0x33404a, WOOD = 0x46352b, BAR = 0x3b2d25, PAINT = 0xe2ded2
const PANE = { em: [0.62, 0.45, 0.22] }, DIM = { em: [0.05, 0.05, 0.05] }, BAND = 0.56

// s runs along the front from its south-west corner, d from the front to the platforms
export function oldStation(spec, proj, uNight, ground = null) {
	const { xz, y, box } = plan(spec, proj, ground), { m, flat, block, turn, opening } = tools(xz), FOOT = y - 1.5, { deep: D, wing, end, middle } = spec
	const v = (s, d, h) => { const [x, z] = xz(s, d); return [x, y + h, z] }
	// banded walls, a cornice, teeth along the top
	const banded = (s0, s1, d0, d1, h) => { const P = box(s0, s1, d0, d1); m.wall(P, FOOT, y, TAWNY, ASHLAR, true); for (let i = 0; i * BAND < h; i++) m.wall(P, y + i * BAND, y + Math.min(h, (i + 1) * BAND), i % 2 ? TAWNY : LIGHT, ASHLAR, true) }
	const teeth = (p, q, h, high = 0.95) => {
		const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.35)), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = l / n, at = (k, o, z) => v(p[0] + u[0] * k - u[1] * o, p[1] + u[1] * k + u[0] * o, z)
		for (let i = 0; i < n; i++) { const a = i * g + 0.1, b = (i + 1) * g - 0.1, c = (a + b) / 2, e = 0.17, lo = h + 0.18; for (const o of [-e, e]) { m.quad(at(a, o, h), at(b, o, h), at(b, o, lo), at(a, o, lo), LIGHT, PLAIN); m.tri(at(a, o, lo), at(b, o, lo), at(c, o, h + high), LIGHT, PLAIN) } for (const k of [a, b]) m.quad(at(k, -e, lo), at(k, e, lo), at(c, e, h + high), at(c, -e, h + high), TRIM, PLAIN) }
	}
	const body = (s0, s1, d0, d1, h, high) => {
		banded(s0, s1, d0, d1, h); flat(box(s0, s1, d0, d1), y + h - 0.5, METAL); block(box(s0 - 0.16, s1 + 0.16, d0 - 0.16, d1 + 0.16), y + h - 0.85, y + h - 0.6, TRIM, PLAIN, TRIM); m.wall(box(s0 - 0.08, s1 + 0.08, d0 - 0.08, d1 + 0.08), y + h - 0.12, y + h, TRIM, PLAIN, true)
		for (const [p, q] of [[[s0, d0], [s1, d0]], [[s1, d0], [s1, d1]], [[s1, d1], [s0, d1]], [[s0, d1], [s0, d0]]]) teeth(p, q, h, high)
	}
	const turret = (s, d, h0, h1, w = 0.55) => { block(box(s - w, s + w, d - w, d + w), y + h0, y + h1 - 0.35, LIGHT, ASHLAR); block(box(s - w - 0.12, s + w + 0.12, d - w - 0.12, d + w + 0.12), y + h1 - 0.35, y + h1, TRIM, PLAIN, TRIM); for (const o of [-1, 1]) teeth([s - w, d + o * w], [s + w, d + o * w], h1, 0.45) }
	// openings on a wall at depth d (the front looks to -d): arches in striped stones, glass with bars, doors
	const wall = (d, front = true) => {
		const p = [0, d], q = [spec.length, d], I = [spec.length / 2, front ? d + 5 : d - 5], put = (s, w, y0, y1, col, o, out, square = false) => opening(p, q, I, s, w, y + y0, y + y1, col, o, { out, square })
		const stripes = (s, w, y1) => { const r = w / 2 + 0.55, c = y1 - w * 0.62, n = 13; for (let i = 0; i < n; i++) { const A = i / n * Math.PI, B = (i + 1) / n * Math.PI, o = front ? -0.045 : 0.045, P = (a, k) => v(s - Math.cos(a) * k, d + o, c + Math.sin(a) * k * 1.2); m.quad(P(A, w / 2 - 0.1), P(B, w / 2 - 0.1), P(B, r), P(A, r), i % 2 ? TAWNY : LIGHT, PLAIN) } }
		const window = (s, w, y0, y1) => { stripes(s, w, y1); put(s, w + 0.24, y0 - 0.12, y1 + 0.14, TRIM, PLAIN, 0.06); put(s, w, y0, y1, GLASS, PANE, 0.09); put(s, 0.09, y0, y1 - 0.2, BAR, UNLIT, 0.12, true); for (let h = y0 + 1; h < y1 - w * 0.4; h += 1) put(s, w, h, h + 0.08, BAR, UNLIT, 0.12, true) }
		const door = (s, w, y0, y1) => { stripes(s, w, y1); put(s, w + 0.3, y0, y1 + 0.16, TRIM, PLAIN, 0.06); put(s, w, y0, y1, GLASS, PANE, 0.09); put(s, w, y0, y1 - w * 0.62, WOOD, UNLIT, 0.11, true); for (const t of [-0.25, 0.25]) put(s + t * w, w * 0.32, y0 + 0.9, y1 - w * 0.62 - 0.3, GLASS, PANE, 0.13, true); put(s, 0.07, y0, y1 - w * 0.62, BAR, UNLIT, 0.14, true) }
		// the great gates: glazed heads over tall panelled doors
		const gate = (s, w, y1) => { stripes(s, w, y1); put(s, w + 0.4, 0, y1 + 0.2, TRIM, PLAIN, 0.06); put(s, w, 0, y1, WOOD, UNLIT, 0.09); put(s, w * 0.72, y1 - w * 0.95, y1 - 0.25, GLASS, PANE, 0.11); for (let h = 2.7; h < y1 - w; h += 0.9) put(s, w - 0.2, h, h + 0.08, BAR, UNLIT, 0.12, true); put(s, w * 0.55, 0, 2.5, GLASS, PANE, 0.12, true); put(s, 0.08, 0, 2.5, BAR, UNLIT, 0.14, true) }
		const disc = (s, h, r, col, o, out) => { const n = 24, P = i => { const a = i / n * 2 * Math.PI; return v(s + Math.cos(a) * r, d - (front ? out : -out), h + Math.sin(a) * r) }; for (let i = 0; i < n; i++) m.tri(v(s, d - (front ? out : -out), h), P(i), P(i + 1), col, o) }
		const triple = (s, y0, y1, gap = 0.95) => { for (const k of [-1, 0, 1]) { put(s + k * gap, 0.78, y0 - 0.1, y1 + 0.16, TRIM, PLAIN, 0.05); put(s + k * gap, 0.5, y0, y1, GLASS, PANE, 0.08) } }
		return { put, window, door, gate, disc, triple }
	}
	// a hipped metal roof, cut off flat (or at a ridge) at the top
	const hip = (s0, s1, d0, d1, h0, k, h1) => { const a = [[s0, d0], [s1, d0], [s1, d1], [s0, d1]], b = [[s0 + k, d0 + k], [s1 - k, d0 + k], [s1 - k, d1 - k], [s0 + k, d1 - k]]; a.forEach((p, i) => { const j = (i + 1) % 4; m.quad(v(...p, h0), v(...a[j], h0), v(...b[j], h1), v(...b[i], h1), i % 2 ? SEAM : METAL, { ...DIM, face: 1 }) }); flat(b.map(p => xz(...p)), y + h1, METAL, DIM) }

	const L = spec.length, [m0, m1] = middle.at, c = (m0 + m1) / 2, F = wall(0), B = wall(D, false)
	// ---------- the wings: five bays, a window over a small one, the middle one a door ----------
	for (const [s0, s1] of [[end.wide, m0], [m1, L - end.wide]]) {
		body(s0, s1, 0, D, wing.h); const g = (s1 - s0) / 5, r = D / 2, i = 0.6, H = wing.h - 0.5
		for (const [d0, k] of [[i, 1], [D - i, 0]]) m.quad(v(s0, d0, H), v(s1, d0, H), v(s1, r, H + 2.3), v(s0, r, H + 2.3), k ? METAL : SEAM, { ...DIM, face: 1 })
		for (let j = 0; j < 5; j++) { const s = s0 + (j + 0.5) * g; for (const w of [F, B]) { w.window(s, 1.2, 4.3, 7.3); if (j === 2) w.door(s, 1.4, 0, 2.95); else w.window(s, 1, 0.75, 2.8) } }
		for (const d of [-0.1, D + 0.1]) block(box(s0, s1, d - 0.08, d + 0.08), y + 3.55, y + 3.8, TRIM, PLAIN, TRIM)
	}
	// ---------- the end blocks: a bay each side of a small domed tower ----------
	for (const [s0, s1, f] of [[0, end.wide, -1], [L - end.wide, L, 1]]) {
		body(s0, s1, -0.25, D + 0.25, end.h); hip(s0 + 0.6, s1 - 0.6, 0.5, D - 0.5, end.h - 0.5, end.wide / 2 - 0.9, end.h + 2.2)
		const inner = f > 0 ? s0 : s1, t = inner + f * end.tower, W = wall(-0.25), T = wall(-0.8), R = wall(D + 0.25, false), a = inner + f * (end.tower - 2.7) / 2, b = inner + f * (end.tower + 2.7 + end.wide) / 2
		banded(t - 2.6, t + 2.6, -0.8, 4.4, end.top); block(box(t - 2.75, t + 2.75, -0.95, 4.55), y + end.top - 0.3, y + end.top, TRIM, PLAIN, METAL)
		for (const [p, q] of [[[t - 2.6, -0.8], [t + 2.6, -0.8]], [[t + 2.6, -0.8], [t + 2.6, 4.4]], [[t + 2.6, 4.4], [t - 2.6, 4.4]], [[t - 2.6, 4.4], [t - 2.6, -0.8]]]) teeth(p, q, end.top)
		const o = xz(t, 1.8); turn(o, [[1.7, y + end.top], [1.7, y + end.top + 1]], LIGHT, ASHLAR, 16); turn(o, [[1.85, y + end.top + 1], [1.8, y + end.top + 1.5], [1.5, y + end.top + 2.2], [0.95, y + end.top + 2.75], [0.12, y + end.top + 3.1], [0.06, y + end.top + 4.4]], METAL, DIM, 16)
		for (const [w, s] of [[W, a], [W, b], [T, t]]) { w.window(s, 1.9, 4.6, 8.2); w.triple(s, 9.5, 10.9) } T.door(t, 1.9, 0, 3.4); T.disc(t, 12.6, 0.55, GLASS, PANE, 0.07); for (const s of [a, b]) W.window(s, 1.3, 0.8, 3)
		for (const s of [s0 + 2.8, (s0 + s1) / 2, s1 - 2.8]) { R.window(s, 1.6, 4.4, 7.8); R.window(s, 1.2, 0.8, 3) }
		// the outer end: tall windows, triple ones over them
		const e = f > 0 ? L : 0, side = (d, w, y0, y1, col, u, out) => opening([e, 0], [e, D], [e - f * 5, D / 2], d, w, y + y0, y + y1, col, u, { out })
		for (const d of f > 0 ? [3.2, 8] : [3.2, 8.4, 14.2, 19.4]) { side(d, 1.9, 3.9, 8.1, TRIM, PLAIN, 0.05); side(d, 1.5, 4.1, 7.8, GLASS, PANE, 0.09); for (const k of [-0.9, 0, 0.9]) side(d + k, 0.5, 9.5, 10.9, GLASS, PANE, 0.08) }
	}
	// ---------- the middle block ----------
	const H = middle.h, G = wall(-0.6), M = wall(-0.25), w = middle.gate, P = wall(-1.9), q = 3.2
	body(m0, m1, -0.25, D + 0.25, H); for (const s of [m0, m1 - w]) { banded(s, s + w, -0.6, 3, H + 0.4); block(box(s - 0.14, s + w + 0.14, -0.74, 3.1), y + H, y + H + 0.4, TRIM, PLAIN, METAL); teeth([s, -0.6], [s + w, -0.6], H + 0.4); for (const k of [0.5, w - 0.5]) turret(s + k, -0.2, H + 0.4, middle.turret); G.gate(s + w / 2, 2.5, 7.7); G.triple(s + w / 2, 9.4, 11) }
	for (const f of [-1, 1]) { // keyhole windows
		const s = c + f * (q + (m1 - m0) / 2 - w) / 2; M.disc(s, 6.7, 1.3, TRIM, PLAIN, 0.05); M.put(s, 1.9, 1.6, 6.5, TRIM, PLAIN, 0.05, true); M.disc(s, 6.7, 1.02, GLASS, PANE, 0.09); M.put(s, 1.5, 1.8, 6.2, GLASS, PANE, 0.09, true); M.put(s, 0.09, 1.8, 7.6, BAR, UNLIT, 0.12, true); for (const h of [3, 4.3, 5.6]) M.put(s, 1.5, h, h + 0.09, BAR, UNLIT, 0.12, true); M.triple(s, 9.4, 11, 0.8)
	}
	// the portal: twin doors under a round window, on steps
	block(box(c - q, c + q, -1.9, 0), FOOT, y + 11.4, LIGHT, ASHLAR); block(box(c - q - 0.2, c + q + 0.2, -2.1, 0), y + 11.1, y + 11.5, TRIM, PLAIN, TRIM); block(box(c - q + 0.5, c + q - 0.5, -1.4, 0), y + 11.5, y + 12.6, LIGHT, ASHLAR); teeth([c - q + 0.5, -1.4], [c + q - 0.5, -1.4], 12.6, 0.7)
	P.disc(c, 7.3, 2.5, TAWNY, CARVED, 0.04); P.disc(c, 7.3, 2, LIGHT, PLAIN, 0.07); P.disc(c, 7.3, 1.45, TRIM, PLAIN, 0.1); P.disc(c, 7.3, 1.2, GLASS, PANE, 0.13); for (const s of [-1.25, 1.25]) P.door(c + s, 1.5, 0.75, 5.3); for (const s of [-2.75, 0, 2.75]) { const o = xz(c + s, -2.05); turn(o, [[0.16, y + 0.75], [0.14, y + 4], [0.26, y + 4.3]], LIGHT, PLAIN, 8) }
	for (let i = 0; i < 5; i++) block(box(c - 5 - i * 0.45, c + 5 + i * 0.45, -3.2 - i * 0.42, -0.5), FOOT, y + 0.75 - i * 0.15, TRIM, PLAIN, PAVE)
	for (const s of [m0 + 3, m0 + 7.5, c, m1 - 7.5, m1 - 3]) { B.window(s, 1.8, 4.4, 8); B.door(s, 1.6, 0, 3.2) }
	// the roof and its four-sided dome
	const k = 5.2, h0 = H + 1.2; hip(m0 + 0.7, m1 - 0.7, 0.6, D - 0.6, H - 0.5, k, h0); block(box(m0 + k + 0.3, m1 - k - 0.3, k + 0.2, D - k - 0.2), y + h0 - 0.3, y + h0 + 1, LIGHT, ASHLAR, METAL)
	const A = [m0 + k + 0.1, m1 - k - 0.1, k, D - k], cs = (A[0] + A[1]) / 2, cd = (A[2] + A[3]) / 2, N = 6, ring = j => { const a = j / N * Math.PI / 2, r = 0.22 + 0.78 * Math.cos(a), h = h0 + 1 + (middle.dome - h0 - 1) * Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, l]) => v(cs + i * r * (A[1] - A[0]) / 2, cd + l * r * (A[3] - A[2]) / 2, h)) }
	for (let j = 0; j < N; j++) { const a = ring(j), b = ring(j + 1); for (let i = 0; i < 4; i++) { const l = (i + 1) % 4; for (let e = 0; e < 8; e++) { const mix = (p, q, t) => p.map((x, n) => x + (q[n] - x) * t); m.quad(mix(a[i], a[l], e / 8), mix(a[i], a[l], (e + 1) / 8), mix(b[i], b[l], (e + 1) / 8), mix(b[i], b[l], e / 8), e % 2 ? SEAM : METAL, DIM) } } }
	{ const t = ring(N); m.quad(...t, METAL, { ...DIM, face: 1 }); m.strut(v(cs, cd, middle.dome), v(cs, cd, middle.dome + 2.4), 0.09, SEAM) }

	// ---------- the timber porch at the platform's end: posts, small arches, a ribbed ogee roof, stairs to the square ----------
	const [p0, p1, d0, d1] = [L + 0.1, L + 5.7, D - 8.4, D - 2.8], f = 1.5, e = 5.4, X = (p0 + p1) / 2, Y = (d0 + d1) / 2
	block(box(p0, p1, d0, d1), FOOT, y + f, TRIM, ASHLAR, PAVE); for (let i = 0; i < 6; i++) block(box(X - 1.6, X + 1.6, d0 - 0.35 * (i + 1), d0), FOOT, y + f - 0.25 * (i + 1), TRIM, PLAIN, PAVE)
	for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i % 3 === 0 || j % 3 === 0) { const s = p0 + 0.3 + (p1 - p0 - 0.6) * i / 3, d = d0 + 0.3 + (d1 - d0 - 0.6) * j / 3; block(box(s - 0.11, s + 0.11, d - 0.11, d + 0.11), y + f, y + e, PAINT, PLAIN) }
	const rail = (a, b) => { m.strut(v(...a, f + 0.95), v(...b, f + 0.95), 0.06, PAINT, PLAIN); for (let i = 1; i < 10; i++) { const t = i / 10, g = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; m.strut(v(...g, f), v(...g, f + 0.95), 0.025, PAINT, PLAIN) } }
	rail([p1 - 0.3, d0 + 0.3], [p1 - 0.3, d1 - 0.3]); rail([p0 + 0.3, d1 - 0.3], [p1 - 0.3, d1 - 0.3]); for (const s of [X - 1.6, X + 1.6]) m.strut(v(s, d0, f + 0.95), v(s, d0 - 2.1, 0.95), 0.05, PAINT, PLAIN)
	for (const [a, b] of [[[p0 + 0.3, d0 + 0.3], [p1 - 0.3, d0 + 0.3]], [[p1 - 0.3, d0 + 0.3], [p1 - 0.3, d1 - 0.3]], [[p1 - 0.3, d1 - 0.3], [p0 + 0.3, d1 - 0.3]]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const g = t => [a[0] + (b[0] - a[0]) * (i + t) / 3, a[1] + (b[1] - a[1]) * (i + t) / 3], u = t => e - 0.15 - 0.95 * (2 * t - 1) ** 2; m.quad(v(...g(j / 6), u(j / 6)), v(...g((j + 1) / 6), u((j + 1) / 6)), v(...g((j + 1) / 6), e), v(...g(j / 6), e), PAINT, PLAIN) }
	block(box(p0 - 0.1, p1 + 0.6, d0 - 0.6, d1 + 0.6), y + e, y + e + 0.22, PAINT, PLAIN, METAL); turn(xz(X, Y), [[3.1, y + e + 0.2], [2.9, y + e + 0.6], [2.2, y + e + 1.3], [1.2, y + e + 1.75], [0.45, y + e + 2.2], [0.14, y + e + 3], [0.03, y + e + 4]], METAL, DIM, 16)
	return m.mesh(oldStone(uNight, 0.5))
}

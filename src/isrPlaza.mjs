// ISR Plaza on Nizami street (1998), an office and apartment tower, from photos, a panorama and aerial imagery (looked at
// 2026-12-28, not copied or traced), on OSM's outline, which takes in the glazed awnings on the tower's two sides.
//
// Rosy stone, tall sheets of blue glass with crimson ribs, a slot of plain windows up the middle of the two long fronts, and
// over them three storeys that step out a little, with deep openings and portholes at the corners. A granite canopy on
// square pillars over the steps to the street, blue barrel awnings round the foot, red and blue vaults on the roof.
// The height is scaled from a photo square to the front, by the tower's width on the map and in aerial imagery: 51 m to the
// parapet, good to four metres (OSM says 44.8). Guesses: how the roof's parts sit, the lighting. The sign is left out.
import { plan } from './cityMosques.mjs?v=2'
import { frontKit, PANE, DIM, LIT } from './frontKit.mjs?v=1'
import { stone, PAVE, ASHLAR, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=3'

const ROSE = 0xc4b0a2, TRIM = 0xb39d8f, GRANITE = 0x7a4a3d, DEEP = 0x5e382f, RED = 0x8f3a4e, BLUE = 0x4d6a80, SLOT = 0x34434f, AWNING = 0x46699c, BAR = 0x2c3d4a, GREY = 0x9a9a98
const SHEEN = { em: [0.1, 0.14, 0.2] }

// s runs east along the Nizami street front from its west end, d into the block
export function isrPlaza(spec, proj, uNight, ground = null) {
	const pl = plan(spec, proj, ground), { xz, y, box } = pl, { m, flat, block, v, wall, door, rail } = frontKit(pl, TRIM, 0x3b3f45)
	const { tower: [s0, s1, d0, d1], sheets: [G, U], top: T, canopy: [cw, cd, ch] } = spec, FOOT = y - 3, c = (s0 + s1) / 2, cm = (d0 + d1) / 2, STEP = 0.45, F = (U - G) / Math.round((U - G) / 3)

	// ---------- the body: a granite foot, stone, the upper storeys a step further out ----------
	const foot = box(s0, s1, d0, d1), up = (o, r = 0) => box(s0 - o + r, s1 + o - r, d0 - o + r, d1 + o - r)
	block(foot, FOOT, y + G - 0.6, GRANITE, ASHLAR); block(foot, y + G - 0.6, y + U + 0.6, ROSE, ASHLAR); block(up(0.12), y + G - 0.75, y + G - 0.45, TRIM, PLAIN)
	block(up(STEP), y + U + 0.6, y + T, ROSE, ASHLAR, GREY); block(up(STEP + 0.06), y + T - 0.35, y + T, TRIM, PLAIN, GREY)
	const south = wall([s0, d0], [s1, d0], [c, cm]), north = wall([s0, d1], [s1, d1], [c, cm]), west = wall([s0, d0], [s0, d1], [c, cm]), east = wall([s1, d0], [s1, d1], [c, cm])

	// a sheet of glass from G to U: panes, and n crimson ribs standing out of it
	const sheet = (w, k, wide, n) => {
		w.put(k, wide + 0.3, G - 0.15, U + 0.15, TRIM, PLAIN, 0.04); w.put(k, wide, G, U, BLUE, SHEEN, 0.07)
		for (let h = G + F; h < U - 0.5; h += F) for (const e of [0, 1]) w.put(k, wide, h - e * 0.9, h - e * 0.9 + 0.08, BAR, UNLIT, 0.09)
		const p = Math.round(wide / 1.3); for (let i = 1; i < p; i++) w.put(k - wide / 2 + i * wide / p, 0.07, G, U, BAR, UNLIT, 0.1)
		for (let i = 1; i <= n; i++) { const e = k - wide / 2 + i * wide / (n + 1); block(w.box(e - 0.19, e + 0.19, 0, 0.38), y + G - 0.3, y + U + 0.3, RED, DIM, RED) }
	}
	// the upper storeys' deep openings: rows of dark glass with a crimson bar below each
	const rows = (w, k, wide, o) => { for (let i = 0; i < 3; i++) { const h = U + 1.5 + i * (T - U - 2.4) / 3, t = (T - U - 2.4) / 3 - 0.75; w.put(k, wide + 0.25, h - 0.12, h + t + 0.12, TRIM, PLAIN, o + 0.03); w.put(k, wide, h, h + t, SLOT, PANE, o + 0.06); w.put(k, wide, h, h + 0.4, RED, DIM, o + 0.1); for (let e = -wide / 2 + wide / 6; e < wide / 2 - 0.1; e += wide / 6) w.put(k + e, 0.08, h + 0.4, h + t, BAR, UNLIT, o + 0.09) } }
	const disc = (w, k, h, r, o) => { for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI, b = (i + 1) / 7 * Math.PI, g = (q, a, e) => w.at(k + Math.cos(a) * q, o + e, h + Math.sin(a) * q); m.tri(w.at(k, o + 0.04, h), g(r + 0.14, a, 0.04), g(r + 0.14, b, 0.04), TRIM, PLAIN); m.tri(w.at(k, o + 0.07, h), g(r, a, 0.07), g(r, b, 0.07), SLOT, PANE) } }
	for (const w of [south, north]) {
		const k = w.l / 2, e = spec.sheet
		for (const f of [-1, 1]) { sheet(w, k + f * e[0], e[1], 2); rows(w, k + f * e[0], e[1] + 0.6, STEP) }
		// the slot between them: a window to a storey, stone fins beside it, a bowed pane at the head
		for (let h = G + 0.35; h < U - 1; h += F) { w.put(k, 4, h - 0.15, h + 2.15, TRIM, PLAIN, 0.04); w.put(k, 3.6, h, h + 2, SLOT, PANE, 0.07); for (const f of [-0.6, 0.6]) w.put(k + f, 0.08, h, h + 2, BAR, UNLIT, 0.1) }
		for (const f of [-1, 1]) block(w.box(k + f * 2.75 - 0.4, k + f * 2.75 + 0.4, 0, 0.4), y + G - 0.45, y + U + 0.6, ROSE, ASHLAR, TRIM)
		{ const h0 = U + 1.5, h1 = T - 1.2, R = 6, g = (i, h) => { const t = i / 8 * 2 - 1; return w.at(k + t * 1.9, STEP + 0.05 + (1 - t * t) * 0.55, h) }; for (let i = 0; i < 8; i++) { m.quad(g(i, h0), g(i + 1, h0), g(i + 1, h1), g(i, h1), BLUE, SHEEN); for (const h of [h0, h1]) m.tri(w.at(k, STEP, h), g(i, h), g(i + 1, h), TRIM, { ...PLAIN, face: 1 }); if (i) m.strut(g(i, h0), g(i, h1), 0.05, BAR) } for (let i = 1; i < R; i++) for (let j = 0; j < 8; j++) m.strut(g(j, h0 + (h1 - h0) * i / R), g(j + 1, h0 + (h1 - h0) * i / R), 0.04, BAR) }
	}
	for (const w of [west, east]) { sheet(w, w.l / 2, spec.side, 3); rows(w, w.l / 2, spec.side - 0.4, STEP); for (let i = 0; i < 3; i++) for (const f of [-1, 1]) disc(w, w.l / 2 + f * (spec.side / 2 + 2), U + 2.3 + i * (T - U - 2.4) / 3, 0.62, STEP) }

	// ---------- the foot: windows, blue barrel awnings ----------
	const awning = (w, a, b, out, h) => { const N = 7, g = (i, k) => { const t = i / N * Math.PI / 2; return w.at(k, Math.cos(t) * out, h * 0.42 + Math.sin(t) * h * 0.58) }; for (let i = 0; i < N; i++) m.quad(g(i, a), g(i, b), g(i + 1, b), g(i + 1, a), i % 2 ? AWNING : 0x5075a8, { ...DIM, face: 1 }); for (const k of [a, b]) for (let i = 0; i < N; i++) m.tri(w.at(k, 0, h * 0.42), g(i, k), g(i + 1, k), AWNING, DIM); const n = Math.round((b - a) / 2.4); for (let i = 0; i <= n; i++) { const k = a + (b - a) * i / n; for (let j = 0; j < N; j++) m.strut(g(j, k), g(j + 1, k), 0.05, BAR) } m.quad(w.at(a, out, 0), w.at(b, out, 0), w.at(b, out, h * 0.42), w.at(a, out, h * 0.42), SLOT, LIT); for (const k of [a, b]) m.quad(w.at(k, 0, 0), w.at(k, out, 0), w.at(k, out, h * 0.42), w.at(k, 0, h * 0.42), SLOT, LIT); block(w.box(a, b, 0, out + 0.06), FOOT, y + 0.55, GRANITE, PLAIN, GRANITE); for (let i = 0; i <= n; i++) m.strut(w.at(a + (b - a) * i / n, out + 0.03, 0.5), w.at(a + (b - a) * i / n, out + 0.03, h * 0.42), 0.06, BAR) }
	const k = c - s0; for (const [a, b] of [[1, k - cw / 2 - 0.6], [k + cw / 2 + 0.6, south.l - 1]]) awning(south, a, b, 2.6, 4.2)
	for (const w of [west, east]) awning(w, 1.5, w.l - 1.5, spec.wing, 4.4)
	for (let e = 3; e < north.l - 2; e += 3.3) { north.put(e, 1.9, 1.3, 3.5, TRIM, PLAIN, 0.05); north.put(e, 1.6, 1.45, 3.35, SLOT, PANE, 0.08) } door(north, k + 0.2, 1.9, 0.1, 3.2)

	// ---------- the canopy over the steps ----------
	{
		const g = 0.95, a = c - cw / 2, b = c + cw / 2, f = d0 - cd, L = box(a, b, f, d0)
		block(L, FOOT, y + g, GRANITE, ASHLAR, PAVE); for (let i = 1; i < 6; i++) block(box(a + 1.6, b - 1.6, f - i * 0.34, f), FOOT, y + g - i * 0.16, TRIM, PLAIN, PAVE)
		for (const s of [a + 0.7, b - 0.7]) for (const d of [f + 0.7, f + cd * 0.55]) { block(box(s - 0.55, s + 0.55, d - 0.55, d + 0.55), y + g, y + ch, GRANITE, PLAIN, DEEP); block(box(s - 0.7, s + 0.7, d - 0.7, d + 0.7), y + g, y + g + 0.5, DEEP, PLAIN, DEEP) }
		// a fascia that leans out as it rises
		const Q = o => [[a - o, d0], [a - o, f - o], [b + o, f - o], [b + o, d0]], A = Q(0.1), B = Q(1), R = Q(0.4); for (let i = 0; i < 3; i++) { m.quad(v(...A[i], ch), v(...A[i + 1], ch), v(...B[i + 1], ch + 1.7), v(...B[i], ch + 1.7), GRANITE, { ...PLAIN, face: 1 }); m.quad(v(...B[i], ch + 1.7), v(...B[i + 1], ch + 1.7), v(...R[i + 1], ch + 2.1), v(...R[i], ch + 2.1), DEEP, { ...PLAIN, face: 1 }) }
		flat(A.map(p => xz(...p)), y + ch, 0xd6cdbb, LIT); flat(R.map(p => xz(...p)), y + ch + 2.1, DEEP, DIM)
		for (const s of [a + 1.6, b - 1.6]) rail([[s, f, g], [s, f - 1.7, 0.15]], 0)
		south.put(k, cw - 3, g, 4.6, DEEP, PLAIN, 0.05); south.put(k, cw - 3.6, g, 4.3, SLOT, LIT, 0.08); door(south, k, 2.4, g, g + 3.1); for (const e of [-2.4, 2.4]) if (Math.abs(e) < cw / 2 - 1.9) south.put(k + e, 0.09, g, 4.3, BAR, UNLIT, 0.11)
	}

	// ---------- the roof: steps, two red quarter vaults, a blue one behind, blue ends ----------
	block(up(STEP, 1.6), y + T, y + T + 1, ROSE, PLAIN, GREY); block(up(STEP, 3), y + T + 1, y + T + 1.9, TRIM, PLAIN, GREY)
	const vault = (a, b, p, q, h, r, col) => { const N = 8, g = (i, d) => { const t = i / N; return v(a + (b - a) * t, d, h + r * Math.sin(t * Math.PI / 2)) }; for (let i = 0; i < N; i++) { m.quad(g(i, p), g(i + 1, p), g(i + 1, q), g(i, q), i % 2 ? col : GREY, { ...DIM, face: 1 }); for (const d of [p, q]) m.quad(v(a + (b - a) * i / N, d, h), v(a + (b - a) * (i + 1) / N, d, h), g(i + 1, d), g(i, d), col, DIM) } m.quad(v(b, p, h), v(b, q, h), v(b, q, h + r), v(b, p, h + r), GREY, PLAIN) }
	const h = T + 1.9; vault(c - 6.5, c - 1.8, d0 + 5, cm + 2, h, 3.2, RED); vault(c + 6.5, c + 1.8, d0 + 5, cm + 2, h, 3.2, RED); block(box(c - 1.8, c + 1.8, d0 + 6, cm + 2), y + h, y + h + 2, ROSE, PLAIN, GREY)
	{ const N = 10, a = c - 8, b = c + 8, w = 3, g = (i, s) => { const t = i / N * Math.PI; return v(s, d1 - 7 - Math.cos(t) * w, h + Math.sin(t) * 2.4) }; for (let i = 0; i < N; i++) { m.quad(g(i, a), g(i, b), g(i + 1, b), g(i + 1, a), AWNING, { ...DIM, face: 1 }); for (const s of [a, b]) m.tri(v(s, d1 - 7, h), g(i, s), g(i + 1, s), AWNING, DIM) } }
	for (const [a, b] of [[s0 + 1.6, s0 + 3.4], [s1 - 1.6, s1 - 3.4]]) vault(a, b, cm - 5, cm + 5, T + 1, 1.7, AWNING)
	m.strut(v(c, cm + 1, h + 2), v(c, cm + 1, h + 6), 0.08, IRON)
	return m.mesh(stone(uNight))
}

// The headquarters of Azerbaijan Railways on Rixard Zorge street, from photos, a panorama square to the front and aerial
// imagery (looked at 2026-12-28, not copied or traced).
//
// A stone block round a courtyard. Its front is a higher middle with five giant pointed arches, a deep loggia behind them
// and a carved crest on the cornice, between two corner wings that step forward. The wings run back along the side streets
// with a tall arched bay, a balcony and a round dormer every 11.8 m; the back is a storey higher in its middle.
// Plan: OSM's outline, but as in aerial imagery the back wall stands some 4 m nearer and the two sides are parallel (OSM's
// south-east corner lies 4 m further out). Heights are scaled from a photo square to the front (25.1 m from the floor to
// the cornice), good to a metre or so. Guesses: the back's and the courtyard's windows, the hall in the yard, how the side
// streets' bays fall, the lighting. The lettering is left out.
import { plan } from './cityMosques.mjs?v=5'
import { frontKit, GLASS, PANE, DIM, METAL } from './frontKit.mjs?v=4'
import { stone, arch, PAVE, ASHLAR, CARVED, RUSTIC, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=4'

const WALL = 0xcab59b, DEEP = 0xbea98f, TRIM = 0xd6c4a4, FOOTING = 0x8f887c, STEPS = 0xa39c90, DOOR = 0x9a4f22, BAR = 0x5b4636, ROOF = 0xa9a69f, LAMP = 0xf2ecd8, DARK = 0x3a3a38

// s runs along the front from north to south, from its middle; d in from the plane of the arches; heights over the floor
export function railwaysHq(spec, proj, uNight, ground = null) {
	const p0 = plan(spec, proj, ground), F = spec.floor, pl = { ...p0, y: p0.y + F }, { xz, y, box } = pl, { m, flat, block, turn, v, wall, balcony, mansard } = frontKit(pl, TRIM, BAR)
	const { ends: [N, S], fore: O, back: B, main: [M, MB], recess: R, arches: [pitch, wide, spring, apex], loggia: L, yard: [y0, y1, yd, ye], mid: [e0, e1, eh], wing: W, top: T, crest } = spec, FOOT = y - F - 3
	const body = (q, h, st = ASHLAR) => { block(box(...q), FOOT, y - 0.3, FOOTING, RUSTIC, PAVE); block(box(...q), y - 0.3, y + h, WALL, st, ROOF) }
	const cap = ([a, b, c, e], h, o = 0.8) => { block(box(a - 0.25, b + 0.25, c - 0.25, e + 0.25), y + h - 1.5, y + h - 1.2, TRIM, PLAIN, TRIM); block(box(a - o * 0.55, b + o * 0.55, c - o * 0.55, e + o * 0.55), y + h - 0.75, y + h - 0.4, TRIM, CARVED, TRIM); block(box(a - o, b + o, c - o, e + o), y + h - 0.4, y + h, TRIM, PLAIN, METAL) }
	const disc = (w, k, h, r, col, o, out, half = false) => { const n = half ? 10 : 18, P = i => { const a = i / n * Math.PI * (half ? 1 : 2); return w.at(k + Math.cos(a) * r, out, h + Math.sin(a) * r) }; for (let i = 0; i < n; i++) m.tri(w.at(k, out, h), P(i), P(i + 1), col, o) }

	// ---------- the bodies ----------
	const north = [N, y0, O, B], south = [y1, S, O, B], east = [y0, y1, ye, B], mid = [e0, e1, yd, B]
	for (const q of [north, south, [N, -R, O, 3], [R, S, O, 3], east]) { body(q, W - 0.4); cap(q, W) }
	body(mid, W + eh - 0.4); cap(mid, W + eh)
	mansard(north, W, W + 1.9, 0.2, 6.4); mansard(south, W, W + 1.9, 0.2, 5.1); mansard([N, -R, O, 6], W, W + 1.5, 0.2, 4.6); mansard([R, S, O, 6], W, W + 1.5, 0.2, 4.6)
	mansard([y0 - 6, y1 + 5, ye, B], W, W + 1.9, 0.2, 5.6); mansard(mid, W + eh, W + eh + 2, 0.2, 6.5)
	body([-M, M, L, MB], T - 0.6); for (const f of [-1, 1]) body(f < 0 ? [-M, -R, 0, L] : [R, M, 0, L], T - 0.6)
	body([-R, R, MB, y0 < 0 ? spec.gallery : MB], 11.5) // the low gallery along the yard

	// ---------- the loggia: piers, arches, vaults ----------
	const front = wall([-R, 0], [R, 0], [0, 10]), deep = wall([-R, L], [R, L], [0, 10]), hw = wide / 2, n = 16
	block(box(-R, R, 0, L), y + apex, y + T - 0.6, WALL, ASHLAR, ROOF); block(box(-R, R, -2.4, L), FOOT, y, FOOTING, RUSTIC, PAVE)
	const edges = [-R]; for (let i = -2; i <= 2; i++) edges.push(i * pitch - hw, i * pitch + hw); edges.push(R)
	for (let i = 0; i < edges.length; i += 2) {
		const a = edges[i], b = edges[i + 1]; block(box(a, b, 0, L), y, y + apex, WALL, ASHLAR, WALL); block(box(a - (i ? 0.12 : 0), b + (i < 10 ? 0.12 : 0), -0.15, L), y, y + 1.1, FOOTING, PLAIN, FOOTING)
		for (const [s, on] of [[a + 0.32, i], [b - 0.32, i < 10]]) if (on) { turn(xz(s, 0), [[0.3, y + 1.1], [0.3, y + spring - 0.9], [0.42, y + spring - 0.7], [0.42, y + spring - 0.35]], TRIM, PLAIN, 8) }
		block(box(a - (i ? 0.14 : 0), b + (i < 10 ? 0.14 : 0), -0.22, 0.1), y + spring - 2.6, y + spring - 1.9, TRIM, CARVED, TRIM)
		if (i && i < 10) { const k = (a + b) / 2 + R; disc(front, k, 11.2, 0.95, TRIM, PLAIN, 0.06); disc(front, k, 11.2, 0.72, DEEP, CARVED, 0.1); disc(front, k, 11.2, 0.3, TRIM, PLAIN, 0.14) }
	}
	for (let i = -2; i <= 2; i++) {
		const P = e => { const t = -Math.cos(e / n * Math.PI); return [i * pitch + t * hw, spring + (apex - spring) * arch(t)] }
		for (let e = 0; e < n; e++) {
			const [a, h] = P(e), [b, g] = P(e + 1), uv = [[a, h], [b, g], [b, apex], [a, apex]]; m.quad(v(a, 0, h), v(b, 0, g), v(b, 0, apex), v(a, 0, apex), WALL, { ...ASHLAR, uv }); m.quad(v(a, 0, h), v(b, 0, g), v(b, L, g), v(a, L, h), DEEP, PLAIN)
			const c = i * pitch, q = 1.07, l = (s, z) => [c + (s - c) * q, spring + (z - spring) * q]; m.quad(v(a, -0.1, h), v(b, -0.1, g), v(l(b, g)[0], -0.1, l(b, g)[1]), v(l(a, h)[0], -0.1, l(a, h)[1]), TRIM, PLAIN)
		}
	}
	flat(box(-R, R, 0, L), y + 0.02, PAVE, PLAIN)

	// ---------- windows ----------
	const pane = (w, k, wd, a, b, arched = false, thin = false) => { if (!thin) { w.put(k, wd + 0.36, a - 0.14, b + 0.2, TRIM, PLAIN, 0.05, !arched); w.put(k, wd + 0.5, a - 0.3, a - 0.12, TRIM, PLAIN, 0.12) } w.put(k, wd, a, b, GLASS, PANE, 0.09, !arched); w.put(k, 0.08, a, b - 0.05, BAR, UNLIT, 0.12); if (!thin) w.put(k, wd, b - (b - a) * 0.34, b - (b - a) * 0.34 + 0.08, BAR, UNLIT, 0.12) }
	const ROWS = spec.rows, column = (w, k, last = true, thin = false) => { for (const a of ROWS) pane(w, k, 1.25, a, a + 1.9, false, thin); if (last) pane(w, k, 1.1, 15.55, 17.05, true, thin) }
	// a tall arched bay with its balcony, a round dormer over it
	const dormer = (w, k, h, r = 1.15) => { const q = 10, P = (i, o, e = r) => { const a = i / q * Math.PI; return w.at(k + Math.cos(a) * e, o, h + Math.sin(a) * e) }; for (let i = 0; i < q; i++) { m.quad(P(i, 0.1), P(i + 1, 0.1), P(i + 1, -3), P(i, -3), METAL, DIM); m.quad(P(i, 0.1), P(i + 1, 0.1), P(i + 1, 0.1, r * 0.72), P(i, 0.1, r * 0.72), TRIM, PLAIN) } disc(w, k, h, r * 0.72, GLASS, DIM, 0.02, true) }
	const bay = (w, k) => {
		for (const a of ROWS.slice(0, 2)) for (const e of [-0.95, 0.95]) pane(w, k + e, 1.15, a, a + 1.9)
		w.put(k, 4, 8.5, 17.1, TRIM, PLAIN, 0.05, false); w.put(k, 3.3, 8.5, 16.6, DEEP, PLAIN, 0.08, false); w.put(k, 2.3, 11.9, 16, GLASS, PANE, 0.11, false); for (const e of [-0.38, 0.38]) w.put(k + e, 0.09, 11.9, 15.5, BAR, UNLIT, 0.14); w.put(k, 2.3, 14, 14.1, BAR, UNLIT, 0.14)
		w.put(k, 2.3, 8.9, 11.1, GLASS, PANE, 0.11); w.put(k, 0.09, 8.9, 11.1, BAR, UNLIT, 0.14); w.put(k, 2.9, 11.25, 11.65, TRIM, CARVED, 0.14); balcony(w, k - 1.9, k + 1.9, 1.1, 8.6)
		dormer(w, k, W + 0.05)
	}
	const c = [0, 30]
	for (const [p, q] of [[[N, O], [-R, O]], [[R, O], [S, O]]]) { const w = wall(p, q, c), k = w.l / 2; bay(w, k); for (const f of [-1, 1]) column(w, k + f * (w.l / 2 - 3)) }
	for (const s of [N, S]) {
		const w = wall([s, O], [s, B], c), h = pitch / 4
		for (let j = -2; j <= 2; j++) bay(w, w.l / 2 + j * pitch)
		for (let i = -12; i <= 12; i++) if (i % 4) column(w, w.l / 2 + i * h)
	}
	{ const w = wall([N, B], [S, B], c), a = e0 - N, b = e1 - N, g = 2.95, cnt = Math.floor((w.l / 2 - 1.8) / g); for (let i = -cnt; i <= cnt; i++) { const k = w.l / 2 + i * g; if (Math.abs(k - a) < 1 || Math.abs(k - b) < 1) continue; column(w, k); if (k > a && k < b) pane(w, k, 1.25, W + 0.55, W + 2.05) }
		const k = (a + b) / 2; w.put(k, 4.2, -F, 3.4, TRIM, PLAIN, 0.16); w.put(k, 3.4, -F, 2.9, DOOR, PLAIN, 0.2); w.put(k, 0.08, -F, 2.9, IRON, UNLIT, 0.24) }
	// the courtyard
	for (const [p, q, i, up] of [[[y0, spec.gallery], [y0, ye], [N, 40]], [[y1, spec.gallery], [y1, ye], [S, 40]], [[e0, yd], [e1, yd], [0, B], 1]]) { const w = wall(p, q, i), t = Math.floor(w.l / 2.95); for (let j = 0; j < t; j++) { const k = w.l / 2 + (j - (t - 1) / 2) * 2.95; column(w, k, true, true); if (up) pane(w, k, 1.25, W + 0.55, W + 2.05, false, true) } }
	{ const w = wall([-M, MB], [M, MB], [0, 10]); for (let i = -10; i <= 10; i++) for (const a of [12.7, 16.2, 19.9]) pane(w, w.l / 2 + i * 3.1, 1.3, a, a + 1.9, false, true)
		const g = wall([-R, spec.gallery], [R, spec.gallery], [0, 10]); for (let i = -9; i <= 9; i++) if (i * 3.1 < spec.hall[0] - 1 || i * 3.1 > spec.hall[1] + 1) for (const a of ROWS.slice(0, 3)) pane(g, R + i * 3.1, 1.3, a, a + 1.9, false, true) }

	// ---------- the back of the loggia: rows of windows in the outer arches, a tall one with its balcony in the inner three ----------
	for (let i = -2; i <= 2; i++) {
		const k = R + i * pitch, three = [-2.35, 0, 2.35], put = (a, b, list = three) => { for (const e of list) pane(deep, k + e, 1.15, a, b) }
		put(16.3, 17.5, i ? [-1.9, 0, 1.9] : [-2.4, -0.8, 0.8, 2.4])
		if (Math.abs(i) === 2) { for (const a of ROWS) put(a, a + 1.9); continue }
		deep.put(k, 3.5, 8.9, 15.4, TRIM, PLAIN, 0.06, false); deep.put(k, 2.6, 9.3, 14.9, GLASS, PANE, 0.1, false); for (const e of [-0.43, 0.43]) deep.put(k + e, 0.09, 9.3, 14.3, BAR, UNLIT, 0.13); for (const h of [11, 12.8]) deep.put(k, 2.6, h, h + 0.09, BAR, UNLIT, 0.13)
		for (const e of [-2.9, 2.9]) { deep.put(k + e, 1.3, 9.6, 13, TRIM, PLAIN, 0.06, false); deep.put(k + e, 1, 9.8, 12.7, DEEP, PLAIN, 0.09, false) }
		block(deep.box(k - 1.9, k + 1.9, -0.1, 0.8), y + 8.3, y + 8.6, TRIM, PLAIN, TRIM); block(deep.box(k - 1.8, k + 1.8, 0.6, 0.75), y + 9.35, y + 9.5, TRIM, PLAIN, TRIM); for (let j = -5; j <= 5; j++) turn(xz(...deep.sd(k + j * 0.33, 0.67)), [[0.05, y + 8.6], [0.11, y + 8.85], [0.05, y + 9.35]], TRIM, PLAIN, 6)
		if (i) { for (const a of ROWS.slice(0, 2)) put(a, a + 1.9); continue }
		// the portal
		deep.put(k, 6, 0, 7.7, TRIM, PLAIN, 0.12); deep.put(k, 5.2, 0, 7.2, DEEP, CARVED, 0.17); deep.put(k, 4.3, 0, 5.6, TRIM, PLAIN, 0.22); deep.put(k, 3.3, 0, 4.7, DOOR, PLAIN, 0.27); deep.put(k, 0.07, 0, 4.7, IRON, UNLIT, 0.32)
		for (const e of [-0.8, 0.8]) for (const a of [0.4, 1.9, 3.3]) deep.put(k + e, 1.1, a, a + 1.15, 0x7f3f1a, PLAIN, 0.31)
	}

	// ---------- the main cornice, the crest, the flag ----------
	const all = (o, a, b, col, st, top) => block(box(-M - o, M + o, -o, MB + o), y + a, y + b, col, st, top)
	all(0.15, T - 4.3, T - 4, TRIM, PLAIN, TRIM); all(0.25, T - 2.6, T - 2.4, TRIM, PLAIN, TRIM); all(0.9, T - 1.5, T - 0.6, TRIM, CARVED, TRIM); all(1.2, T - 0.6, T, TRIM, PLAIN, METAL)
	for (const [p, q] of [[[-M, 0], [M, 0]], [[-M, 0], [-M, MB]], [[M, 0], [M, MB]]]) { const w = wall(p, q, [0, 10]), t = Math.round(w.l / 0.95); for (let i = 0; i < t; i++) { const k = (i + 0.5) * w.l / t; block(w.box(k - 0.26, k + 0.26, 0, 0.7), y + T - 2.4, y + T - 1.5, TRIM, PLAIN, TRIM) } }
	mansard([-M, M, 0, MB], T, T + 1.5, -0.6, 4)
	{ const w = wall([-M, 0], [M, 0], [0, 10]); for (const f of [-1, 1]) dormer(w, M + f * 2 * pitch, T, 1.05); for (const f of [-1, 1]) for (const e of [1.4, 2.9]) pane(w, M + f * (R + e), 0.8, 19.7 + 0.9, 21.7, true)
		const Z = T - 0.1, P = crest.map(([a, h]) => [a, h]); P.forEach(([a, h], i) => { const lo = i ? P[i - 1][1] : 0; block(w.box(M - a, M + a, -0.9, 0.1), y + Z + lo - 0.05, y + Z + h, TRIM, CARVED, TRIM); for (const f of [-1, 1]) disc(w, M + f * (a - 0.3), Z + h - 0.3, 0.62, TRIM, PLAIN, 0.13) })
		disc(w, M, Z + 2, 1.7, TRIM, PLAIN, 0.16); disc(w, M, Z + 2, 1.35, DEEP, CARVED, 0.2); disc(w, M, Z + 2, 0.7, TRIM, PLAIN, 0.24)
		const h = Z + crest[crest.length - 1][1]; m.strut(v(0, 0.5, h), v(0, 0.5, h + 3.6), 0.06, IRON); for (const [i, col] of [[0, 0x3a7f4c], [1, 0xb8323a], [2, 0x3d8fb5]]) m.quad(v(0, 0.5, h + 2.3 + i * 0.42), v(1.9, 0.7, h + 2.2 + i * 0.42), v(1.9, 0.7, h + 2.62 + i * 0.42), v(0, 0.5, h + 2.72 + i * 0.42), col, DIM) }

	// ---------- the hall and the shed in the yard ----------
	{ const [a, b, h] = spec.hall, g = spec.gallery; body([a, b, g - 1, g + 9], h); block(box(a - 0.3, b + 0.3, g, g + 9.3), y + h, y + h + 0.4, TRIM, PLAIN, ROOF); const r = (b - a) * 0.32, at = xz((a + b) / 2, g + 9); turn(at, [[r, FOOT], [r, y + h - 2]], WALL, ASHLAR, 24); turn(at, [[r, y + h - 2], [0.02, y + h - 1]], METAL, DIM, 24) }
	block(box(16, 27, 33, 42), FOOT, y + 2.4, WALL, PLAIN, ROOF)

	// ---------- the steps and the two lamps ----------
	const w0 = spec.steps, K = 10; for (let i = 0; i < K; i++) block(box(-w0, w0, -2.8 - i * 0.38, -2.3), FOOT, y - (i + 1) * F / (K + 1), i % 2 ? STEPS : 0x989186, PLAIN, STEPS)
	for (const f of [-1, 1]) {
		const s = f * (w0 + 0.9); block(box(s - 0.9, s + 0.9, -4.6, -2.3), FOOT, y + 0.5, FOOTING, PLAIN, FOOTING); block(box(s - 0.55, s + 0.55, -4.1, -3), y + 0.5, y + 1.7, TRIM, PLAIN, TRIM)
		const at = xz(s, -3.55); turn(at, [[0.3, y + 1.7], [0.13, y + 2.1], [0.1, y + 4.6], [0.2, y + 4.7]], DARK, PLAIN, 8)
		for (let i = 0; i < 6; i++) { const a = i / 5 * 2 * Math.PI, r = i ? 0.8 : 0, h = i ? 5.1 : 6, x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r; m.strut([at[0], y + 4.6, at[1]], [x, y + h, z], 0.05, DARK); turn([x, z], [[0.02, y + h], [0.24, y + h + 0.2], [0.24, y + h + 0.4], [0.02, y + h + 0.6]], LAMP, { em: [1, 0.85, 0.55] }, 8) }
	}
	return m.mesh(stone(uNight))
}

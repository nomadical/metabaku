// The Baku City Executive Power, the City Duma of old (Józef Gosławski, 1900-04), from photos, a street panorama and aerial
// imagery (looked at 2026-12-28, not copied or traced), on OSM's outline: three wings round a court open to the Old City's wall.
//
// Pale stone over a grooved ground storey; on the street front panels of red brick between the windows of the two upper
// storeys, a raised middle with two tall arched windows, and before it the clock tower: the pavement runs through its foot,
// a loggia with a round balcony over that, the clock, an open belfry, a cupola and the flag.
// Heights are scaled from a photo taken square to the front by the front's length on the map, which gives 22 to 25 m to the
// cornice; the side views say 20 to 22, so 21.5 is taken: good to two metres. Guesses: the court's walls, the tower's depth, the
// roofs' pitch, the lighting. The carving is only hinted at.
import { plan, tools } from './cityMosques.mjs?v=6'
import { oldStone, PAVE, ASHLAR, RUSTIC, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const PALE = 0xcdc4af, TRIM = 0xb3a78c, BRICK = 0x6d473d, METAL = 0x9aa1a6, SEAM = 0x868e94, GLASS = 0x34424b, WOOD = 0x43332a, BAR = 0x4b4038, DIAL = 0xb9d2d0
const PANE = { em: [0.62, 0.46, 0.24] }, DIM = { em: [0.05, 0.05, 0.05] }

// s runs north along the street from the south-west corner, d from the front into the block
export function cityExecutive(spec, proj, uNight, ground = null) {
	const { xz, y, box } = plan(spec, proj, ground), kit = tools(xz), { m, flat, block, grow, turn, opening, pierced } = kit, FOOT = y - 3
	const v = (s, d, h) => { const [x, z] = xz(s, d); return [x, y + h, z] }, { walls: W, storeys: [G, F1, F2, H], middle: [m0, m1], front: D0, tower: [t0, t1, D1] } = spec, c = (m0 + m1) / 2
	const P = W.map(p => xz(...p)), within = (s, d) => { let i = false; for (let a = 0, b = W.length - 1; a < W.length; b = a++) if ((W[a][1] > d) !== (W[b][1] > d) && s < (W[b][0] - W[a][0]) * (d - W[a][1]) / (W[b][1] - W[a][1]) + W[a][0]) i = !i; return i }

	// ---------- the walls: grooved ground storey, bands, cornice, balustrade ----------
	block(P, FOOT, y + 1.9, TRIM, ASHLAR); m.wall(P, y + 1.9, y + G, PALE, RUSTIC, true); m.wall(P, y + G, y + H, PALE, ASHLAR, true)
	for (const [o, a, b, col] of [[0.12, 1.75, 1.95, TRIM], [0.25, G - 0.25, G + 0.2, TRIM], [0.12, F2 - 1.1, F2 - 0.85, TRIM], [0.2, H - 1.9, H - 1.6, TRIM], [0.45, H - 0.7, H - 0.35, TRIM], [0.75, H - 0.35, H, PALE]]) block(grow(P, o), y + a, y + b, col, PLAIN, TRIM)
	flat(P, y + H + 0.05, METAL)
	const N = W.length, side = i => { const p = W[i], q = W[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let n = [-u[1], u[0]]; if (!within(M[0] + n[0] * 0.3, M[1] + n[1] * 0.3)) n = [-n[0], -n[1]]; return { p, q, l, u, n, inn: [M[0] + n[0] * 5, M[1] + n[1] * 5], at: (k, o, h) => v(p[0] + u[0] * k - n[0] * o, p[1] + u[1] * k - n[1] * o, h) } }
	const balustrade = (w, a, b, h) => { const post = k => { const [x, , z] = w.at(k, -0.2, 0), g = 0.24; block([[x - g, z - g], [x + g, z - g], [x + g, z + g], [x - g, z + g]], y + h, y + h + 1.5, PALE, PLAIN, PALE) }, n = Math.max(1, Math.round((b - a) / 4.2)); for (let i = 0; i <= n; i++) post(a + (b - a) * i / n); m.quad(w.at(a, 0, h + 1.1), w.at(b, 0, h + 1.1), w.at(b, 0, h + 1.35), w.at(a, 0, h + 1.35), PALE, PLAIN); m.quad(w.at(a, 0, h + 1.35), w.at(b, 0, h + 1.35), w.at(b, -0.35, h + 1.35), w.at(a, -0.35, h + 1.35), PALE, { ...PLAIN, face: 1 }); m.quad(w.at(a, 0, h), w.at(b, 0, h), w.at(b, 0, h + 0.2), w.at(a, 0, h + 0.2), PALE, PLAIN); for (let k = a + 0.45; k < b - 0.3; k += 0.62) m.quad(w.at(k - 0.13, -0.1, h + 0.2), w.at(k + 0.13, -0.1, h + 0.2), w.at(k + 0.13, -0.1, h + 1.1), w.at(k - 0.13, -0.1, h + 1.1), TRIM, PLAIN) }
	// one opening of a wall; a window in its frame, with bars and, on the main floor, a small gable on brackets
	const put = (w, k, wide, a, b, col, o, out, square = true) => opening(w.p, w.q, w.inn, k, wide, y + a, y + b, col, o, { out, square })
	const window = (w, k, wide, a, b, gable = 0) => {
		put(w, k, wide + 0.56, a - 0.3, b + 0.32, TRIM, PLAIN, 0.07); put(w, k, wide + 0.8, a - 0.5, a - 0.28, PALE, PLAIN, 0.16); put(w, k, wide, a, b, GLASS, PANE, 0.1); put(w, k, 0.09, a, b, BAR, UNLIT, 0.13); put(w, k, wide, b - (b - a) * 0.33, b - (b - a) * 0.33 + 0.09, BAR, UNLIT, 0.13)
		if (gable) { const g = wide / 2 + 0.62, h = b + 0.42; m.quad(w.at(k - g, 0.3, h), w.at(k + g, 0.3, h), w.at(k + g, 0.3, h + 0.2), w.at(k - g, 0.3, h + 0.2), PALE, PLAIN); m.quad(w.at(k - g, 0, h + 0.2), w.at(k + g, 0, h + 0.2), w.at(k + g, 0.3, h + 0.2), w.at(k - g, 0.3, h + 0.2), PALE, { ...PLAIN, face: 1 }); if (gable > 1) { m.tri(w.at(k - g, 0.3, h + 0.2), w.at(k + g, 0.3, h + 0.2), w.at(k, 0.3, h + 1), PALE, CARVED); for (const f of [-1, 1]) m.quad(w.at(k + f * g, 0, h + 0.2), w.at(k + f * g, 0.3, h + 0.2), w.at(k, 0.3, h + 1), w.at(k, 0, h + 1), TRIM, { ...PLAIN, face: 1 }) } }
	}
	const bay = (w, k, rich) => { window(w, k, 1.35, 4, 6.9); window(w, k, 1.35, F1, F1 + 3.1, rich ? 2 : 1); window(w, k, 1.3, F2, F2 + 2.5) }
	// a corner bay: a pair of windows between pilasters
	const corner = (w, k) => { for (const f of [-0.95, 0.95]) { window(w, k + f, 1.2, 4, 6.9); window(w, k + f, 1.2, F1, F1 + 3.1); window(w, k + f, 1.2, F2, F2 + 2.5) } for (const f of [-2.65, 2.65]) { put(w, k + f, 0.85, G + 0.2, H - 1.9, TRIM, ASHLAR, 0.16); put(w, k + f, 1.1, H - 3, H - 1.9, TRIM, CARVED, 0.22) } const h = F1 + 3.45; m.tri(w.at(k - 2, 0.3, h), w.at(k + 2, 0.3, h), w.at(k, 0.3, h + 1), PALE, CARVED) }
	// a carved crest over a corner bay
	const crest = (w, k) => { const g = 1.9, h = H + 0.05, q = [[-g, 0], [g, 0], [g, 1.7], [0.9, 2.6], [0, 3.9], [-0.9, 2.6], [-g, 1.7]]; for (const o of [0.1, -0.7]) for (let i = 1; i < 6; i++) m.tri(w.at(k + q[0][0], o, h), w.at(k + q[i][0], o, h + q[i][1]), w.at(k + q[i + 1][0], o, h + q[i + 1][1]), PALE, CARVED); for (let i = 1; i < 7; i++) { const a = q[i], b = q[(i + 1) % 7]; m.quad(w.at(k + a[0], 0.1, h + a[1]), w.at(k + b[0], 0.1, h + b[1]), w.at(k + b[0], -0.7, h + b[1]), w.at(k + a[0], -0.7, h + a[1]), TRIM, PLAIN) } }
	for (let i = 0; i < N; i++) {
		const w = side(i), mid = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], street = Math.abs(w.n[1]) > 0.9 && mid[1] < 1, outer = mid[0] < 1 || mid[0] > spec.length - 1
		if (w.l < 3) continue
		if (street && mid[1] < D0 / 2) { balustrade(w, 0.2, w.l - 0.2, H); continue } // the raised middle has its own
		if (street) { // red brick between the windows; the corner bay at the outer end
			const e = mid[0] < c ? w.p[0] < w.q[0] : w.p[0] > w.q[0], at = k => e ? k : w.l - k, g = (w.l - 7) / 4
			corner(w, at(3.5)); crest(w, at(3.5)); for (const [a, b] of [[F1 - 0.55, F2 - 1.15], [F2 - 0.75, H - 2]]) put(w, at(7 + (w.l - 7.3) / 2), w.l - 7.5, a, b, BRICK, PLAIN, 0.04)
			for (let j = 0; j < 4; j++) { const k = at(7 + (j + 0.5) * g); put(w, k, 2.4, F1 - 0.55, F2 - 1.15, PALE, ASHLAR, 0.055); put(w, k, 2.2, F2 - 0.75, H - 2, PALE, ASHLAR, 0.055); bay(w, k, true) }
		} else if (outer) { corner(w, 3.5); corner(w, w.l - 3.5); const n = Math.round((w.l - 14) / 4.1); for (let j = 0; j < n; j++) bay(w, 7 + (j + 0.5) * (w.l - 14) / n, false); crest(w, mid[0] < 1 ? w.p[1] < w.q[1] ? 3.5 : w.l - 3.5 : w.p[1] < w.q[1] ? 3.5 : w.l - 3.5) } else { const n = Math.max(1, Math.round((w.l - 1.6) / 4)); for (let j = 0; j < n; j++) bay(w, 0.8 + (j + 0.5) * (w.l - 1.6) / n, false) }
		balustrade(w, 0.2, w.l - 0.2, H)
	}

	// ---------- the roofs: hipped metal, one pitch, so they meet in clean valleys ----------
	const hip = ([s0, s1, d0, d1], h, r) => { const i = 0.8, a = [s0 + i, s1 - i, d0 + i, d1 - i], k = Math.min(a[1] - a[0], a[3] - a[2]) / 2, A = [[a[0], a[2]], [a[1], a[2]], [a[1], a[3]], [a[0], a[3]]], B = [[a[0] + k, a[2] + k], [a[1] - k, a[2] + k], [a[1] - k, a[3] - k], [a[0] + k, a[3] - k]]; A.forEach((p, j) => { const l = (j + 1) % 4; m.quad(v(...p, h), v(...A[l], h), v(...B[l], h + k * r), v(...B[j], h + k * r), j % 2 ? SEAM : METAL, { ...DIM, face: 1 }) }) }
	for (const r of spec.roofs) hip(r, H + 0.1, 0.36)
	// round dormers in the front slopes
	for (const s of [10.5, 15.5, 20.5, spec.length - 20.5, spec.length - 15.5, spec.length - 10.5]) { block(box(s - 0.6, s + 0.6, 2.6, 5), y + H + 0.2, y + H + 2, METAL, DIM, SEAM); opening([s - 0.6, 2.6], [s + 0.6, 2.6], [s, 5], 0.6, 0.8, y + H + 0.8, y + H + 1.75, GLASS, PANE, { out: 0.05 }) }

	// ---------- the raised middle: two tall arched windows, a steep roof ----------
	const M = { ...side(W.findIndex((p, i) => p[1] < D0 + 0.5 && W[(i + 1) % N][1] < D0 + 0.5)) }, on = s => M.p[0] < M.q[0] ? s - M.p[0] : M.p[0] - s
	block(box(m0, m1, D0, 14), y + H, y + H + 1.4, PALE, ASHLAR, METAL); for (const [o, a, b] of [[0.3, 1.1, 1.5]]) block(box(m0 - o, m1 + o, D0 - o, 14 + o), y + H + a, y + H + b, TRIM, PLAIN, METAL)
	{ const a = [m0 + 0.5, m1 - 0.5, D0 + 0.5, 13.5], k = 2.2, h0 = H + 1.5, h1 = spec.roof, A = [[a[0], a[2]], [a[1], a[2]], [a[1], a[3]], [a[0], a[3]]], B = [[a[0] + k, a[2] + k], [a[1] - k, a[2] + k], [a[1] - k, a[3] - k], [a[0] + k, a[3] - k]]; A.forEach((p, j) => { const l = (j + 1) % 4; m.quad(v(...p, h0), v(...A[l], h0), v(...B[l], h1), v(...B[j], h1), j % 2 ? SEAM : METAL, DIM); m.strut(v(...B[j], h1 + 0.1), v(...B[l], h1 + 0.1), 0.14, SEAM, DIM) }); flat(B.map(p => xz(...p)), y + h1, METAL, DIM) }
	for (const f of [-1, 1]) {
		const s = c + f * ((t1 - t0) / 2 + (m1 - m0) / 2) / 2, k = on(s); put(M, k, 4.3, G + 0.2, 18.4, TRIM, PLAIN, 0.07, false); put(M, k, 3.7, G + 0.4, 18, PALE, CARVED, 0.1, false); put(M, k, 3, G + 0.5, 17.3, GLASS, PANE, 0.13, false); for (const o of [-0.75, 0, 0.75]) put(M, k + o, 0.12, G + 0.5, o ? 16.2 : 17, BAR, UNLIT, 0.16); for (const h of [12, 14.2]) put(M, k, 3, h, h + 0.16, BAR, UNLIT, 0.16)
		for (const o of [-0.95, 0.95]) window(M, k + o, 1.2, 4, 6.9); for (const o of [-2.75, 2.75]) put(M, k + o, 0.75, G + 0.2, H - 1.9, TRIM, ASHLAR, 0.16)
		block(box(s - 0.6, s + 0.6, D0 + 0.4, D0 + 2.6), y + H + 1.5, y + H + 3.3, METAL, DIM, SEAM); opening([s - 0.6, D0 + 0.4], [s + 0.6, D0 + 0.4], [s, D0 + 3], 0.6, 0.8, y + H + 2.1, y + H + 3.1, GLASS, PANE, { out: 0.05 })
	}

	// ---------- the tower: arches on three sides below and above, open through ----------
	const t = 1.3, h = t / 2, cd = (D1 + D0) / 2, wide = t1 - t0, deep = D0 - D1
	const stage = (y0, y1, a, b, sill, o) => { pierced(xz(t0, D1 + h), xz(t1, D1 + h), t, y0, y1, [[wide / 2, a, b, sill]], PALE, o); for (const s of [t0 + h, t1 - h]) pierced(xz(s, D1 + t), xz(s, D0), t, y0, y1, [[(deep - t) / 2, a - 0.2, b, sill]], PALE, o) }
	stage(FOOT, y + G, 3.5, y + 7, y + 0.02, { ...RUSTIC, round: true }); stage(y + G, y + H - 2, 3.7, y + 18.1, y + G + 1.2, { ...ASHLAR, round: true })
	block(box(t0, t1, D1, D0), y + G - 0.6, y + G + 0.2, TRIM, PLAIN, PAVE); block(box(t0 - 0.25, t1 + 0.25, D1 - 0.25, D0), y + G - 0.25, y + G + 0.25, TRIM, PLAIN, PAVE); flat(box(t0 + t, t1 - t, D1 + t, D0), y + 0.1, PAVE)
	for (const [o, a, b] of [[0, H - 2, H + 0.3], [0.35, H - 1.5, H - 1.1], [0.6, H - 0.5, H - 0.1], [0.95, H - 0.1, H + 0.35]]) block(box(t0 - o, t1 + o, D1 - o, D0 + 0.2), y + a, y + b, o ? TRIM : PALE, o ? PLAIN : ASHLAR, TRIM)
	const faces = [[[t0, D1], [t1, D1]], [[t0, D1], [t0, D0]], [[t1, D1], [t1, D0]]], C = [c, cd]
	faces.forEach(([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (const k of [1.1, l - 1.1]) { opening(p, q, C, k, 0.9, y + G + 0.4, y + H - 2.1, TRIM, ASHLAR, { out: 0.18, square: true }); opening(p, q, C, k, 1.2, y + H - 4.4, y + H - 2.3, PALE, CARVED, { out: 0.26, square: true }); opening(p, q, C, k, 0.9, y + 7.2, y + 8.2, TRIM, CARVED, { out: 0.08 }) } opening(p, q, C, l / 2, 1, y + 6.9, y + 8.1, PALE, CARVED, { out: 0.2, square: true }); opening(p, q, C, l / 2, 1, y + 18, y + 19.4, PALE, CARVED, { out: 0.2, square: true }) })
	// the round balcony, the way in under the tower and the door behind the loggia
	turn(xz(c, D1 + 0.2), [[0.2, y + 7.6], [0.9, y + 8.3], [1.9, y + 9], [2.15, y + 9.3], [2.15, y + 9.55]], TRIM, CARVED, 20); turn(xz(c, D1 + 0.2), [[2, y + 9.5], [2, y + 10.7], [2.15, y + 10.75], [2.15, y + 10.95], [1.85, y + 10.95], [1.85, y + 9.5]], PALE, PLAIN, 20); turn(xz(c, D1 + 0.2), [[2.1, y + 9.56], [0.01, y + 9.57]], PAVE, PLAIN, 20)
	{ const k = on(c); put(M, k, 3.1, 0.1, 5.4, PALE, PLAIN, 0.07, false); put(M, k, 2.5, 0.1, 5, GLASS, PANE, 0.1, false); put(M, k, 2.5, 0.1, 3.3, WOOD, UNLIT, 0.13); for (const o of [-0.62, 0.62]) put(M, k + o, 0.75, 1.3, 3, GLASS, PANE, 0.16); put(M, k, 0.08, 0.1, 3.3, BAR, UNLIT, 0.17); put(M, k, 2.7, G + 0.3, 16.4, PALE, PLAIN, 0.07, false); put(M, k, 2.1, G + 0.3, 15.9, GLASS, PANE, 0.1, false); for (const f of [-0.35, 0.35]) put(M, k + f, 0.1, G + 0.3, 15.2, BAR, UNLIT, 0.13) }
	// the clock's storey between scrolls, gables on its sides
	const sq = (r, a, b, col = PALE, o = ASHLAR) => block(box(c - r, c + r, cd - r, cd + r), y + a, y + b, col, o, TRIM), K = H + 0.35
	sq(3.3, K, K + 1.3); sq(3.45, K + 1.3, K + 1.55, TRIM, PLAIN); sq(2.2, K + 1.5, K + 5.4); sq(2.55, K + 5.3, K + 5.75, TRIM, PLAIN)
	for (const i of [-1, 1]) for (const j of [-1, 1]) { const o = xz(c + i * 2.9, cd + j * 2.9); turn(o, [[0.4, y + K + 1.5], [0.25, y + K + 1.9], [0.45, y + K + 2.4], [0.2, y + K + 2.9], [0.02, y + K + 3.3]], PALE, PLAIN, 8); block(box(c + i * 2 - 0.35, c + i * 2 + 0.35, cd + j * 2 - 0.35, cd + j * 2 + 0.35), y + K + 1.5, y + K + 5.3, TRIM, ASHLAR) }
	for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const n = 20, g = (a, h, o) => v(c + i * o + j * a, cd + j * o + i * a, h), disc = (r, col, u, o) => { for (let q = 0; q < n; q++) { const A = q / n * 2 * Math.PI, B = (q + 1) / n * 2 * Math.PI; m.tri(g(0, K + 3.6, o), g(Math.cos(A) * r, K + 3.6 + Math.sin(A) * r, o), g(Math.cos(B) * r, K + 3.6 + Math.sin(B) * r, o), col, u) } }; disc(1.15, TRIM, PLAIN, 2.26); disc(0.9, DIAL, { em: [0.55, 0.6, 0.5] }, 2.31); m.strut(g(0, K + 3.6, 2.34), g(0, K + 4.35, 2.34), 0.04, WOOD); m.strut(g(0, K + 3.6, 2.34), g(0.45, K + 3.35, 2.34), 0.05, WOOD); m.tri(g(-2.4, K + 5.75, 2.4), g(2.4, K + 5.75, 2.4), g(0, K + 7, 2.4), PALE, CARVED); for (const f of [-1, 1]) m.quad(g(f * 2.4, K + 5.75, 2.4), g(0, K + 7, 2.4), g(0, K + 7, 0), g(f * 2.4, K + 5.75, 0), TRIM, { ...PLAIN, face: 1 }) }
	// the belfry, the cupola, the flag
	const o = xz(c, cd), B = K + 6.5; turn(o, [[1.75, y + B - 0.8], [1.75, y + B + 0.4], [1.5, y + B + 0.5], [0.01, y + B + 0.5]], PALE, ASHLAR, 8); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, p = [o[0] + Math.cos(a) * 1.3, o[1] + Math.sin(a) * 1.3]; turn(p, [[0.24, y + B + 0.5], [0.2, y + B + 0.8], [0.18, y + B + 2.9], [0.3, y + B + 3.2]], PALE, PLAIN, 6) }
	turn(o, [[1.45, y + B + 3], [1.75, y + B + 3.2], [1.8, y + B + 3.55], [1.45, y + B + 3.65]], TRIM, PLAIN, 16); turn(o, [[1.45, y + B + 3.6], [1.35, y + B + 4.4], [0.95, y + B + 5.2], [0.45, y + B + 5.7], [0.4, y + B + 6.3], [0.5, y + B + 6.4], [0.05, y + B + 7]], METAL, DIM, 16)
	{ const z = B + 6.9, e = z + 6; m.strut(v(c, cd, z), v(c, cd, e), 0.06, TRIM); [0x3f9a55, 0xb8323e, 0x2f8fb5].forEach((col, i) => m.quad(v(c, cd, e - 1.5 + i * 0.45), v(c + 2.6, cd + 0.5, e - 1.6 + i * 0.45), v(c + 2.6, cd + 0.5, e - 1.15 + i * 0.45), v(c, cd, e - 1.05 + i * 0.45), col, { em: [0.1, 0.1, 0.1] })) }
	return m.mesh(oldStone(uNight, 0.5))
}

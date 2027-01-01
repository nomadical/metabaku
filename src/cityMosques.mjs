// Three mosques, from photos and aerial imagery (looked at 2026-12-28, not copied or traced), drawn with the Old City's
// stone kit:
// - the Martyrs' Mosque (1990s, Ottoman): a stepped stone body on OSM's outline, a lead dome on a windowed drum, the
//   mihrab's bay with its half dome to the south-south-west, a porch of three arches on the other side, two pencil minarets.
// - Sınıqqala, or the Muhammad Mosque (1078/79): a rough stone box with a round buttress, stone screens in the windows, a
//   toothed parapet and a stout minaret with a stalactite balcony. OSM has its point but no outline: it stands in the gap
//   the mapped houses leave, with the plan from the photos.
// - Bibiheybət (rebuilt in the 1990s): OSM's hall, three ribbed domes and two minarets over a paved terrace; tall
//   arched windows to the road, a portal to the terrace.
// Heights are read off the photos against the widths on the map, give or take two metres (Bibiheybət's hall and minarets:
// OSM's storeys). Guesses: Sınıqqala's back wall, Bibiheybət's ends and its terrace wall, all of the night lighting.
// The ground model slopes where Bibiheybət's shelf is level: its floor is set by the middle of the road side, so the hill
// covers the south-west corner of the terrace.
import { Mesher } from './stadiumMall.mjs?v=19'
import { baseOf } from './terrain.mjs?v=18'
import { stoneKit, stone, oldStone, dist, arch, STONE, PALE, TRIM, ROOF, PAVE, ASHLAR, LATTICE, CARVED, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const LEAD = 0x7d858b, LEAD_RIB = 0x6b7379, GLASS = 0x33424a, WOOD = 0x5e3222, OLD = 0xbfa87c, GOLD = 0xc9a24a, WHITE = 0xe6e2d8, BLUE = 0x4f86ad, RED = 0xa9806a
const PANE = { em: [0.75, 0.55, 0.28] }, DIM = { em: [0.05, 0.045, 0.035] }

// a mosque's own plan: s along the bearing `turn` from `at`, d to its right (hand -1: to its left), in metres
export function plan(spec, proj, ground) {
	const O = proj(...spec.at), a = spec.turn * Math.PI / 180, h = spec.hand ?? 1
	const xz = (s, d) => [O[0] + Math.sin(a) * s + Math.cos(a) * h * d, O[1] - Math.cos(a) * s + Math.sin(a) * h * d]
	const lift = ground ? Math.max(0, ground(...xz(...spec.level)) - baseOf(ground, spec.ring.map(p => proj(...p)))) : 0
	return { xz, y: lift, box: (s0, s1, d0, d1) => [xz(s0, d0), xz(s1, d0), xz(s1, d1), xz(s0, d1)] }
}
export function tools(xz) {
	const m = new Mesher(), kit = stoneKit(m)
	// a pointed (or square) opening set on the wall from p to q ([s, d] both), `out` of it on the side away from `inn`
	const opening = (p, q, inn, k, w, y0, y1, col, o = UNLIT, { out = 0.06, square = false } = {}) => {
		const A = xz(...p), B = xz(...q), I = xz(...inn), l = dist(A, B), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; let n = [-u[1], u[0]]
		if ((I[0] - A[0]) * n[0] + (I[1] - A[1]) * n[1] > 0) n = [u[1], -u[0]]
		const at = (t, y) => { const e = k + t * w / 2; return [A[0] + u[0] * e + n[0] * out, y, A[1] + u[1] * e + n[1] * out] }, rise = square ? 0 : w * 0.62, N = square ? 1 : 10
		for (let i = 0; i < N; i++) { const t0 = -1 + 2 * i / N, t1 = -1 + 2 * (i + 1) / N, h = t => y1 - rise + (square ? 0 : rise * arch(t)); m.quad(at(t0, y0), at(t1, y0), at(t1, h(t1)), at(t0, h(t0)), col, { ...o, uv: [[t0 * w / 2, 0], [t1 * w / 2, 0], [t1 * w / 2, h(t1) - y0], [t0 * w / 2, h(t0) - y0]] }) }
	}
	// a window or door in its frame
	const framed = (p, q, inn, k, w, y0, y1, frame, col, o, more = {}) => { opening(p, q, inn, k, w + 0.5, y0 - (more.sill ?? 0.25), y1 + 0.3, frame, PLAIN, { ...more, out: 0.05 }); opening(p, q, inn, k, w, y0, y1, col, o, { ...more, out: 0.1 }) }
	// a dome whose ribs stand out a little: r at the foot, `rise` high
	const ribbed = (at, r, y, rise, n, col, rib, o) => {
		const P = 10, pr = j => { const a = j / P * Math.PI / 2; return [r * Math.cos(a) * (1 - 0.05 * Math.sin(a)), y + rise * (0.93 * Math.sin(a) + 0.07 * (j / P) ** 6)] }
		for (let j = 0; j < P; j++) for (let i = 0; i < n; i++) {
			const [r0, y0] = pr(j), [r1, y1] = pr(j + 1), v = (R, h, k) => { const a = k / n * 2 * Math.PI, g = R * (k % 1 ? 1.035 : 1); return [at[0] + Math.cos(a) * g, h, at[1] + Math.sin(a) * g] }
			m.quad(v(r0, y0, i), v(r0, y0, i + 0.5), v(r1, y1, i + 0.5), v(r1, y1, i), col, o); m.quad(v(r0, y0, i + 0.5), v(r0, y0, i + 1), v(r1, y1, i + 1), v(r1, y1, i + 0.5), rib, o)
		}
		kit.turn(at, [[r * 0.05, y + rise - 0.1], [0.07, y + rise + 0.3], [0.16, y + rise + 0.5], [0.05, y + rise + 0.7], [0.01, y + rise + 1.3]], GOLD, PLAIN, 6)
	}
	// windows round a drum
	const slots = ([x, z], r, n, y0, y1, w, col, o) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI, e = w / 2 / r, R = r + 0.06, p = (b, y) => [x + Math.cos(b) * R, y, z + Math.sin(b) * R]; m.quad(p(a - e, y0), p(a + e, y0), p(a + e, y1 - w / 2), p(a - e, y1 - w / 2), col, o); m.tri(p(a - e, y1 - w / 2), p(a + e, y1 - w / 2), p(a, y1), col, o) } }
	// stalactites: rows of small blocks stepping out from r0 to r1
	const stalactites = ([x, z], r0, r1, y, rows, th, n, col) => { for (let j = 0; j < rows; j++) { const R = r0 + (r1 - r0) * (j + 1) / rows, y0 = y + j * th; kit.turn([x, z], [[r0 + (r1 - r0) * j / rows, y0], [R - 0.12, y0 + th]], TRIM, PLAIN, 24); for (let i = 0; i < n; i++) { const a = (i + j % 2 / 2) / n * 2 * Math.PI, e = Math.PI / n * 0.6, p = (b, g) => [x + Math.cos(b) * g, z + Math.sin(b) * g]; m.prism([p(a - e, R - 0.3), p(a - e, R), p(a + e, R), p(a + e, R - 0.3)], y0 + th * 0.25, y0 + th, col, PLAIN) } } }
	return { m, ...kit, opening, framed, ribbed, slots, stalactites }
}

// s runs from the mihrab's side to the porch, d to the right of it
export function martyrsMosque(spec, proj, uNight, ground = null) {
	const { xz, y, box } = plan(spec, proj, ground), { m, flat, block, turn, opening, framed, ribbed, slots } = tools(xz), FOOT = y - 3, C = xz(4.5, 0)
	const body = (s0, s1, d, h, o = {}) => { block(box(s0, s1, -d, d), FOOT, y + h - 0.35, STONE, ASHLAR, ROOF); block(box(s0 - 0.18, s1 + 0.18, -d - 0.18, d + 0.18), y + h - 0.35, y + h, TRIM, PLAIN, o.top ?? ROOF) }
	body(-6.5, -1.9, 3.6, 8.4); body(-2, 11.2, 7.5, 8.6); body(3, 11, 10, 7.2)
	block(box(-7, 11.8, -10.5, 10.5), FOOT, y + 0.25, TRIM, PLAIN, PAVE)
	// the eight-sided step, the drum, the lead dome; the half dome over the mihrab
	turn(C, [[6.6, y + 8.5], [6.6, y + 10], [5.1, y + 10.4]], STONE, ASHLAR, 8, Math.PI / 8 - spec.turn * Math.PI / 180); turn(C, [[5, y + 10.2], [5, y + 12.3]], STONE, ASHLAR, 16); turn(C, [[5.25, y + 12.3], [5.25, y + 12.6], [4.7, y + 12.7]], TRIM, PLAIN, 32)
	slots(C, 4.96, 16, y + 10.7, y + 12, 0.8, GLASS, PANE); ribbed(C, 4.75, y + 12.6, 3.9, 24, LEAD, LEAD_RIB, DIM)
	turn(xz(-2, 0), [[3, y + 8.4], [2.7, y + 9.3], [1.9, y + 10], [0.9, y + 10.35], [0.01, y + 10.45]], LEAD, DIM, 24)
	for (const [s, d] of [[-1, 6.4], [-1, -6.4]]) turn(xz(s, d), [[0.8, y + 8.6], [0.8, y + 9.3], [0.7, y + 9.7], [0.01, y + 10.2]], LEAD, DIM, 12)
	// the mihrab's bay: a round window over a tiled panel
	const A = [-6.5, -3.6], B = [-6.5, 3.6], I = [4.5, 0]
	framed(A, B, I, 3.6, 1.3, y + 2.4, y + 5.4, WHITE, BLUE, PLAIN, { square: true, sill: 0.3 }); opening(A, B, I, 3.6, 0.7, y + 2.9, y + 4.9, WHITE, PLAIN, { out: 0.14 })
	{ const c = [0, 1].map(r => Array.from({ length: 16 }, (_, i) => { const a = i / 8 * Math.PI, [x, z] = xz(-6.56 - r * 0.05, Math.cos(a) * (0.8 - r * 0.25)); return [x, y + 6.8 + Math.sin(a) * (0.8 - r * 0.25), z] })); c.forEach((P, r) => { for (let i = 1; i < 15; i++) m.tri(P[0], P[i], P[i + 1], r ? OLD : TRIM, r ? LATTICE : PLAIN) }) }
	// the walls: square windows below, stone screens under arches above
	const row = (p, q, list, up = true) => { for (const k of list) { framed(p, q, I, k, 1, y + 1.3, y + 3.2, WHITE, GLASS, PANE, { square: true }); if (up) framed(p, q, I, k, 1, y + 4.6, y + 6.4, TRIM, OLD, LATTICE) } }
	for (const d of [-1, 1]) { row([-2, d * 3.6], [-2, d * 7.5], [2]); row([3, d * 7.5], [3, d * 10], [1.25]); row([-2, d * 7.5], [3, d * 7.5], [2.5]); row([3, d * 10], [11, d * 10], [1.6, 3.6]) }
	// the porch: three wide glazed arches under small domes
	body(11.2, 14, 6, 6.2)
	for (let i = 0; i < 6; i++) block(box(13.9, 14.6 + i * 0.4, -5 - i * 0.2, 5 + i * 0.2), FOOT, y + 0.25 - i * 0.2, TRIM, PLAIN, PAVE)
	for (const k of [2, 6, 10]) { framed([14, -6], [14, 6], I, k, 3.1, y + 0.3, y + 5, WHITE, GLASS, PANE, { sill: 0 }); for (const e of [-0.52, 0.52]) opening([14, -6], [14, 6], I, k + e, 0.09, y + 0.3, y + 4.2, WOOD, UNLIT, { out: 0.14, square: true }); opening([14, -6], [14, 6], I, k, 3.1, y + 2.6, y + 2.75, WOOD, UNLIT, { out: 0.15, square: true }); const c = xz(12.6, k - 6); turn(c, [[1.4, y + 6.2], [1.4, y + 6.6]], STONE, PLAIN, 16); turn(c, [[1.45, y + 6.6], [1.25, y + 7.2], [0.75, y + 7.65], [0.01, y + 7.85]], LEAD, DIM, 16) }
	// the minarets: a square foot, a slanting shoulder, the shaft, one balcony, a lead cone
	for (const d of [-1, 1]) {
		const c = xz(8.7, d * 8.9); block(box(7.3, 10.1, d * 8.9 - 1.4, d * 8.9 + 1.4), FOOT, y + 8.6, STONE, ASHLAR)
		turn(c, [[1.9, y + 8.6], [1.1, y + 10.8], [1.2, y + 10.9], [1.2, y + 11.1], [1.05, y + 11.2], [0.98, y + 19]], STONE, ASHLAR, 12); turn(c, [[1, y + 19], [1.2, y + 19.4], [1.35, y + 19.45], [1.6, y + 20], [1.7, y + 20.05]], TRIM, CARVED, 16); turn(c, [[1.7, y + 20.05], [1.7, y + 21.1], [1.55, y + 21.1], [1.55, y + 20.1], [0.8, y + 20.1]], PALE, CARVED, 16)
		turn(c, [[0.88, y + 20.1], [0.85, y + 24.6], [1.02, y + 24.7], [1.02, y + 24.95]], STONE, ASHLAR, 12); turn(c, [[1.02, y + 24.95], [0.06, y + 29.3]], LEAD, DIM, 12); turn(c, [[0.05, y + 29.2], [0.14, y + 29.6], [0.05, y + 29.8], [0.01, y + 30.5]], GOLD, PLAIN, 6)
	}
	return m.mesh(stone(uNight))
}

// s runs along the front from the minaret, d into the building
export function siniqqala(spec, proj, uNight, ground = null) {
	const { xz, y } = plan(spec, proj, ground), { m, flat, turn, framed, opening, stalactites } = tools(xz), FOOT = y - 3, H = spec.wall
	const W = spec.walls, P = W.map(p => xz(...p)), n = W.length, I = [W.reduce((a, p) => a + p[0] / n, 0), W.reduce((a, p) => a + p[1] / n, 0)]
	m.wall(P, FOOT, y + H, OLD, ASHLAR, true); flat(P, y + H - 0.6, ROOF, PLAIN)
	// teeth along the parapet, pointed
	const tooth = (x, z, u, h) => { const p = (k, t) => [x + u[0] * k - u[1] * t, z + u[1] * k + u[0] * t], q = [p(-0.2, -0.13), p(0.2, -0.13), p(0.2, 0.13), p(-0.2, 0.13)]; m.wall(q, h, h + 0.3, OLD, PLAIN, true); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; m.tri([a[0], h + 0.3, a[1]], [b[0], h + 0.3, b[1]], [x, h + 0.55, z], OLD, PLAIN) } }
	P.forEach((a, i) => { const b = P[(i + 1) % n], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = Math.round(l / 0.55); for (let j = 0; j < k; j++) tooth(a[0] + (b[0] - a[0]) * (j + 0.5) / k, a[1] + (b[1] - a[1]) * (j + 0.5) / k, u, y + H) })
	// the round buttress in the front, with its own ring of teeth
	const [bs, br] = spec.buttress, B = xz(bs, 0.2); turn(B, [[br * 1.05, FOOT], [br, y + H + 0.1], [br + 0.08, y + H + 0.1], [br + 0.08, y + H + 0.3], [0.01, y + H + 0.3]], OLD, ASHLAR, 24)
	for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI; tooth(B[0] + Math.cos(a) * (br - 0.1), B[1] + Math.sin(a) * (br - 0.1), [-Math.sin(a), Math.cos(a)], y + H + 0.3) }
	// the front: the door by the minaret, screens over it and beyond the buttress
	const a = W[0], b = W[1], at = s => s - a[0], door = spec.door
	framed(a, b, I, at(door), 1.3, y, y + 2.3, TRIM, WOOD, UNLIT, { sill: 0 })
	for (const s of [door - 0.1, bs + br + 1.9]) { framed(a, b, I, at(s), 1.05, y + 5.1, y + 6.9, PALE, OLD, LATTICE, { square: true }); opening(a, b, I, at(s), 1.35, y + 7.1, y + 7.35, TRIM, PLAIN, { square: true, out: 0.18 }); framed(a, b, I, at(s) + 0.3, 0.5, y + 3.7, y + 4.6, TRIM, OLD, LATTICE, { sill: 0.1 }) }
	framed(W[3], W[2], I, dist(W[3], W[2]) * 0.72, 1.4, y + 1.2, y + 3.7, PALE, WOOD, UNLIT, { sill: 0 }) // the lane door, at the back
	// the minaret: tapering, a stalactite balcony, the stump of its lantern
	const c = xz(...spec.minaret), T = y + spec.top, F = T - 3.1
	turn(c, [[2.35, FOOT], [2.25, y + 1], [1.85, F - 1.2]], OLD, ASHLAR, 32); stalactites(c, 1.85, 2.35, F - 1.2, 3, 0.4, 20, OLD)
	turn(c, [[2.3, F], [2.3, F + 0.9], [2.12, F + 0.9], [2.12, F + 0.1], [1.2, F + 0.1]], PALE, LATTICE, 32); turn(c, [[1.35, F + 0.1], [1.3, T - 0.35], [1.4, T - 0.3], [1.4, T - 0.15], [1.1, T], [0.6, T + 0.25], [0.01, T + 0.35]], OLD, ASHLAR, 24)
	return m.mesh(oldStone(uNight))
}

// s runs north along the road, d from the road to the terrace
export function bibiHeybat(spec, proj, uNight, ground = null) {
	const { xz, y } = plan(spec, proj, ground), { m, flat, block, grow, turn, opening, framed, ribbed, slots, stalactites } = tools(xz), FOOT = y - 13, H = spec.hall, L = spec.length, D = spec.depth, I = [L / 2, D / 2]
	// the terrace: paving on a stone wall, a parapet with posts along its open sides
	const T = spec.terrace, Q = T.map(p => xz(...p)); m.wall(Q, FOOT, y, STONE, ASHLAR, true); flat(Q, y, RED, { k: 3, em: [0.05, 0.035, 0.02] })
	for (const [i, j] of spec.open) { const a = Q[i], b = Q[j], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], strip = (s0, s1, w, h0, h1, col) => { const p = (s, t) => [a[0] + u[0] * s - u[1] * t, a[1] + u[1] * s + u[0] * t]; block([p(s0, -w), p(s1, -w), p(s1, w), p(s0, w)], h0, h1, col, PLAIN, TRIM) }; strip(0, l, 0.2, y - 0.4, y + 0.95, PALE); const n = Math.max(1, Math.round(l / 4)); for (let k = 0; k <= n; k++) strip(l * k / n - 0.35, l * k / n + 0.35, 0.36, y - 0.4, y + 1.35, STONE) }
	// the hall: its middle bay comes forward to the road with cut corners
	const [b0, b1] = spec.bay, e = 2.4, R = [[0, e], [b0, e], [b0 + 2, 0], [b1 - 2, 0], [b1, e], [L, e], [L, D], [0, D]], P = R.map(p => xz(...p))
	block(P, FOOT, y + H - 1, PALE, ASHLAR); const C = grow(P, 0.25); m.wall(C, y + H - 1, y + H - 0.55, TRIM, CARVED, true); m.wall(C, y + H - 0.55, y + H + 0.5, PALE, CARVED, true); m.wall(P, y + 0, y + 0.9, TRIM, PLAIN, true); flat(C, y + H, ROOF, PLAIN)
	const tall = (p, q, list, w = 1.9) => { for (const k of list) { framed(p, q, I, k, w, y + 1.7, y + 9.2, TRIM, GLASS, PANE); for (const t of [-0.33, 0.33]) opening(p, q, I, k + t * w / 2, 0.08, y + 1.7, y + 8.4, WOOD, UNLIT, { out: 0.13, square: true }); for (const h of [3.6, 5.6, 7.4]) opening(p, q, I, k, w, y + h, y + h + 0.1, WOOD, UNLIT, { out: 0.13, square: true }) } }
	const even = (l, n) => Array.from({ length: n }, (_, i) => l * (i + 0.5) / n)
	tall(R[0], R[1], even(b0, 3)); tall(R[1], R[2], [dist(R[1], R[2]) / 2], 1.5); tall(R[2], R[3], even(b1 - b0 - 4, 3)); tall(R[3], R[4], [dist(R[3], R[4]) / 2], 1.5); tall(R[4], R[5], even(L - b1, 5)); tall(R[5], R[6], even(D - e, 3)); tall(R[7], R[0], even(D - e, 3))
	// to the terrace: three windows each side of a tall portal
	const c = spec.portal; for (const k of [5.5, 11, 16.5]) for (const f of [-1, 1]) if (c + f * k > 1.5 && c + f * k < L - 1.5) tall(R[7], R[6], [c + f * k], 2.1)
	const F = D + 1.4, p0 = [c - 4.6, F], p1 = [c + 4.6, F]; block([xz(c - 4.6, D - 1), xz(c + 4.6, D - 1), xz(...p1), xz(...p0)], y - 0.3, y + H + 2.4, PALE, ASHLAR); block([xz(c - 4.8, D - 1.2), xz(c + 4.8, D - 1.2), xz(c + 4.8, F + 0.2), xz(c - 4.8, F + 0.2)], y + H + 2.4, y + H + 2.9, TRIM, CARVED)
	opening(p0, p1, I, 4.6, 7.8, y + 0.2, y + H + 1.7, TRIM, CARVED, { square: true, out: 0.05 }); opening(p0, p1, I, 4.6, 6, y + 0.2, y + 11.4, PALE, PLAIN, { out: 0.1 }); opening(p0, p1, I, 4.6, 5.2, y + 0.2, y + 10.7, TRIM, CARVED, { out: 0.14 }); framed(p0, p1, I, 4.6, 2.6, y + 0.2, y + 8.2, PALE, GLASS, PANE, { sill: 0 }); opening(p0, p1, I, 4.6, 2.6, y + 0.2, y + 8.2, GLASS, PANE, { out: 0.22 }); opening(p0, p1, I, 4.6, 2.2, y + 0.2, y + 3, WOOD, UNLIT, { out: 0.26, square: true })
	// the domes on their drums
	for (const [s, d, r, up] of spec.domes) { const o = xz(s, d), z = y + H; turn(o, [[r + 0.5, z - 0.2], [r + 0.5, z + 0.8 + up], [r + 0.05, z + 0.9 + up], [r + 0.05, z + 2.9 + up], [r + 0.35, z + 3 + up], [r + 0.35, z + 3.3 + up], [r, z + 3.4 + up]], PALE, ASHLAR, 32); slots(o, r + 0.05, 16, z + 1.2 + up, z + 2.7 + up, 0.85, GLASS, PANE); ribbed(o, r, z + 3.3 + up, r * 1.12, 28, PALE, TRIM, PLAIN) }
	// the minarets: an eight-sided foot as high as the hall, the shaft, a stalactite balcony, a lantern with a cap
	for (const [s, d] of spec.minarets) {
		const o = xz(s, d), M = y + spec.minaret, G = M - 5; turn(o, [[2.8, FOOT], [2.8, y + H - 0.6], [3, y + H - 0.5], [3, y + H], [2.6, y + H + 0.1], [1.9, y + H + 3]], PALE, ASHLAR, 8); turn(o, [[1.9, y + H + 2.9], [1.65, G - 1.5]], PALE, ASHLAR, 24); turn(o, [[1.7, G - 2.4], [1.75, G - 2.3], [1.72, G - 1.5]], TRIM, CARVED, 24)
		stalactites(o, 1.65, 2.3, G - 1.5, 4, 0.38, 18, PALE); turn(o, [[2.35, G], [2.35, G + 0.15], [1.2, G + 0.15]], TRIM, PLAIN, 24); turn(o, [[2.25, G + 0.15], [2.25, G + 1.15]], 0x5a5248, LATTICE, 24)
		turn(o, [[1.3, G + 0.15], [1.25, M - 1.6], [1.45, M - 1.5], [1.45, M - 1.2]], PALE, ASHLAR, 20); turn(o, [[1.35, M - 1.2], [1.2, M - 0.6], [0.7, M - 0.15], [0.01, M]], PALE, PLAIN, 20); turn(o, [[0.06, M - 0.1], [0.14, M + 0.3], [0.01, M + 1]], GOLD, PLAIN, 6)
	}
	return m.mesh(stone(uNight))
}

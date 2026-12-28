// JW Marriott Absheron (2012), Azadlıq square, from Street View panoramas from the avenue (south-west, south, east) and
// Wikimedia Commons photos (looked at 2026-12-27, not copied or traced) on OSM's outline. The outline is the podium
// with its round corners; its long straight side, towards the square, is the tower's front.
//
// The tower is a slab with two round ends. Curved balconies run round each end on every floor; between them the front
// is one sheet of glass framed by two stone piers. A flat white ring crowns it, reaching out over the balconies and
// open slats over the glass. In front of it stand a stone plinth of shops along the avenue, a glass hall on top under a
// long white canopy, and the stone block with the hotel's name (the lettering is not drawn).
// Sizes measured from two panoramas and the outline, good to a couple of metres. The back is not seen in any photo
// used: its middle is assumed to be plain stone.
import { Mesher, material } from './stadiumMall.mjs?v=17'

const STONE = 0xc4b598, WHITE = 0xd6cdba, UNDER = 0xb9b2a3, GLASS = 0x43565a, RAIL = 0x8fa5a3, ROOF = 0xa9a59c, DARK = 0x2f3a40, POOL = 0x3f9fc4
const GOLD = [0.5, 0.36, 0.16] // the balconies' edges are lit at night

// one end of the slab as [n, s, nx, ns]: n metres in from the front, s from its middle; and the way out from there
function end(side, from, back, { front, depth, tip }) {
	const R = depth / 2, c = tip - R, out = [[front, side * from, -1, 0]]
	for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI; out.push([front + R - R * Math.cos(a), side * (c + R * Math.sin(a)), -Math.cos(a), side * Math.sin(a)]) }
	out.push([front + depth, side * back, 1, 0])
	return out
}

export function marriott(spec, proj, uNight) {
	const xz = ([lon, lat]) => proj(lon, lat), P = spec.ring.slice(0, -1).map(xz), m = new Mesher()
	const C = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])
	// the front: the outline's longest side
	const L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), i = L.indexOf(Math.max(...L)), A = P[i], B = P[(i + 1) % P.length]
	const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], a = [(B[0] - A[0]) / L[i], (B[1] - A[1]) / L[i]], half = L[i] / 2
	const inw = (C[0] - M[0]) * -a[1] + (C[1] - M[1]) * a[0] > 0 ? [-a[1], a[0]] : [a[1], -a[0]]
	const at = (n, s) => [M[0] + inw[0] * n + a[0] * s, M[1] + inw[1] * n + a[1] * s]
	const up = (p, y) => [p[0], y, p[1]]
	const strip = (E, d0, d1, y, col, o) => { for (let k = 0; k + 1 < E.length; k++) { const p = (e, d) => up(at(e[0] + e[2] * d, e[1] + e[3] * d), y); m.quad(p(E[k], d0), p(E[k + 1], d0), p(E[k + 1], d1), p(E[k], d1), col, o) } }
	const line = (E, d) => E.map(e => at(e[0] + e[2] * d, e[1] + e[3] * d))

	// podium: the whole outline, glazed below, stone above, a terrace with the pool on top
	const { podium, plinth, hall, floors, h } = spec, FOOT = -6, TOP = h - 1.6, step = (TOP - 4.6 - podium) / floors
	m.wall(P, FOOT, 0, STONE, {}, true)
	m.wall(P, 0, 9.5, GLASS, { k: 8 }, true)
	m.wall(P, 9.5, podium + 0.9, STONE, {}, true)
	for (let k = 0; k < P.length; k++) m.tri(up(C, podium), up(P[k], podium), up(P[(k + 1) % P.length], podium), ROOF, { face: 1 })
	m.cap([at(34, -28), at(39, -28), at(39, -13), at(34, -13)], podium + 0.15, POOL, { em: [0.03, 0.16, 0.2] })

	// the tower: per floor a slab edge, its two sides, a glass rail and the rooms' glass set back behind it
	const slab = { front: -1.5, depth: 30, tip: spec.tip }, ends = [end(-1, half + 1.6, 6, slab), end(1, half + 1.6, 6, slab)], IN = -1.9, T = 0.55
	for (const E of ends) {
		const edge = line(E, 0), rooms = line(E, IN)
		m.wall(rooms, podium, TOP, GLASS, { k: 8 })
		for (let f = 1; f <= floors; f++) {
			const y = podium + f * step
			m.wall(edge, y - T, y, WHITE, { em: GOLD })
			m.wall(line(E, -0.12), y, y + 0.95, RAIL)
			strip(E, IN, 0, y, UNDER, { face: 1 })
			strip(E, IN, 0, y - T, UNDER, { face: -1, em: [0.16, 0.12, 0.06] })
		}
	}
	// between the ends: glass framed by the piers in front, plain stone behind
	const box = (n0, n1, s0, s1, y0, y1, col, o, top) => m.prism([at(n0, s0), at(n1, s0), at(n1, s1), at(n0, s1)], y0, y1, col, o, top)
	m.wall([at(0.2, -half), at(0.2, half)], podium, TOP - 1.5, 0x4a6068, { k: 8 })
	for (const s of [-1, 1]) box(-1.1, 6, s * (half - 0.6), s * (half + 2), FOOT, TOP, STONE, { em: [0.1, 0.075, 0.04] })
	m.wall([at(27.6, -7), at(27.6, 7)], podium, TOP, STONE)
	for (const s of [-1, 1]) box(24, 28.9, s * 5.2, s * 7, podium, TOP, STONE)

	// the roof, lower inside the ring, with two plant rooms; the ring, solid but for the slats over the front glass
	const all = [...ends[0].toReversed(), ...ends[1]], n = all.length, ringAt = (e, d) => at(e[0] + e[2] * d, e[1] + e[3] * d), mid = at(13.5, 0)
	const R1 = 2.6, R0 = -5
	for (let k = 0; k < n; k++) {
		const e = all[k], g = all[(k + 1) % n], slats = k === n - 1 ? false : e[0] < 0 && g[0] < 0 && e[1] * g[1] < 0
		m.tri(up(mid, TOP - 1.6), up(ringAt(e, IN), TOP - 1.6), up(ringAt(g, IN), TOP - 1.6), ROOF, { face: 1 })
		m.wall([ringAt(e, R1), ringAt(g, R1)], TOP, h, WHITE, { em: [0.42, 0.31, 0.15] })
		m.wall([ringAt(e, R0), ringAt(g, R0)], TOP - 1.6, h, WHITE)
		if (!slats) for (const [y, face, em] of [[h, 1, [0, 0, 0]], [TOP, -1, [0.3, 0.22, 0.1]]]) m.quad(up(ringAt(e, R0), y), up(ringAt(g, R0), y), up(ringAt(g, R1), y), up(ringAt(e, R1), y), face > 0 ? WHITE : UNDER, { face, em })
	}
	const S = Math.round((2 * half + 3) / 1.6)
	for (let k = 0; k <= S; k++) { const s = -half - 1.5 + k * (2 * half + 3) / S; box(-1.5 - R1, 3.5, s - 0.2, s + 0.2, TOP + 0.2, h - 0.1, WHITE) }
	for (const s of [-1, 1]) box(8, 19, s * 11, s * 25, TOP - 1.6, h + 1.4, WHITE, {}, ROOF)

	// before the tower: the shops, the hall on their roof, its canopy, the block with the name
	const shops = spec.shops.map(xz), glass = spec.glass.map(xz), canopy = spec.canopy.map(xz), block = spec.block.map(xz)
	m.wall(shops, FOOT, plinth + 1, STONE, {}, true); m.cap(shops, plinth, ROOF)
	const [q0, q1] = shops, sl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), sc = shops.reduce((t, p) => [t[0] + p[0] / shops.length, t[1] + p[1] / shops.length], [0, 0])
	let o = [(q1[1] - q0[1]) / sl, (q0[0] - q1[0]) / sl]; if (o[0] * (sc[0] - q0[0]) + o[1] * (sc[1] - q0[1]) > 0) o = [-o[0], -o[1]]
	for (let d = 1.5; d + 5 < sl; d += 6.4) { const w = e => [q0[0] + (q1[0] - q0[0]) * e / sl + o[0] * 0.08, q0[1] + (q1[1] - q0[1]) * e / sl + o[1] * 0.08]; m.wall([w(d), w(d + 5)], 0, 4.8, DARK, { em: [0.75, 0.6, 0.38] }) }
	m.wall(glass, plinth, plinth + 3.4, WHITE, {}, true)
	m.wall(glass, plinth + 3.4, hall, GLASS, { k: 8 }, true)
	m.wall(canopy, hall, hall + 1, WHITE, { em: [0.2, 0.15, 0.08] }, true); m.cap(canopy, hall + 1, WHITE); m.cap(canopy, hall, UNDER, { face: -1, em: [0.2, 0.15, 0.08] })
	m.prism(block, FOOT, hall + 0.6, STONE, { em: [0.1, 0.075, 0.04] }, ROOF)
	return m.mesh(material(uNight))
}

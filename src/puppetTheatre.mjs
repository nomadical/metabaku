// The Puppet Theatre, built as the Phenomenon cinema in 1910, on the edge of the Boulevard: from street panoramas, photos
// of the front and the long south-west side, and aerial imagery (looked at 2026-12-28, not copied or traced) on OSM's
// outline, with the front bay and the cut corners towards the sea added.
//
// A cream palace of one tall floor on a sandstone base: white pilasters, windows in white frames under a cartouche, a
// deep cornice on brackets and a balustrade with urn-topped posts all the way round. The front to the avenue has a bay in
// the middle with an arched door and round steps, and a grey dome with a needle behind each side of it. The back half has
// two floors of small windows; its door to the sea stands on a high landing with stairs along the wall.
// Heights are from the panoramas, scaled by the front's length on the map, give or take a metre. Guesses: the north-east side's windows (seen only at night), the
// second flight of the seaward stairs (one is seen), the roof behind the balustrade in detail.
import * as THREE from 'three'
import { Mesher, material } from './stadiumMall.mjs?v=18'
import { baseOf } from './terrain.mjs?v=17'

const WALL = 0xd9c594, WHITE = 0xe9e6dc, STONE = 0xbfa477, GLASS = 0x2b2f33, FRAME = 0x5b3526, DOOR = 0x7a3a22, ZINC = 0x76858a, ROOF = 0xa9a79f, RELIEF = 0xbdb298
const FOOT = -3, BASE = 1.9, TOP = 7.7, CORNICE = 9.8, RAIL = 10.9
// lamps at the foot of the walls: warm on the plaster, paler on the pilasters and the cornice
const WARM = [0.17, 0.13, 0.07], PALE = [0.24, 0.23, 0.21], LIT = [0.5, 0.38, 0.2]

// the wall that starts at each corner of spec.ring
const SOUTHWEST = 0, SIDE = 2, CORNER = 3, SEA = 6, BACK = 10, NORTHEAST = 12, FRONT_L = 13, BAY = 15, FRONT_R = 17

export function puppetTheatre(spec, proj, uNight, ground = null) {
	const P = spec.ring.slice(0, -1).map(p => proj(...p)), n = P.length, m = new Mesher()
	const turn = Math.sign(P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1] }, 0))
	const E = P.map((a, i) => { const b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, L, u, o: [u[1] * turn, -u[0] * turn] } })
	// it stands level with the pavement before the front door
	const xz = (e, s, o) => [E[e].a[0] + E[e].u[0] * s + E[e].o[0] * o, E[e].a[1] + E[e].u[1] * s + E[e].o[1] * o]
	const lift = ground ? Math.max(0, ground(...xz(BAY, E[BAY].L / 2, 2)) - baseOf(ground, P)) : 0
	// s along wall e, o out from it
	const at = (e, s, o, y) => { const q = xz(e, s, o); return [q[0], y + lift, q[1]] }
	const box = (e, s0, s1, o0, o1, y0, y1, col, em = WARM, top = col) => m.prism([xz(e, s0, o0), xz(e, s1, o0), xz(e, s1, o1), xz(e, s0, o1)], y0 + lift, y1 + lift, col, { em }, top)
	const panel = (e, s0, s1, o, y0, y1, col, em) => m.quad(at(e, s0, o, y0), at(e, s1, o, y0), at(e, s1, o, y1), at(e, s0, o, y1), col, { em })
	// the walls' outline moved out by o, mitred at the corners
	const ring = o => E.map((e, i) => { const p = E[(i + n - 1) % n], k = 1 + p.o[0] * e.o[0] + p.o[1] * e.o[1], f = o / Math.max(k, 0.5); return [e.a[0] + (p.o[0] + e.o[0]) * f, e.a[1] + (p.o[1] + e.o[1]) * f] })
	const flat = (A, B, y, col, face, em) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad([A[i][0], y + lift, A[i][1]], [A[j][0], y + lift, A[j][1]], [B[j][0], y + lift, B[j][1]], [B[i][0], y + lift, B[i][1]], col, { face, em }) } }
	const band = (o, y0, y1, col, em = PALE) => { const R = ring(o); m.wall(R, y0 + lift, y1 + lift, col, { em }, true); flat(P, R, y0, col, -1, em); flat(P, R, y1, col, 1, em) }

	// walls, string course, cornice
	band(0.12, FOOT, BASE, STONE, WARM); m.wall(P, BASE + lift, CORNICE + lift, WALL, { em: WARM }, true)
	band(0.1, TOP + 0.25, TOP + 0.55, WHITE); band(0.3, 9.2, 9.45, WHITE); band(0.62, 9.45, CORNICE, WHITE)
	// a flat roof inside the balustrade, a low hipped one over the hall
	const deck = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), [])
	for (const t of deck) m.tri(...t.map(i => [P[i][0], CORNICE + 0.1 + lift, P[i][1]]), ROOF, { face: 1 })
	const [h0, h1, d0, d1] = [4.5, 24, -4, -19.5], c = (d0 + d1) / 2, r = (d0 - d1) / 2, y0 = CORNICE + 0.3, y1 = 12
	const H = [at(0, h0, d0, y0), at(0, h1, d0, y0), at(0, h1, d1, y0), at(0, h0, d1, y0)], K = [at(0, h0 + r, c, y1), at(0, h1 - r, c, y1)]
	m.quad(H[0], H[1], K[1], K[0], ZINC, { face: 1 }); m.quad(H[2], H[3], K[0], K[1], ZINC, { face: 1 }); m.tri(H[1], H[2], K[1], ZINC, { face: 1 }); m.tri(H[3], H[0], K[0], ZINC, { face: 1 })

	const urn = (e, s) => { box(e, s - 0.36, s + 0.36, -0.42, 0.24, CORNICE, RAIL + 0.15, WHITE, PALE); box(e, s - 0.44, s + 0.44, -0.5, 0.32, RAIL + 0.15, RAIL + 0.3, WHITE, PALE); const q = [[-0.3, -0.36], [0.3, -0.36], [0.3, 0.18], [-0.3, 0.18]].map(([a, b]) => at(e, s + a, b, RAIL + 0.3)), t = at(e, s, -0.09, RAIL + 0.75); q.forEach((p, i) => m.tri(p, q[(i + 1) % 4], t, WHITE, { em: PALE })) }
	const pilaster = (e, s) => {
		box(e, s - 0.48, s + 0.48, 0, 0.3, BASE, BASE + 0.45, WHITE, PALE); box(e, s - 0.36, s + 0.36, 0, 0.2, BASE + 0.45, TOP - 0.55, WHITE, PALE)
		box(e, s - 0.42, s + 0.42, 0, 0.28, TOP - 0.55, TOP - 0.2, RELIEF, PALE); box(e, s - 0.54, s + 0.54, 0, 0.36, TOP - 0.2, TOP + 0.25, WHITE, PALE)
		box(e, s - 0.2, s + 0.2, 0, 0.34, TOP + 0.6, 9.2, RELIEF, PALE); urn(e, s)
	}
	const pane = (e, s, w, y0, y1, o = 0.03, on = 0.45) => {
		const k = Math.abs(Math.sin(e * 7.13 + s * 12.9898 + y0) * 43758.5453) % 1
		box(e, s - w / 2 - 0.09, s + w / 2 + 0.09, 0, o, y0 - 0.09, y1 + 0.09, FRAME); panel(e, s - w / 2, s + w / 2, o + 0.02, y0, y1, GLASS, k < on ? LIT : [0, 0, 0])
		box(e, s - 0.035, s + 0.035, o, o + 0.05, y0, y1, FRAME); if (y1 - y0 > 2) box(e, s - w / 2, s + w / 2, o, o + 0.05, y0 + (y1 - y0) * 0.6, y0 + (y1 - y0) * 0.6 + 0.09, FRAME)
	}
	const disc = (e, s, o, y, rs, ry, col, a0 = 0, a1 = Math.PI * 2, em = PALE) => { const N = 12; for (let i = 0; i < N; i++) { const p = j => { const t = a0 + (a1 - a0) * j / N; return at(e, s + Math.cos(t) * rs, o, y + Math.sin(t) * ry) }; m.tri(at(e, s, o, y), p(i), p(i + 1), col, { em }) } }
	// a tall window in its white frame, a cartouche over it; blind: the frame alone
	const grand = (e, s, w, blind = false, side = 0.5) => {
		const f = w / 2 + side
		box(e, s - f, s + f, 0, 0.12, BASE, 7.25, WHITE, PALE); box(e, s - f - 0.1, s + f + 0.1, 0, 0.26, BASE, BASE + 0.22, WHITE, PALE)
		if (blind) box(e, s - w / 2, s + w / 2, 0.1, 0.14, BASE + 0.35, 5.6, RELIEF, PALE); else pane(e, s, w, BASE + 0.3, 5.6, 0.16, 0.7)
		box(e, s - f + 0.12, s + f - 0.12, 0, 0.24, 5.75, 5.9, WHITE, PALE); box(e, s - f, s + f, 0, 0.32, 7.02, 7.25, WHITE, PALE)
		const c = Math.min(0.42, f - 0.2); box(e, s - c, s + c, 0.1, 0.26, 5.95, 7.02, RELIEF, PALE); disc(e, s, 0.29, 6.48, c * 0.8, 0.42, WHITE); disc(e, s, 0.32, 6.48, c * 0.4, 0.2, RELIEF); disc(e, s, 0.33, 7.02, f * 0.6, 0.34, WHITE, 0, Math.PI)
	}

	// brackets under the cornice; the balustrade, its posts over the pilasters and at the corners
	for (let e = 0; e < n; e++) {
		const { L } = E[e]
		for (let s = 0.3; s < L - 0.1; s += 0.62) box(e, s - 0.1, s + 0.1, 0.28, 0.54, 9.17, 9.45, WHITE, PALE)
		box(e, 0, L, -0.3, 0.12, CORNICE, CORNICE + 0.28, WHITE, PALE); box(e, 0, L, -0.26, 0.08, RAIL - 0.2, RAIL, WHITE, PALE)
		for (let s = 0.2; s < L; s += 0.36) box(e, s - 0.08, s + 0.08, -0.17, -0.01, CORNICE + 0.28, RAIL - 0.2, WHITE, PALE)
	}

	// the front: two windows, the bay, one window
	for (const s of [0.55, 6.1, 10.2]) pilaster(FRONT_L, s)
	for (const s of [3.3, 8.15]) grand(FRONT_L, s, 1.35)
	for (const s of [0.6, E[FRONT_R].L - 0.55]) pilaster(FRONT_R, s)
	grand(FRONT_R, E[FRONT_R].L / 2, 1.35)
	const mid = E[BAY].L / 2, sill = 0.85
	for (const s of [-4.75, -2.2, 2.2, 4.75]) pilaster(BAY, mid + s)
	for (const s of [-3.48, 3.48]) grand(BAY, mid + s, 0.85, false, 0.38)
	const arch = (e, s, y0, spring, top) => {
		const w = 1.5
		box(e, s - w, s + w, 0, 0.2, y0, spring, WHITE, PALE); for (let i = 0; i < 12; i++) { const p = (j, o) => at(e, s + Math.cos(j / 12 * Math.PI) * w, o, spring + Math.sin(j / 12 * Math.PI) * w); m.quad(p(i, 0), p(i + 1, 0), p(i + 1, 0.2), p(i, 0.2), WHITE, { em: PALE }) }
		disc(e, s, 0.2, spring, w, w, WHITE, 0, Math.PI); disc(e, s, 0.22, spring, w - 0.35, w - 0.35, WALL, 0, Math.PI)
		box(e, s - 0.95, s + 0.95, 0.1, 0.3, y0, top + 0.2, WHITE, PALE); box(e, s - 0.78, s + 0.78, 0.2, 0.34, y0, top, DOOR)
		box(e, s - 0.02, s + 0.02, 0.34, 0.36, y0, top, FRAME); for (let k = 0; k < 4; k++) for (const q of [-0.4, 0.4]) panel(e, s + q - 0.2, s + q + 0.2, 0.355, y0 + 0.45 + k * (top - y0) / 4.4, y0 + 0.95 + k * (top - y0) / 4.4, GLASS, LIT)
	}
	arch(BAY, mid, sill, 5.45, 4.3)
	disc(BAY, mid, 0.3, 5.6, 0.86, 1.05, RELIEF); disc(BAY, mid, 0.34, 5.6, 0.62, 0.8, WHITE); disc(BAY, mid, 0.37, 5.6, 0.34, 0.46, RELIEF)
	for (const s of [-2.2, 2.2]) panel(BAY, mid + s - 0.3, mid + s + 0.3, 0.33, 2.7, 3.4, 0x3c4038, WARM)
	for (let k = 0; k < 6; k++) { // round steps
		const a = 2.7 + k * 0.42, d = 0.75 + k * 0.32, Q = Array.from({ length: 15 }, (_, i) => xz(BAY, mid + Math.cos(i / 14 * Math.PI) * a, 0.1 + Math.sin(i / 14 * Math.PI) * d))
		m.prism(Q, FOOT + lift, sill - k * 0.14 + lift, STONE, { em: WARM })
	}

	// the long side: a blind frame by the avenue, then a tall window under a small one in every bay, the door in the middle
	for (const s of [0.63, 4.38, 5.74, 8.08, 10.48, 12.93, 16.11, 18.51, 20.96, 23.31]) pilaster(SOUTHWEST, s)
	grand(SOUTHWEST, 2.5, 1.2, true)
	for (const s of [6.9, 9.28, 11.7, 17.31, 19.73, 22.13]) { pane(SOUTHWEST, s, 0.95, BASE + 0.1, 5); pane(SOUTHWEST, s, 1, 6.9, 8.4) }
	for (const s of [13.87, 15.18]) pane(SOUTHWEST, s, 0.75, 6.9, 8.4)
	box(SOUTHWEST, 13.55, 15.5, 0.1, 0.18, 0.45, 5, FRAME); box(SOUTHWEST, 13.65, 15.4, 0.1, 0.24, 0.45, 4.9, DOOR); box(SOUTHWEST, 14.5, 14.55, 0.2, 0.27, 0.45, 4.9, FRAME)
	for (let k = 0; k < 3; k++) box(SOUTHWEST, 13.2 - k * 0.3, 15.85 + k * 0.3, 0, 0.6 + k * 0.32, FOOT, 0.45 - k * 0.15, STONE)

	// the back half: two floors of small windows, cellar windows in the base
	const small = (e, s, cellar = false) => { pane(e, s, 0.95, 3.3, 5); pane(e, s, 1, 6.9, 8.4); if (cellar) panel(e, s - 0.42, s + 0.42, 0.14, 0.45, 1.3, GLASS, [0, 0, 0]) }
	const row = (e, k, cellar) => { for (let i = 0; i < k; i++) small(e, E[e].L * (i + 0.5) / k, cellar && i % 2 === 1) }
	row(SIDE, 4, true); for (const t of [0.02, 0.5, 0.98]) pilaster(SIDE, 0.4 + (E[SIDE].L - 0.8) * t)
	row(CORNER, 1); pilaster(CORNER + 1, 0.45); row(CORNER + 2, 1, true)
	row(SEA + 1, 1, true); row(SEA + 3, 1); row(BACK, 4, true); for (const t of [0.05, 0.5, 0.95]) pilaster(BACK, E[BACK].L * t)
	// the north-east wing: tall windows, no pilasters
	for (let i = 0; i < 6; i++) grand(NORTHEAST, E[NORTHEAST].L * (i + 0.5) / 6, 1.2)
	urn(NORTHEAST, 0.4); for (let i = 1; i < 6; i++) urn(NORTHEAST, E[NORTHEAST].L * i / 6); urn(NORTHEAST, E[NORTHEAST].L - 0.4)

	// the door to the sea: a landing as high as the base, stairs down along the wall on both sides behind a balustrade
	const sm = E[SEA].L / 2, out = 1.9, flight = sm - 1.7, N = 13
	for (const s of [-4.85, -2.2, 2.2, 4.85]) pilaster(SEA, sm + s)
	arch(SEA, sm, BASE, 5.6, 4.9); box(SEA, sm - 1.6, sm + 1.6, 0, out, FOOT, BASE, STONE)
	box(SEA, sm - 1.6, sm + 1.6, out - 0.25, out, BASE + 0.85, BASE + 1.05, STONE); for (let s = -1.45; s < 1.5; s += 0.36) box(SEA, sm + s - 0.08, sm + s + 0.08, out - 0.2, out - 0.05, BASE, BASE + 0.85, STONE)
	for (const d of [-1, 1]) for (let k = 0; k < N; k++) {
		const q = [1.6 + flight * k / N, 1.6 + flight * (k + 1) / N].map(v => sm + d * v).sort((a, b) => a - b), y = BASE * (1 - (k + 1) / (N + 1))
		box(SEA, q[0], q[1], 0, out - 0.25, FOOT, y, STONE); box(SEA, q[0], q[1], out - 0.25, out, FOOT, y + 1, STONE)
	}

	// the domes over the front, a lantern and a needle on each
	const F = [FRONT_L, BAY, FRONT_R], S = s => { const a = E[F[0]].a, u = E[F[0]].u, o = E[F[0]].o; return y => [a[0] + u[0] * s - o[0] * 3, y + lift, a[1] + u[1] * s - o[1] * 3] }
	const PROFILE = [[2.25, CORNICE], [2.25, 10.9], [2.12, 11], [2, 11.7], [1.6, 12.5], [0.95, 13.25], [0.68, 13.5], [0.68, 13.8], [1, 13.9], [0.55, 14.4], [0.18, 15], [0.06, 15.3], [0.03, 17.3]]
	for (const s of spec.domes) for (let j = 1; j < PROFILE.length; j++) for (let i = 0; i < 16; i++) {
		const p = (k, [r, y]) => { const q = S(s)(y), t = k / 8 * Math.PI; return [q[0] + Math.cos(t) * r, q[1], q[2] + Math.sin(t) * r] }
		m.quad(p(i, PROFILE[j - 1]), p(i + 1, PROFILE[j - 1]), p(i + 1, PROFILE[j]), p(i, PROFILE[j]), ZINC, { em: [0.05, 0.06, 0.07] })
	}
	return m.mesh(material(uNight))
}

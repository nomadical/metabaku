// Draws the Mirvari café (measures and sources: mirvariCore.mjs) with buildKit.mjs, as it has looked since about 2021: all white, glass
// round the terrace, pergolas before it. Guesses: the stair's place, what stands on the terrace, the rooms below, the light at night.
import * as THREE from 'three'
import { raise, foliage, CUT, LEAF, METAL, PAVED, PLASTER, TURF, WOOD } from './buildKit.mjs?v=4'
import { plan } from './cityMosques.mjs?v=4'
import * as K from './mirvariCore.mjs?v=1'

const WHITE = 0xe6e4dd, EDGE = 0xcfccc3, FLOOR = 0xbab5ad, STEEL = 0xaeb3b5, BLACK = 0x17191b, LOW = -1
const { DECK, SHELL, BEND, rise, edge, TOWER, STAIR, PERGOLAS, PERGOLA, TREES, TABLES, BAR, FALL, LEVEL } = K, UP = [0, 1, 0], chance = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) }

export function mirvari(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 180, bounce: 0.45, name: 'mirvari', glass: { tint: 0x1c2628, warm: 0.7 }, px: 4096 })
}

// lamps stand by the shell's feet and light it from beneath; a lit line under the terrace's edge
const FEET = Array.from({ length: SHELL.n }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / SHELL.n, r = SHELL.foot - 1.3; return [Math.cos(a) * r, DECK.y + 0.1, Math.sin(a) * r] })
function flood(x, y, z, n) {
	const r = Math.hypot(x, z), h = y - DECK.y, tower = x > TOWER.x[0] - 0.05 && z > TOWER.z[0] - 0.4 && z < TOWER.z[1] + 0.05
	if (tower && y > 0) { const k = 0.05 + 0.3 * Math.exp(-y / 2.6); return Math.abs(n.y) < 0.4 ? [k, 0.92 * k, 0.78 * k] : null }
	if (h > 0.12 && r < 12) {
		if (n.y >= -0.05) return [0.045, 0.042, 0.038]
		let k = 0.05; for (const f of FEET) { const d = [f[0] - x, f[1] - y, f[2] - z], l = Math.hypot(...d); k += 1.5 * Math.max(0.12, (d[0] * n.x + d[1] * n.y + d[2] * n.z) / l) / (1.2 + 0.55 * l * l) }
		k = Math.min(0.62, k); return [k, 0.93 * k, 0.79 * k]
	}
	if (h > -0.05 && r < 9) return [0.12, 0.1, 0.07]
	if (y > 0 && y < DECK.y - 0.3 && r < 11 && Math.abs(n.y) < 0.4) { const k = 0.02 + 0.26 * Math.exp((y - DECK.y + 0.42) / 0.7); return [k, 0.8 * k, 0.48 * k] }
	return null
}

function draw(G) {
	G.lit(flood); const fine = G.fine, D = DECK, H = D.half
	// ---------- the shell: eight saddles meeting in valleys that come down as feet ----------
	const N = SHELL.n, nt = fine ? 40 : 10, nr = fine ? 18 : 5, w = Math.PI / N, TH = SHELL.thick, R = Array.from({ length: nt + 1 }, (_, i) => { const u = 2 * i / nt - 1, t = w * (0.45 * Math.sin(Math.PI / 2 * u) + 0.55 * u); return [t, edge(t)] })
	for (let p = 0; p < N; p++) {
		const a = p * 2 * w, c = Math.cos(a), s = Math.sin(a), turn = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c] // the petal's middle lies along x turned by a
		const at = (i, j, d) => { const [t, e] = R[i], r = e * j / nr, x = r * Math.cos(t), y = r * Math.sin(t), g = Math.hypot(2 * BEND.up * x, 1, 2 * BEND.down * y), n = [-2 * BEND.up * x / g, 1 / g, 2 * BEND.down * y / g]; let o = n; if (i === 0 || i === nt) { const q = n[0] * Math.cos(t) + n[2] * Math.sin(t), l = Math.hypot(q, n[1]); o = [q * Math.cos(t) / l, n[1] / l, q * Math.sin(t) / l] } /* in a valley both petals keep to its middle */ const k = d / 2 * Math.min(1, 1.6 * o[1] + 0.2); return [turn([x + o[0] * k, D.y + Math.max(0, rise(x, y)) + o[1] * k, y + o[2] * k]), turn(n)] }
		for (let i = 0; i < nt; i++) for (let j = 0; j < nr; j++) for (const d of [TH, -TH]) { const Q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => at(u, v, d)); if (j === 0) Q[1] = Q[0]; G.as(PLASTER, WHITE); const f = n => d > 0 ? n : n.map(v => -v); if (j) G.quad(...Q.map(q => q[0]), ...Q.map(q => f(q[1]))); else { const [A, , B, C] = Q; const u = B[0].map((v, k) => v - A[0][k]), v = C[0].map((v, k) => v - A[0][k]), m = u[2] * v[0] - u[0] * v[2]; const T = m * d > 0 ? [A, B, C] : [A, C, B]; G.tri(...T.map(q => q[0]), ...T.map(q => f(q[1]))) } }
		// the cut edge, a hand thick
		for (let i = 0; i < nt; i++) { const a0 = at(i, nr, TH), a1 = at(i + 1, nr, TH), b0 = at(i, nr, -TH), b1 = at(i + 1, nr, -TH), t = (R[i][0] + R[i + 1][0]) / 2, n = turn([Math.cos(t), -0.35, Math.sin(t)]); G.as(CUT, EDGE); G.quad(b0[0], b1[0], a1[0], a0[0], n) }
		const f = a + w, r = SHELL.foot - 0.12, q = [Math.cos(f), Math.sin(f)] // where a valley stands on the terrace
		G.as(PLASTER, WHITE); G.turn(q[0] * r, q[1] * r, [[0.3, D.y], [0.2, D.y + 0.22], [0.09, D.y + 0.55]], 12)
		if (fine) { const l = [q[0] * (r - 1.2), q[1] * (r - 1.2)]; G.as(METAL, 0x34383a); G.turn(l[0], l[1], [[0.11, 0], [0.11, 0.1], [0.08, 0.13], [0.01, 0.13]], 12, D.y) } // its lamp
	}

	// ---------- the terrace: a square slab with a deep white edge, walls set back beneath ----------
	const [t0, t1] = STAIR.z
	G.as(CUT, FLOOR); G.face([-H, D.y, H], [H, D.y, H], [H, D.y, -H], [-H, D.y, -H], 1.4)
	G.as(PLASTER, WHITE); const sq = [[-H, -H], [-H, H], [H, H], [H, -H]]; G.mould(sq, D.y - D.band, [[-(H - D.wall), 0], [0, 0], [0, D.band + 0.05], [-0.16, D.band + 0.05], [-0.16, D.band]], { step: 1.5 })
	if (fine) { G.as(CUT, 0xa8a59d); for (const [x, z, a] of [[0, H, 0], [H, 0, 1], [0, -H, 2], [-H, 0, 3]]) for (let i = 1; i < 9; i++) { const u = -H + 2 * H * i / 9, y0 = D.y - D.band, y1 = D.y + 0.05; a === 0 || a === 2 ? G.strut([u, y0, z], [u, y1, z], 0.014, 0.004, [0, 0, Math.sign(z)]) : G.strut([x, y0, u], [x, y1, u], 0.014, 0.004, [Math.sign(x), 0, 0]) } }
	const W = D.wall, top = D.y - D.band; G.as(PLASTER, 0xd8d5cc); G.box(-W, W, LOW, top, -W, W, 'tb')
	// one side in its own place: u along it, seen from outside to the right; out by d
	const side = k => { const [e, n] = [[[1, 0], [0, 1]], [[0, -1], [1, 0]], [[-1, 0], [0, -1]], [[0, 1], [-1, 0]]][k]; return { n: [n[0], 0, n[1]], p: (u, y, d = 0) => [e[0] * u + n[0] * (W + d), y, e[1] * u + n[1] * (W + d)] } } // 0 sea, 1 east, 2 park, 3 west
	const bar = (S, u0, y0, u1, y1, w, d0, d1) => { const p = S.p(u0, y0, d0), q = S.p(u1, y1, d0); G.strut(p, q, w, d1 - d0, S.n) }
	const lattice = (S, u0, u1, y0, y1, d) => { // a white frame filled with crossed laths
		G.as(WOOD, 0xe9e8e3); for (const u of [u0, u1]) bar(S, u, y0, u, y1, 0.07, d, d + 0.05); for (const y of [y0, y1]) bar(S, u0, y, u1, y, 0.07, d, d + 0.05); if (!fine) { const n = S.n; G.quad(S.p(u0, y0, d), S.p(u1, y0, d), S.p(u1, y1, d), S.p(u0, y1, d), n); return }
		const h = y1 - y0, l = u1 - u0; for (const g of [1, -1]) for (let c = -h; c < l; c += 0.17) { const a = Math.max(0, c), b = Math.min(l, c + h); if (b - a < 0.05) continue; const Y = u => g > 0 ? y0 + (u - c) : y1 - (u - c); bar(S, u0 + a, Y(a), u0 + b, Y(b), 0.032, d + (g > 0 ? 0.012 : 0), d + (g > 0 ? 0.024 : 0.012)) } }
	const louvre = (S, u0, u1, y0, y1) => { G.as(METAL, BLACK); G.quad(S.p(u0, y0, 0.02), S.p(u1, y0, 0.02), S.p(u1, y1, 0.02), S.p(u0, y1, 0.02), S.n); if (fine) { G.as(METAL, 0x34373a); for (let y = y0 + 0.08; y < y1; y += 0.12) bar(S, u0, y, u1, y, 0.05, 0.02, 0.09); for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 5) bar(S, u, y0, u, y1, 0.05, 0.02, 0.1) } }
	const win = (S, u0, u1, y0, y1, seed, n = 2) => { G.pane(S.p(u0, y0, 0.03), S.p(u1, y0, 0.03), S.p(u1, y1, 0.03), S.p(u0, y1, 0.03), { size: [u1 - u0, y1 - y0], seed, veil: 0.1, light: 1.6 }); G.as(METAL, 0xdfe1df); for (let i = 0; i <= n; i++) bar(S, u0 + (u1 - u0) * i / n, y0, u0 + (u1 - u0) * i / n, y1, 0.06, 0.03, 0.08); for (const y of [y0, y1]) bar(S, u0, y, u1, y, 0.06, 0.03, 0.08) }
	{
		const [sea, east, park, west] = [0, 1, 2, 3].map(side); louvre(sea, -6.9, -1.2, 0.05, top - 0.12); win(sea, -0.6, 2.4, 0.9, 2.1, 0.23, 3); win(sea, 3, 6.6, 0.05, 2.12, 0.41, 4)
		for (let i = 0; i < 6; i++) lattice(west, -6.95 + i * 2.32, -6.95 + (i + 1) * 2.32 - 0.05, 0.05, top - 0.03, 0.55)
		win(east, -6.7, -3.6, 0.95, 2.1, 0.31, 3); win(east, -3.2, -1.6, 0.05, 2.12, 0.23, 2) // a counter, and the door
		G.as(PLASTER, WHITE); { const p = east.p(-6.8, 0, 0), q = east.p(-3.5, 0, 1); G.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]) - 0.3, LOW, 0.95, Math.min(p[2], q[2]), Math.max(p[2], q[2]), 'bl'); G.as(CUT, 0x8d8a85); G.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]) - 0.22, 0.95, 1, Math.min(p[2], q[2]) - 0.05, Math.max(p[2], q[2]) + 0.05, 'l') }
		win(park, -5, -2.6, 1, 2.05, 0.7); win(park, 1.6, 4, 1, 2.05, 0.5)
	}
	// glass round the terrace, open where the stair comes up
	{
		const y0 = D.y + 0.08, y1 = D.y + 1.1, h = H - 0.09, runs = [[[-h, h], [h, h]], [[h, h], [h, t1 + 0.08]], [[h, t0 - 0.08], [h, -h]], [[h, -h], [-h, -h]], [[-h, -h], [-h, h]]]
		for (const [a, b] of runs) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.5)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = u => [a[0] + d[0] * u, a[1] + d[1] * u]
			for (let i = 0; i < n; i++) { const [u, v] = [p(l * i / n + 0.02), p(l * (i + 1) / n - 0.02)]; G.pane([u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], { clear: true }); if (fine) for (const q of [p(l * (i + 0.2) / n), p(l * (i + 0.8) / n)]) { G.as(METAL, STEEL); G.box(q[0] - 0.035, q[0] + 0.035, D.y, D.y + 0.16, q[1] - 0.035, q[1] + 0.035, 'b') } }
			if (fine) { G.as(METAL, 0xc3d3d0); G.strut([a[0], y1, a[1]], [b[0], y1, b[1]], 0.014, 0.01, UP) } }
	}

	// ---------- the stair and the chimney slab beside it ----------
	{
		const n = STAIR.n, h = D.y / n; for (let i = 0; i < n - 1; i++) { const y = D.y - (i + 1) * h, x = H + i * STAIR.tread; G.as(CUT, i & 1 ? 0xb5b1a9 : 0xbbb7af); G.box(x, x + STAIR.tread, LOW, y, t0, t1, 'lbfk') } const x1 = H + (n - 1) * STAIR.tread
		G.as(PLASTER, WHITE); for (const z of [t0 - 0.14, t1]) { const m = fine ? n - 1 : 4; for (let i = 0; i < m; i++) { const a = H + (x1 - H) * i / m, b = H + (x1 - H) * (i + 1) / m, y = x => D.y + 0.12 - (D.y - 0.05) * (x - H) / (x1 - H); for (const [q, s] of [[z, -1], [z + 0.14, 1]]) G.quad([a, LOW, q], [b, LOW, q], [b, y(b), q], [a, y(a), q], [0, 0, s]); G.quad([a, y(a), z], [b, y(b), z], [b, y(b), z + 0.14], [a, y(a), z + 0.14], UP) } G.quad([x1, LOW, z], [x1, LOW, z + 0.14], [x1, 0.17, z + 0.14], [x1, 0.17, z], [1, 0, 0]) }
		if (fine) for (const z of [t0 - 0.07, t1 + 0.07]) { G.as(METAL, STEEL); const p = x => new THREE.Vector3(x, D.y + 1.05 - (D.y - 0.05) * (x - H) / (x1 - H), z); G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(p(H), p(x1)), 1, 0.024, 8)); for (let i = 0; i < 5; i++) { const x = H + 0.1 + (x1 - H - 0.2) * i / 4, y = p(x).y; G.turn(x, z, [[0.018, y - 0.95], [0.018, y]], 8) } }
		const [a, b] = TOWER.x, [c, d] = TOWER.z, T = TOWER.top, f = 0.45, m = fine ? 8 : 2, P = (y, k) => { const o = k * f * Math.max(0, 1 - y / T) ** 1.5; return o } // it widens a little to its foot
		G.as(PLASTER, WHITE); for (let i = 0; i < m; i++) { const y0 = i ? T * i / m : LOW, y1 = T * (i + 1) / m, o0 = P(Math.max(0, y0), 1), o1 = P(y1, 1); G.quad([a, y0, d], [b + o0, y0, d], [b + o1, y1, d], [a, y1, d], [0, 0, 1]); G.quad([a, y0, c - o0 * 0.4], [b + o0, y0, c - o0 * 0.4], [b + o1, y1, c - o1 * 0.4], [a, y1, c - o1 * 0.4], [0, 0, -1]); G.quad([b + o0, y0, c - o0 * 0.4], [b + o0, y0, d], [b + o1, y1, d], [b + o1, y1, c - o1 * 0.4], [1, 0, 0]); G.quad([a, y0, c - o0 * 0.4], [a, y0, d], [a, y1, d], [a, y1, c - o1 * 0.4], [-1, 0, 0]) }
		G.quad([a, T, c], [b, T, c], [b, T, d], [a, T, d], UP); G.as(METAL, BLACK); for (const q of [c + 0.34, d - 0.34]) for (const [x, s] of [[b, 1], [a, -1]]) { const X = x + s * 0.012; G.quad([X, T - 0.95, q - 0.16], [X, T - 0.95, q + 0.16], [X, T - 0.4, q + 0.16], [X, T - 0.4, q - 0.16], [s, 0, 0]) }
	}

	// ---------- on the terrace: a bar with a lit front, tables and chairs, bowls of green ----------
	{
		const [a, b, c, d] = BAR, y = D.y; G.as(PLASTER, 0xe9e5da); G.box(a, b, y, y + 1.05, c, d, 'b'); G.as(CUT, 0x6b6762); G.box(a - 0.05, b + 0.05, y + 1.05, y + 1.1, c - 0.05, d + 0.05, 'b'); if (fine) { G.as(WOOD, 0xd9d2c2); for (let x = a + 0.06; x < b; x += 0.12) G.strut([x, y + 0.08, d], [x, y + 0.98, d], 0.05, 0.03, [0, 0, 1]); G.as(METAL, 0x24282b); G.box(a + 0.5, a + 0.95, y + 1.1, y + 1.42, c + 0.3, c + 0.36, 'b'); G.box(b - 1.2, b - 0.5, y + 1.1, y + 1.5, c + 0.1, c + 0.5, 'b') }
		const seat = (x, z, a, hex) => { const c = Math.cos(a), s = Math.sin(a), M = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z); G.at(M, () => { G.as(PLASTER, hex); G.box(-0.23, 0.23, 0.43, 0.47, -0.22, 0.24); G.box(-0.23, 0.23, 0.47, 0.88, -0.25, -0.21); for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) G.box(p - 0.017, p + 0.017, 0, 0.43, q - 0.017, q + 0.017, 'tb'); for (const p of [-0.24, 0.22]) G.box(p, p + 0.03, 0.62, 0.65, -0.22, 0.12) }) }
		TABLES.forEach(([x, z], i) => { const a = chance(i) * 1.5; G.as(PLASTER, 0xdad7cf); G.turn(x, z, [[0.24, 0], [0.1, 0.68], [0.1, 0.71]], 16, y); G.at(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z), () => { G.as(CUT, 0xcfccc4); G.box(-0.42, 0.42, 0.71, 0.745, -0.42, 0.42); if (fine) { G.as(WOOD, 0x6d4a2e); G.box(-0.07, 0.07, 0.745, 0.87, -0.05, 0.05, 'b') } }); if (fine) for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; seat(x + Math.sin(b) * 0.68, z + Math.cos(b) * 0.68, b + Math.PI, [0x6f8594, 0x8b9196, 0x5f7687][(i + k) % 3]) } })
		if (fine) for (const [i, [x, z]] of [[-4.1, -6.5], [3.4, -6.6], [7.6, -7.6], [-7.6, -7.6], [7.7, 1.2]].entries()) { G.as(PLASTER, 0xe2ded5); G.turn(x, z, [[0.16, 0], [0.32, 0.18], [0.34, 0.34], [0.26, 0.48], [0.22, 0.46]], 18, y); foliage(G, x, y + 0.72, z, 0.38, 0.34, i + 3, 240, 0.09, [0x5f7f48, 0x4c6a3a, 0x7a965a, 0x55703f]) }
	}

	// ---------- the garden before it: dark flags, white pergolas, clipped cypresses along the promenade ----------
	G.at(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -FALL, FALL * LEVEL, 0, 0, 1, 0, 0, 0, 0, 1), () => { // it follows the ground down to the sea
		G.as(PAVED, 0x7d7f82); G.box(-9.4, 14.6, LOW, 0.06, W - 0.1, 17, 'bk'); G.box(W - 0.1, 14.6, LOW, 0.06, -5.6, W - 0.1, 'blf')
		// the game's bare ground lies half a metre under its paths and lawns: a bank of turf runs down to it all round
		{ const [w, e, f, b, k] = [-9.4, 14.6, 19.4, -5.6, W], o = 1.5, L = [[-W - 0.7, -k - 0.05], [-W - 0.7, k], [w, k], [w, 17], [TREES.x[0] - 1.6, 17], [TREES.x[0] - 1.6, f], [e, f], [e, b], [W + 0.05, b], [W + 0.05, -k - 0.05]], n = L.length, dir = i => { const p = L[i], q = L[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }
			const out = i => { const u = dir((i + n - 1) % n), v = dir(i), m = 1 + u[0] * v[0] + u[1] * v[1]; return [L[i][0] + (u[0] + v[0]) / m * o, L[i][1] + (u[1] + v[1]) / m * o] }; G.as(TURF, 0x6f7a45)
			for (let i = 0; i < n; i++) { const j = (i + 1) % n, d = dir(i), p = L[i], q = L[j], P = out(i), Q = out(j); G.quad([p[0], 0.03, p[1]], [q[0], 0.03, q[1]], [Q[0], -0.62, Q[1]], [P[0], -0.62, P[1]], [d[0] * 0.4, 0.92, d[1] * 0.4]) } }
		const S = PERGOLA; for (const [i, [a, b, c, d]] of PERGOLAS.entries()) {
			const X = Math.max(1, Math.round((b - a) / 2.9)), Z = Math.max(1, Math.round((d - c) / 2.8)); G.as(METAL, 0xeceae5); for (let p = 0; p <= X; p++) for (let q = 0; q <= Z; q++) if (p === 0 || p === X || q === 0 || q === Z) { const x = a + 0.06 + (b - a - 0.12) * p / X, z = c + 0.06 + (d - c - 0.12) * q / Z; G.box(x - 0.055, x + 0.055, 0, S - 0.2, z - 0.055, z + 0.055, 'tb') }
			for (const z of [c, d - 0.1]) G.box(a, b, S - 0.2, S, z, z + 0.1); for (const x of [a, b - 0.1]) G.box(x, x + 0.1, S - 0.2, S, c, d); if (fine) for (let z = c + 0.42; z < d - 0.2; z += 0.36) G.box(a + 0.1, b - 0.1, S - 0.15, S - 0.02, z, z + 0.05, 'lr')
			const plane = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), u = [(x1 - x0) / l, (z1 - z0) / l]; return { l, n: [-u[1], 0, u[0]], p: (t, y, e = 0) => [x0 + u[0] * t - u[1] * e, y, z0 + u[1] * t + u[0] * e] } }, screens = [[a, d, a + (b - a) * 0.5, d], [b, c + 0.1, b, d - 0.1], [a, c + 0.1, a, d - 0.1]]
			const s = plane(...screens[i % 3]); lattice(s, 0.08, s.l - 0.08, 0.1, S - 0.25, -0.03)
			// a long table and benches of teak
			const x = (a + b) / 2, z = (c + d) / 2, l = Math.min(1.1, (b - a) / 2 - 0.7); G.as(WOOD, 0x8c4a34); G.box(x - l, x + l, 0.7, 0.75, z - 0.42, z + 0.42); for (const e of [-1, 1]) { G.box(x + e * (l - 0.2) - 0.04, x + e * (l - 0.2) + 0.04, 0.05, 0.7, z - 0.3, z + 0.3, 'tb'); G.box(x - l, x + l, 0.42, 0.46, z + e * 0.8 - 0.17, z + e * 0.8 + 0.17); for (const f of [-1, 1]) G.box(x + f * (l - 0.2) - 0.03, x + f * (l - 0.2) + 0.03, 0.05, 0.42, z + e * 0.8 - 0.13, z + e * 0.8 + 0.13, 'tb') }
		}
		if (fine) for (const [i, [x, z]] of [[-8.6, 9.4], [-6.6, 9.6], [9.7, 8.6], [10.4, 12.4], [13.8, 5.8], [13.9, 1.6]].entries()) { G.as(METAL, i % 2 ? 0x2b7f9b : 0x3a3b3d); G.turn(x, z, [[0.2, 0.06], [0.27, 0.42], [0.29, 0.44], [0.25, 0.44], [0.23, 0.38]], 16); foliage(G, x, 0.78, z, 0.42, 0.42, i + 11, 300, 0.1, i % 2 ? [0x8c9a3e, 0xa8ac4a, 0x6d7f36, 0x5a6b30] : [0x4e6d3b, 0x5f8046, 0x40592f, 0x6f8c52]) }
		// the lawn strip and its dark cones
		const z = TREES.z, x0 = TREES.x[0] - 1.6, x1 = TREES.x.at(-1) + 1.6; G.as(TURF, 0x6f7a45); G.box(x0, x1, LOW, 0.1, z - 1.1, z + 1.1, 'b'); G.as(CUT, 0xb6b2aa); for (const q of [z - 1.2, z + 1.1]) G.box(x0, x1, LOW, 0.13, q, q + 0.1, 'b')
		TREES.x.forEach((x, i) => { const h = TREES.h * (0.92 + 0.16 * chance(i + 20)), r = 0.86, prof = t => r * (t < 0.12 ? 0.8 + 1.6 * t : 1 - 0.62 * ((t - 0.12) / 0.88) ** 1.5); G.as(LEAF, 0x22331d); const Q = Array.from({ length: 10 }, (_, k) => [Math.max(0.01, prof(k / 9) * 0.93), 0.12 + h * k / 9]); Q.push([0.01, h + 0.17]); G.turn(x, z, Q, 18); if (!fine) return
			for (let k = 0; k < 2600; k++) { const u = chance(k * 1.7 + i * 91), t = u, a = chance(k * 2.3 + i * 17) * 6.283, up = k % 9 === 0, rr = up ? prof(1) * Math.sqrt(chance(k + 0.5)) : prof(t) * (0.95 + 0.08 * chance(k * 3.1)), y = up ? h + 0.14 + 0.04 * chance(k * 1.1) : 0.14 + h * t, s = 0.03 + 0.025 * chance(k * 0.7 + 3), n = up ? [0.2 * Math.cos(a), 0.95, 0.2 * Math.sin(a)] : [Math.cos(a) * 0.94, 0.3, Math.sin(a) * 0.94], q = [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr], g = chance(k * 5.3) * 6.28, e = up ? [1, 0, 0] : [-Math.sin(a), 0, Math.cos(a)], f = up ? [0, 0, 1] : [0.2 * -Math.cos(a), 1, 0.2 * -Math.sin(a)], v = b => q.map((c, m) => c + s * (Math.cos(b) * e[m] + Math.sin(b) * f[m])); G.as(LEAF, [0x35502a, 0x426033, 0x2c4323, 0x50703c][k & 3]); const [A, B, C] = [v(g), v(g + 2.1), v(g + 4.2)]; const m = [0, 1, 2].map(i => [B, C].map(q => q[i] - A[i])), turned = (m[1][0] * m[2][1] - m[2][0] * m[1][1]) * n[0] + (m[2][0] * m[0][1] - m[0][0] * m[2][1]) * n[1] + (m[0][0] * m[1][1] - m[1][0] * m[0][1]) * n[2]; turned > 0 ? G.tri(A, B, C, n) : G.tri(A, C, B, n) } })
	})
}

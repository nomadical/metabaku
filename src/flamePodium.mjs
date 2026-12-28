// The Flame Towers' podium (HOK, 2012): the plaza the towers stand on, level with the upper street, and round it the cluster of
// leaning, open-topped stone "rocks" with their cut openings, the red cinema box, the glass vault, the pools and the steps that sweep round the
// south-east tower. What stands where, and where it was read from: flamePodiumPlan.mjs. Drawn with buildKit.mjs. Guesses: what is inside,
// the planting, the back of the rocks, the frames' exact division.
import * as THREE from 'three'
import earcut from 'https://esm.sh/earcut@2.2.4'
import { baseOf } from './terrain.mjs?v=17'
import { raise, cypress, foliage, tree, tube, CUT, CLAD, WOOD, METAL, PAVED, ROOF, PLASTER, TURF, ASHLAR } from './buildKit.mjs?v=1'
import * as K from './flamePodiumPlan.mjs?v=1'
import { flameGeometry, flamePlans, PANE, FLOOR, wallAt } from './nightLayers.mjs?v=18'

const open = R => (R.length > 1 && R[0][0] === R.at(-1)[0] && R[0][1] === R.at(-1)[1] ? R.slice(0, -1) : R)
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const rings = (spec, proj) => [spec.ring, spec.north].filter(Boolean).map(r => open(r).map(([lon, lat]) => proj(lon, lat)))

// the plaza level (absolute): the upper street along the outline's high side
export function podiumTop(spec, proj, ground) {
	const g = []
	for (const P of rings(spec, proj)) for (let i = 0; i < P.length; i++) {
		const a = P[i], b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)
		for (let k = 0; k < n; k++) g.push(ground(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
	}
	g.sort((a, b) => a - b)
	return g[Math.floor(g.length * 0.9)]
}

const STONE = 0x99a094, STONE_DARK = 0x7f867d, INNER = 0x8d9188, PALE = 0xc4bfb1, BAND = 0x8f8b80, RED = 0xa51d18, RED_DARK = 0x7c1512, FRAME = 0x2c3133, STEEL = 0xb4b8b8, WHITE = 0xeceae4, TIMBER = 0x8a5f3a, GRASS = 0x4d6a30
const PI = Math.PI, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export function flamePodium(spec, proj, uNight, ground, { small = false, towers = [] } = {}) {
	const R = rings(spec, proj), B = baseOf(ground, R[0]), TOP = podiumTop(spec, proj, ground), O = proj(...K.AT), M = new THREE.Matrix4().makeTranslation(O[0], TOP - B, O[1])
	const local = P => P.map(([x, z]) => [x - O[0], z - O[1]]), plans = flamePlans(towers, proj)
	const S = { ring: local(R[0]), north: R[1] && local(R[1]), g: (x, z) => ground(O[0] + x, O[1] + z) - TOP, towers: plans.map((p, i) => ({ p, h: towers[i].h, at: (q, y) => { const [x, z] = wallAt(p, towers[i].h, q, y); return [x - O[0], z - O[1]] } })) }
	return raise(G => draw(G, S), { matrix: M, uNight, small, near: 170, up: 120, px: 4096, name: 'flamePodium', glass: { tint: 0x11191a, warm: 0.65 }, also: () => plans.map((p, i) => { const g = flameGeometry(p, towers[i].h, 20); g.translate(0, TOP - B, 0); return g }) })
}

const v3 = ([e, n], y) => [e, y, -n] // from the plan's east and north
const glow = (k, c = [1, 0.74, 0.42]) => c.map(v => v * k)
const upLight = (y0, h, k = 0.5) => (x, y, z, n) => { const f = k * Math.max(0, 1 - Math.max(0, y - y0) / h) ** 2; return f > 0.004 ? glow(f * Math.max(0.3, 1 - Math.max(0, n.y))) : null }

// glass in an opening of a slab: q: its corners in shares, nu by nv panes, bars between
function glaze(G, F, q, nu, nv, { k = 0.42, veil = 0.25, seed = 0, bar = 0.07 } = {}) {
	const P = (u, v) => { const [s, t] = [0, 1].map(i => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - v) + (q[3][i] * (1 - u) + q[2][i] * u) * v); return F.at(s, t, k) }
	const a = P(0, 0), b = P(1, 0), d = P(0, 1), c = [0, 1, 2].map(i => 0), e1 = b.map((v, i) => v - a[i]), e2 = d.map((v, i) => v - a[i]), turn = (e1[1] * e2[2] - e1[2] * e2[1]) * F.n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * F.n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * F.n[2] > 0, W = Math.hypot(...e1), H = Math.hypot(...e2)
	if (!G.fine) { nu = Math.max(1, Math.round(nu / 3)); nv = Math.max(1, Math.round(nv / 3)) }
	for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [p, r, s, t] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => P(u / nu, v / nv)); const o = { veil, seed: ((i >> 1) * 0.37 + (j >> 1) * 0.61 + seed * 0.13) % 1, at: [(i % 2) * W / nu, 0], size: [2 * W / nu, H / nv] }; if (turn) G.pane(p, r, s, t, o); else G.pane(r, p, t, s, o) }
	G.as(METAL, FRAME); for (let i = 0; i <= nu; i++) G.strut(P(i / nu, 0), P(i / nu, 1), i % nu ? bar : bar * 1.6, 0.14, F.n); for (let j = 0; j <= nv; j++) G.strut(P(0, j / nv), P(1, j / nv), j % nv ? bar * 0.8 : bar * 1.6, 0.11, F.n)
}
function louvres(G, F, q, k = 0.3) {
	const P = (u, v) => { const [s, t] = [0, 1].map(i => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - v) + (q[3][i] * (1 - u) + q[2][i] * u) * v); return F.at(s, t, k) }, H = Math.hypot(...P(0, 1).map((v, i) => v - P(0, 0)[i])), n = G.fine ? Math.round(H / 0.16) : 3
	G.as(METAL, 0x1b1e1f); G.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1), F.n); G.as(METAL, 0x6d7472); for (let j = 0; j < n; j++) G.strut(P(0, (j + 0.5) / n), P(1, (j + 0.5) / n), G.fine ? 0.09 : 0.5, 0.13, F.n); if (G.fine) for (const u of [0, 0.25, 0.5, 0.75, 1]) G.strut(P(u, 0), P(u, 1), 0.06, 0.16, F.n)
}

// a rock: a shell of four leaning faces, open at the top, with a roof sunk inside
function rock(G, S, line, r, seed) {
	const { o, u, n } = line, at = (s, d) => [o[0] + u[0] * s + n[0] * d, o[1] + u[1] * s + n[1] * d], [s0, s1] = r.s, [ll, lr, lf, lb] = r.lean
	const foot = [at(s0, 0), at(s1, 0), at(s1 - 0.6, r.d), at(s0 + 0.6, r.d)], top = [at(s0 + ll, lf), at(s1 - lr, lf), at(s1 - lr - 0.4, r.d - lb), at(s0 + ll + 0.4, r.d - lb)], g = foot.map(([e, m]) => S.g(e, -m)), y0 = Math.min(g[0], g[1]), H = [y0 + r.h + r.dip / 2, y0 + r.h - r.dip / 2, y0 + r.h - r.dip / 2 - 1.2, y0 + r.h + r.dip / 2 - 1.2], base = Math.min(...g) - 1.2
	const share = (y0 - base) / (r.h + y0 - base), f3 = foot.map(p => v3(p, base)), t3 = top.map((p, i) => v3(p, H[i])), c = [0, 1].map(i => foot.reduce((t, p) => t + p[i] / 4, 0)), wall = 0.7
	G.lit(upLight(y0, 9, 0.42)); const holes = r.holes.map(([kind, a, b, lo, hi, sh]) => { const k = v => share + v * (1 - share); return [kind, [[a, k(lo)], [b, k(lo)], [b + sh, k(hi)], [a + sh, k(hi)]]] })
	for (let i = 0; i < 4; i++) {
		const j = (i + 1) % 4, m = [(foot[i][0] + foot[j][0]) / 2 - c[0], 0, -((foot[i][1] + foot[j][1]) / 2 - c[1])]; G.as(CLAD, STONE)
		const F = G.slab(f3[i], f3[j], t3[j], t3[i], m, i ? [] : holes.map(h => h[1]), { deep: 0.6, tilt: r.tilt * (i % 2 ? -1 : 1) })
		if (!i) holes.forEach(([kind, q], k) => { const w = (q[1][0] - q[0][0]) * F.W, h = (q[2][1] - q[1][1]) * F.H; if (kind === 'louvre') louvres(G, F, q); else glaze(G, F, q, Math.max(1, Math.round(w / 1.5)), Math.max(1, Math.round(h / 2.2)), { seed: seed + k * 3, veil: kind === 'glass' ? 0.1 : 0 }) })
		// the shell's inner face and its edge
		const inn = (P, y) => { const d = [c[0] - P[0], c[1] - P[1]], l = Math.hypot(...d); return v3([P[0] + d[0] / l * wall * 1.35, P[1] + d[1] / l * wall * 1.35], y) }
		G.as(CLAD, INNER); G.slab(inn(top[i], H[i] - 5), inn(top[j], H[j] - 5), inn(top[j], H[j]), inn(top[i], H[i]), m.map(v => -v), [], { tilt: r.tilt }); G.as(CUT, STONE); G.quad(t3[i], t3[j], inn(top[j], H[j]), inn(top[i], H[i]), [0, 1, 0])
	}
	G.as(ROOF, 0x8e9290); const q = top.map((p, i) => { const d = [c[0] - p[0], c[1] - p[1]], l = Math.hypot(...d); return v3([p[0] + d[0] / l * 0.5, p[1] + d[1] / l * 0.5], H[i] - 4.2) }); G.quad(...q, [0, 1, 0])
	if (G.fine) { G.as(METAL, 0x9aa09e); const m = mix(q[0], q[2], 0.42), k = mix(q[0], q[2], 0.66); for (const [p, w, h] of [[m, 1.4, 1.5], [k, 1, 1.1]]) G.box(p[0] - w, p[0] + w, p[1] - 0.6, p[1] + h, p[2] - w * 0.7, p[2] + w * 0.7, 'b') }
	G.lit(null)
	return { y0, f3, t3, share }
}
function link(G, S, line, [s0, s1, d, h]) { // the glass between two rocks, a door in it
	const { o, u, n } = line, at = (s, k) => [o[0] + u[0] * s + n[0] * k, o[1] + u[1] * s + n[1] * k], A = at(s0 - 1.5, d), Z = at(s1 + 1.5, d), y0 = Math.max(S.g(A[0], -A[1]), S.g(Z[0], -Z[1])) - 0.1, a = v3(A, y0), b = v3(Z, y0), up = p => [p[0], y0 + h, p[2]], out = [-n[0], 0, n[1]], F = { at: (s, t, k = 0) => mix(mix(a, b, s), mix(up(a), up(b), s), t).map((v, i) => v - out[i] * k), n: out }
	glaze(G, F, [[0, 0], [1, 0], [1, 1], [0, 1]], 6, 4, { k: 0, veil: 0, seed: s0 }); G.as(CUT, PALE); const c = at(s0 - 1.5, d + 9), e = at(s1 + 1.5, d + 9); G.quad(up(a), up(b), v3(e, y0 + h), v3(c, y0 + h), [0, 1, 0]); G.strut(up(a), up(b), 0.5, 0.35, out)
	G.as(PAVED, PALE); G.quad(v3(at(s0 - 1, -0.5), y0 - 0.02), v3(at(s1 + 1, -0.5), y0 - 0.02), v3(at(s1 + 1, d), y0 - 0.02), v3(at(s0 - 1, d), y0 - 0.02), [0, 1, 0])
}

// a level floor over a polygon ([x, z]), cut into cells so that shade and pattern can vary; paint(x, z) sets the surface
function floor(G, P, y, cell, paint) {
	const c = G.fine ? cell : cell * 4, X = P.map(p => p[0]), Z = P.map(p => p[1]), clip = (Q, k, v, s) => { const R = []; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], a = (p[k] - v) * s, b = (q[k] - v) * s; if (a >= 0) R.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) } }); return R }
	for (let x = Math.floor(Math.min(...X) / c) * c; x < Math.max(...X); x += c) { const A = clip(clip(P, 0, x, 1), 0, x + c, -1); if (A.length < 3) continue; for (let z = Math.floor(Math.min(...Z) / c) * c; z < Math.max(...Z); z += c) { const Q = clip(clip(A, 1, z, 1), 1, z + c, -1); if (Q.length < 3) continue; if (paint(x + c / 2, z + c / 2) === false) continue; const t = Q.length === 4 ? [0, 1, 2, 0, 2, 3] : earcut(Q.flat()); for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [Q[t[i]], Q[t[i + 1]], Q[t[i + 2]]], k = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(k) < 1e-7) continue; const v = p => [p[0], y, p[1]]; if (k < 0) G.tri(v(a), v(b), v(d), [0, 1, 0]); else G.tri(v(a), v(d), v(b), [0, 1, 0]) } } }
}
const around = (cx, cz, rx, rz, n) => Array.from({ length: n }, (_, i) => { const a = -i / n * 2 * PI; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz] })
const smooth = (P, n) => { const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), true); return c.getSpacedPoints(n).slice(0, n).map(p => [p.x, p.z]) }
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
const kerb = (G, P, y, w, h) => { const Q = area(P) > 0 ? [...P].reverse() : P; G.mould(Q, y, [[0, 0], [0, h - 0.03], [-0.03, h], [-w, h], [-w, 0]], { step: 2 }) } // a low wall on a closed line, its outside on the line

function draw(G, S) {
	K.ROCKS.forEach((line, i) => { line.rocks.forEach((r, k) => { const at = rock(G, S, line, r, i * 7 + k); if (line.entrance) hotelDoor(G, line, r, at) }); line.links.forEach(l => link(G, S, line, l)) })
	plaza(G, S); sweep(G, S); cinema(G, S); atrium(G); wedge(G); gardens(G, S); S.towers.forEach(t => foot(G, t))
}

function plaza(G, S) {
	const c = 1.5
	// pale slabs in fields between darker bands; none under a rock
	const paint = (x, z) => { if (K.taken([x, -z]) || K.onSweep([x, -z], 1.2)) return false; const i = Math.floor(x / c), j = Math.floor(z / c); G.as(PAVED, i % 6 === 0 || j % 6 === 0 ? BAND : (Math.floor(i / 6) + Math.floor(j / 6)) % 2 ? 0xbdb6a6 : PALE) }
	const inner = S.ring; floor(G, inner, 0, c, paint); if (S.north) floor(G, S.north, -4.5, 2, () => G.as(PAVED, PALE))
	// where the plaza ends over lower ground: a stone wall, shopfronts in it where it is a storey high, a glass rail on top
	const edge = (P, y) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)), s = area(P) > 0 ? 1 : -1, out = [(b[1] - a[1]) / L * s, 0, -(b[0] - a[0]) / L * s]
		for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n), gp = S.g(...p), gq = S.g(...q), lo = Math.min(gp, gq), hi = Math.max(gp, gq); const mid = mix(p, q, 0.5), here = [mid[0], -mid[1]]; if (y - lo < 0.15 || K.taken(here, 0.8) || K.toEdge(K.CINEMA.ring, here) < 1.8 || K.onSweep(here, -K.BANDS * K.TREAD + 2.5)) continue; const tall = y - hi, w = L / n, f = y - lo + 0.8, sh = v => (v - lo + 0.8) / f, hole = tall > 4.6 && w > 3 ? [[[0.1, sh(hi + 0.15)], [0.9, sh(hi + 0.15)], [0.9, sh(hi + 3.7)], [0.1, sh(hi + 3.7)]]] : []; G.as(CLAD, STONE_DARK); G.lit(upLight(hi, 5, 0.3))
			const F = G.slab([p[0], lo - 0.8, p[1]], [q[0], lo - 0.8, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], out, hole, { deep: 0.45 }); for (const h of hole) glaze(G, F, h, 3, 2, { seed: i + k, veil: 0 }); G.lit(null)
			if (y - lo > 0.7) { const A = [p[0], y, p[1]], Z = [q[0], y, q[1]], U = (v, d) => [v[0] - out[0] * 0.18, v[1] + d, v[2] - out[2] * 0.18]; G.as(CUT, PALE); G.strut(U(A, 0.1), U(Z, 0.1), 0.24, 0.2, out); if (G.fine) { G.as(METAL, STEEL); G.strut(U(A, 1.12), U(Z, 1.12), 0.05, 0.06, out); for (const t of [0.02, 0.34, 0.66]) { const m = mix(U(A, 0.2), U(Z, 0.2), t); G.strut(m, [m[0], m[1] + 0.9, m[2]], 0.05, 0.05, out) } G.pane(...((out[0] * (Z[2] - A[2]) - out[2] * (Z[0] - A[0])) < 0 ? [U(A, 0.24), U(Z, 0.24), U(Z, 1.08), U(A, 1.08)] : [U(Z, 0.24), U(A, 0.24), U(A, 1.08), U(Z, 1.08)]), { clear: 1 }) } } } })
	edge(inner, 0); if (S.north) edge(S.north, -4.5)
}

// the striped steps round the south-east tower: bands from the plaza down to the street
function sweep(G, S) {
	const c = new THREE.CatmullRomCurve3(K.SWEEP.map(([e, n]) => new THREE.Vector3(e, 0, -n))), m = G.fine ? 84 : 20, C = c.getSpacedPoints(m), T = C.map((_, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(m, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); return [-(b.z - a.z) / l, (b.x - a.x) / l] }), mid = [40, 100], n = K.BANDS, w = K.TREAD
	const N = T.map((t, i) => ((C[i].x - mid[0]) * t[0] + (C[i].z - mid[1]) * t[1] > 0 ? t : [-t[0], -t[1]])), g = C.map((p, i) => Math.min(-0.15, S.g(p.x, p.z))), at = (i, k, y) => [C[i].x + N[i][0] * w * (k - n), y, C[i].z + N[i][1] * w * (k - n)], Y = (i, k) => g[i] * k / n
	G.lit((x, y, z, nn) => (nn.y < 0.5 ? glow(0.28) : glow(0.05))); for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const o = [N[i][0], 0, N[i][1]]; G.as(CUT, k % 2 ? 0x8b887e : 0xcdc8ba); G.quad(at(i, k, Y(i, k) + 0.02), at(i + 1, k, Y(i + 1, k) + 0.02), at(i + 1, k + 1, Y(i + 1, k) + 0.02), at(i, k + 1, Y(i, k) + 0.02), [0, 1, 0]); G.as(CUT, k % 2 ? 0x77746b : 0xb9b4a6); G.quad(at(i, k + 1, Y(i, k + 1) - (k === n - 1 ? 0.8 : 0)), at(i + 1, k + 1, Y(i + 1, k + 1) - (k === n - 1 ? 0.8 : 0)), at(i + 1, k + 1, Y(i + 1, k) + 0.02), at(i, k + 1, Y(i, k) + 0.02), o) }
	for (let i = 0; i < m; i++) { G.as(CUT, 0xcdc8ba); G.quad(at(i, -3, 0.03), at(i + 1, -3, 0.03), at(i + 1, 0, 0.03), at(i, 0, 0.03), [0, 1, 0]) } // the landing they start from
	for (const [i, s] of [[0, -1], [m, 1]]) { const t = [-N[i][1] * s, 0, N[i][0] * s], j = i ? m - 1 : 1, f = (C[i].x - C[j].x) * t[0] + (C[i].z - C[j].z) * t[2] > 0 ? t : t.map(v => -v); G.as(CLAD, STONE_DARK); for (let k = -3; k < n; k++) G.quad(at(i, k, g[i] - 0.8), at(i, k + 1, g[i] - 0.8), at(i, k + 1, Y(i, Math.max(0, k)) + 0.02), at(i, k, Y(i, Math.max(0, k)) + 0.02), f) }
	// three flights of proper stairs down over them
	for (const u of [0.14, 0.42, 0.74]) { const i = Math.round(u * m), o = [N[i][0], 0, N[i][1]], s = [o[2], 0, -o[0]], q = G.fine ? Math.max(2, Math.round(-g[i] / 0.165)) : 4, L = (n + 1) * w, rise = v => Math.min(0.05, g[i] * v * (n + 1) / n - g[i] / n + 0.04); for (let k = 0; k < q; k++) { const f = d => a => [C[i].x + o[0] * (d - n * w) + s[0] * a, 0, C[i].z + o[2] * (d - n * w) + s[2] * a], y1 = rise(k / q), y0 = rise((k + 1) / q) - 0.3, A = f(L * k / q), Z = f(L * (k + 1) / q), P = (F, a, y) => { const p = F(a); return [p[0], y, p[2]] }; G.as(CUT, 0xd6d1c4); G.quad(P(A, -1.5, y1), P(A, 1.5, y1), P(Z, 1.5, y1), P(Z, -1.5, y1), [0, 1, 0]); G.quad(P(Z, -1.5, y0), P(Z, 1.5, y0), P(Z, 1.5, y1), P(Z, -1.5, y1), o); for (const e of [-1, 1]) G.quad(P(A, e * 1.5, y0 - 0.6), P(Z, e * 1.5, y0 - 0.6), P(Z, e * 1.5, y1), P(A, e * 1.5, y1), s.map(v => v * e)) } if (G.fine) { G.as(METAL, STEEL); for (const e of [-1.45, 1.45]) { const p = [C[i].x - o[0] * n * w + s[0] * e, 0.95, C[i].z - o[2] * n * w + s[2] * e], z = [p[0] + o[0] * L, g[i] + 0.95, p[2] + o[2] * L]; G.geo(tube([p, z], 0.025, 1, 6)); for (const t of [0, 0.33, 0.66, 1]) { const b = mix(p, z, t); G.geo(tube([[b[0], b[1] - 0.95, b[2]], b], 0.02, 1, 5)) } } } }
	G.lit(null)
}

function cinema(G, S) { // stone and glass below, the red box of ribbed panels jutting over it
	const { ring, foot, top, out } = K.CINEMA, P = ring.map(([e, n]) => [e, -n]), Q = area(P) > 0 ? [...P].reverse() : P, n = Q.length, c = [0, 1].map(i => Q.reduce((t, p) => t + p[i] / n, 0)), grow = Q.map(p => { const d = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...d); return [p[0] + d[0] / l * out, p[1] + d[1] / l * out] })
	Q.forEach((a, i) => { const b = Q[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L], lo = Math.min(S.g(...a), S.g(...b)) - 0.8, hi = Math.max(S.g(...a), S.g(...b)), f = foot - lo, m = Math.max(1, Math.round(L / 6.5)), H = []; for (let k = 0; k < m; k++) if (L > 8 && (k + i) % 4) H.push([[(k + 0.1) / m, (hi + 0.2 - lo) / f], [(k + 0.9) / m, (hi + 0.2 - lo) / f], [(k + 0.9) / m, (foot - 0.7 - lo) / f], [(k + 0.1) / m, (foot - 0.7 - lo) / f]])
		G.lit(upLight(hi, 6, 0.3)); G.as(CLAD, STONE); const F = G.slab([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], foot, b[1]], [a[0], foot, a[1]], o, H, { deep: 0.4 }); H.forEach((h, k) => glaze(G, F, h, 4, 3, { seed: i + k, veil: 0, k: 0.3 }))
		// the red storey: panels, a rib at every joint, two level joints
		const A = grow[i], Z = grow[(i + 1) % n], w = Math.hypot(Z[0] - A[0], Z[1] - A[1]), r = Math.round(w / 0.62), y = (p, v) => [p[0], v, p[1]]; G.lit((x, yy) => [0.42 * (1 - 0.5 * (yy - foot) / (top - foot)), 0.05, 0.03]); G.as(METAL, RED); G.slab(y(A, foot), y(Z, foot), y(Z, top), y(A, top), o, [], { s: 2.4 }); if (G.fine) for (let k = 0; k <= r; k++) { const p = mix(A, Z, k / r); G.as(METAL, k % 4 ? RED : RED_DARK); G.strut(y(p, foot), y(p, top), 0.09, k % 4 ? 0.13 : 0.2, o) } G.as(METAL, RED_DARK); for (const v of [foot + 0.1, (foot + top) / 2, top - 0.12]) G.strut(y(A, v), y(Z, v), 0.2, 0.22, o)
		G.lit(null); G.as(PLASTER, 0xd8d3c8); G.quad(y(a, foot), y(b, foot), y(Z, foot), y(A, foot), [0, -1, 0]) })
	floor(G, grow, top - 0.6, 4, () => G.as(ROOF, 0x9a9c98)); G.as(METAL, RED_DARK); G.mould(grow, top, [[0, 0], [0, 0.12], [-0.4, 0.12], [-0.4, -0.7]]); if (G.fine) for (const [x, z, w, d, h] of [[-38, -32, 3, 2, 2.2], [-31, -30, 2, 2, 1.7], [-24, -42, 3.4, 1.6, 2], [-18, -26, 1.4, 1.4, 1.2]]) { G.as(METAL, STEEL); G.box(x - w, x + w, top - 0.6, top - 0.6 + h, z - d, z + d, 'b') }
}

function atrium(G) { // the vault over the mall: a lens in plan, a grid of square panes on white ribs
	const { a, b, half, rise } = K.ATRIUM, A = [a[0], -a[1]], B = [b[0], -b[1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], v = [-u[1], u[0]], n1 = G.fine ? 30 : 8, n2 = G.fine ? 14 : 4, foot = 0.75
	const P = (s, t) => { const w = half * (1 - (2 * s - 1) ** 2) ** 0.72 + 0.05, k = (2 * t - 1), h = foot + rise * (1 - (2 * s - 1) ** 2) ** 0.9 * (1 - k * k); return [A[0] + u[0] * L * s + v[0] * w * k, h, A[1] + u[1] * L * s + v[1] * w * k] }
	for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([x, y]) => P(x / n1, y / n2)), e = q[1].map((c, k) => c - q[0][k]), f = q[3].map((c, k) => c - q[0][k]); G.pane(...(e[2] * f[0] - e[0] * f[2] > 0 ? q : [q[1], q[0], q[3], q[2]]), { veil: 0, seed: 0.25, size: [8, 8], at: [3, 3] }) }
	G.as(METAL, WHITE); G.lit(() => [0.16, 0.13, 0.09]); if (G.fine) { for (let i = 1; i < n1; i++) G.geo(tube(Array.from({ length: 9 }, (_, j) => P(i / n1, j / 8)), i % 5 ? 0.05 : 0.11, 16, 5)); for (let j = 1; j < n2; j++) G.geo(tube(Array.from({ length: 13 }, (_, i) => P(0.07 + 0.86 * i / 12, j / n2)), 0.045, 30, 5)) }
	const rim = t => Array.from({ length: 25 }, (_, i) => { const p = P(i / 24, t); return [p[0], p[2]] }), R = [...rim(0), ...rim(1).reverse().slice(1, -1)]; G.lit(null); G.as(CUT, PALE); kerb(G, R, 0, 0.5, 0.8)
}
function wedge(G) { // a sloping glass roof that rises out of a stone basin
	const P = K.WEDGE.map(([e, n]) => [e, -n]), c = [0, 1].map(i => P.reduce((t, p) => t + p[i] / P.length, 0)), Y = (x, z) => 0.7 + Math.max(0, (x + 21.5)) * 0.24; const n = G.fine ? 6 : 2, m = [c[0], Y(...c), c[1]]
	P.forEach((a, i) => { const b = P[(i + 1) % P.length], A = [a[0], Y(...a), a[1]], B = [b[0], Y(...b), b[1]], at = (s, t) => mix(mix(A, B, s), m, t); for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) { const q = [at(k / n, j / n), at((k + 1) / n, j / n), at((k + 1) / n, (j + 1) / n), at(k / n, (j + 1) / n)], e = q[1].map((v, w) => v - q[0][w]), f = q[3].map((v, w) => v - q[0][w]); G.pane(...(e[2] * f[0] - e[0] * f[2] > 0 ? q : [q[1], q[0], q[3], q[2]]), { veil: 0, seed: 0.25, size: [6, 6], at: [2, 2] }) }
		G.as(METAL, STEEL); G.geo(tube([A, m], 0.09, 1, 6)); if (G.fine) for (let j = 1; j < n; j++) { G.geo(tube([at(0, j / n), at(1, j / n)], 0.05, 1, 5)); G.geo(tube([at(j / n, 0), at(j / n, 1)], 0.045, 1, 5)) }
		const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = area(P) > 0 ? 1 : -1, o = [(b[1] - a[1]) / L * s, 0, -(b[0] - a[0]) / L * s]; G.as(CLAD, STONE); G.slab([a[0], 0, a[1]], [b[0], 0, b[1]], B, A, o); G.as(CUT, PALE); G.strut(A, B, 0.3, 0.25, o) })
	G.as(CUT, PALE); const R = smooth(around(c[0], c[1], 11.5, 12.8, 10), 48); kerb(G, R, 0, 0.45, 0.5)
}

function gardens(G, S) {
	for (const [i, r] of K.POOLS.entries()) { const P = smooth(r.map(([e, n]) => [e, -n]), 40), c = [0, 1].map(k => P.reduce((t, p) => t + p[k] / P.length, 0)), Q = area(P) > 0 ? [...P].reverse() : P, m = G.fine ? 5 : 1
		for (let k = 0; k < Q.length; k++) for (let j = 0; j < m; j++) { const a = Q[k], b = Q[(k + 1) % Q.length], f = (p, t) => { const q = mix(c, p, t); return [q[0], 0.16, q[1]] }, q = [f(a, j / m), f(a, (j + 1) / m), f(b, (j + 1) / m), f(b, j / m)], A = q[1], B = q[2], up = (B[2] - A[2]) * (c[0] - A[0]) - (B[0] - A[0]) * (c[1] - A[2]); G.pane(...(up > 0 ? [q[1], q[2], q[3], q[0]] : [q[2], q[1], q[0], q[3]]), { water: 1, seed: 0.4, at: [A[0] % 7 + 9, A[2] % 7 + 9], size: [20, 20] }) }
		G.as(CUT, 0xded8ca); G.lit(() => [0.05, 0.2, 0.24]); kerb(G, Q, 0, 0.55, 0.3); G.lit(null)
		if (G.fine) for (let k = 0; k < 7; k++) { const p = Q[(k * 5 + i * 3) % Q.length], d = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...d), x = p[0] + d[0] / l * 2.2, z = p[1] + d[1] / l * 2.2, w = [d[0] / l, d[1] / l], at = (a, b, y) => [x + w[0] * a - w[1] * b, y, z + w[1] * a + w[0] * b]; G.as(WOOD, TIMBER); for (const b of [-0.3, 0.3]) G.strut(at(-0.95, b, 0.3), at(0.6, b, 0.3), 0.07, 0.08, [0, 1, 0]); G.as(PLASTER, WHITE); G.quad(at(-0.95, -0.33, 0.42), at(-0.95, 0.33, 0.42), at(0.4, 0.33, 0.42), at(0.4, -0.33, 0.42), [0, 1, 0]); G.quad(at(0.4, -0.33, 0.42), at(0.4, 0.33, 0.42), at(1, 0.33, 0.95), at(1, -0.33, 0.95), [-w[0] * 0.6, 0.8, -w[1] * 0.6]); G.quad(at(0.4, -0.33, 0.36), at(0.4, 0.33, 0.36), at(1, 0.33, 0.89), at(1, -0.33, 0.89), [w[0] * 0.6, -0.8, w[1] * 0.6]); G.as(METAL, STEEL); for (const [a, b] of [[-0.85, -0.3], [-0.85, 0.3], [0.5, -0.3], [0.5, 0.3]]) G.geo(tube([at(a, b, 0), at(a, b, 0.32)], 0.02, 1, 5)) } }
	{ const [e, n, r] = K.TUB, z = -n; G.as(CUT, 0xded8ca); kerb(G, around(e, z, r + 0.5, r + 0.5, 32), 0, 0.55, 0.55); for (let i = 0; i < 24; i++) { const f = k => [e + Math.cos(k / 24 * 2 * PI) * r, 0.42, z + Math.sin(k / 24 * 2 * PI) * r]; G.pane(f(i + 1), f(i), [e, 0.42, z], [e, 0.42, z], { water: 1, seed: 0.4, size: [9, 9], at: [i * 0.4, 1] }) } }
	K.MOUNDS.forEach(([e, n, rx, ry, t], i) => { const z = -n; for (let k = 0; k < t; k++) { const f = 1 - k * 0.27, h = 0.55 * (k + 1), R = around(e + k * 0.4, z - k * 0.3, rx * f, ry * f, 40); G.as(CLAD, PALE); G.lit(upLight(0, 3, 0.2)); kerb(G, R, 0.55 * k, 0.3, 0.6); G.lit(null); G.as(TURF, GRASS); floor(G, around(e + k * 0.4, z - k * 0.3, rx * f - 0.28, ry * f - 0.28, 32), h - 0.04, 1.2, () => {}) }
		const top = 0.55 * t; tree(G, e + t * 0.35, z - 0.4, top - 0.1, 5.2 + (i % 3) * 0.7, i + 2); for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, q = 0.84; foliage(G, e + Math.cos(a) * rx * q, 0.75, z + Math.sin(a) * ry * q, 0.42, 0.36, i * 9 + k, 120, 0.13) } })
	for (const [i, [e, n]] of [[-28, -45], [12, -58], [40, -20], [41, -26], [14, 27], [21, 28], [-17, -22], [-16, -30]].entries()) { G.as(CUT, PALE); G.turn(e, -n, [[0.55, 0], [0.7, 0.75], [0.7, 0.85], [0.58, 0.85], [0.56, 0.7]], 20); cypress(G, e, -n, 2.6, i, 0.65) }
	for (const [e, n, a] of [[12, -52, 0.3], [33, 4, 1.1], [18, 24, 0], [36, -22, 1.4], [4, -87, 0.8]]) { const c = Math.cos(a), s = Math.sin(a), at = (x, z, y) => [e + c * x - s * z, y, -n + s * x + c * z]; G.as(WOOD, TIMBER); for (let k = 0; k < 5; k++) G.strut(at(-1.1, -0.2 + k * 0.1, 0.42), at(1.1, -0.2 + k * 0.1, 0.42), 0.08, 0.05, [0, 1, 0]); G.as(CUT, PALE); for (const x of [-0.8, 0.8]) G.strut(at(x, 0, 0), at(x, 0, 0.42), 0.4, 0.2, [c, 0, s]) }
	if (G.fine) for (const [e, n] of [[12, 20], [36, 6], [30, -20], [15, -54], [-22, -38], [2, -60], [10, -72], [36, -48], [-10, -88]]) { G.as(METAL, 0x3a3f40); G.turn(e, -n, [[0.09, 0], [0.09, 0.8], [0.1, 0.8], [0.1, 0.84]], 12); G.lit(() => [1, 0.85, 0.6]); G.as(PLASTER, WHITE); G.turn(e, -n, [[0.085, 0.62], [0.095, 0.63], [0.095, 0.77], [0.085, 0.78]], 12); G.lit(null) }
}

// at a tower's foot: real uprights and floor bars over the glass for as high as the eye can tell, fins on its three edges all the way up,
// the glowing lobby, the thick white canopy on its fat slanted columns
function foot(G, { p, h, at }) {
	const from = [0], line = p.sides.map(S => { const d = [0]; for (let i = 1; i < S.length; i++) { const a = p.at(S[i - 1], 0), b = p.at(S[i], 0); d.push(d.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1])) } from.push(from.at(-1) + d.at(-1)); return d }), per = from.at(-1), N = Math.round(per / PANE), w = per / N
	const find = m => { m = (m % per + per) % per; let k = 0; while (k < 2 && m >= from[k + 1]) k++; const d = line[k]; m -= from[k]; let i = 1; while (i < d.length - 1 && d[i] < m) i++; const t = (m - d[i - 1]) / (d[i] - d[i - 1]); return [p.sides[k][i - 1], p.sides[k][i], t] }, pt = (m, y) => { const [a, b, t] = find(m), q = mix(at(a, y), at(b, y), t); return [q[0], y, q[1]] }
	const c0 = at([0.45, 0], 20), out = (m, y) => { const a = pt(m - 0.3, y), b = pt(m + 0.3, y), n = [-(b[2] - a[2]), 0, b[0] - a[0]], l = Math.hypot(n[0], n[2]), s = n[0] * (a[0] - c0[0]) + n[2] * (a[2] - c0[1]) > 0 ? 1 : -1; return n.map(v => v / l * s) }
	if (G.fine) { G.as(METAL, 0x59646a); const F = Math.floor(h * 0.985 / FLOOR), plant = y => (y > 0.592 * h - 1 && y < 0.628 * h) || (y > 0.856 * h - 1 && y < 0.874 * h); for (let i = 0; i < N; i++) { const m = i * w; for (let f = 0; f < F; f += 2) { const y = f * FLOOR, e = Math.min(F, f + 2) * FLOOR; G.strut(pt(m, y), pt(m, e), 0.06 * (1 - 0.5 * (y / h) ** 2), 0.13, out(m + 0.4, y + 2)) } } for (let f = 0; f <= F; f++) for (const dy of f < F ? [0, FLOOR * 0.22] : [0]) for (let i = 0; i < N; i++) { const y = f * FLOOR + dy; if (plant(y)) continue; G.strut(pt(i * w + 0.03, y), pt((i + 1) * w - 0.03, y), 0.055, 0.1, out((i + 0.5) * w, y)) } }
	G.as(METAL, 0x2b3032); const lv = G.fine ? 72 : 24; for (const m of from.slice(0, 3)) for (let i = 0; i < lv; i++) { const y0 = Math.max(0, h * i / lv), y1 = h * (i + 1) / lv, a = pt(m, y0), b = pt(m, y1), c = at([0.45, 0], y0), d = [a[0] - c[0], 0, a[2] - c[1]], l = Math.hypot(d[0], d[2]); G.strut(a.map((v, k) => v - d[k] / l * 0.2), b.map((v, k) => v - d[k] / l * 0.2), 0.42, 0.42, d.map(v => v / l)) }
	{ const t = at([0.5, 0], h); G.as(METAL, STEEL); G.turn(t[0], t[1], [[0.5, h - 0.2], [0.42, h + 0.5], [0.09, h + 0.8], [0.06, h + 3.4], [0.02, h + 3.6]], 10) } // the light and the lightning rod on the tip
	// the canopy: round the outer edge of the west tower, by the inner corner that faces the street on the other two
	const S = p.axis[0] < -0.7 ? [from[2] + 0.42 * (per - from[2]), per + 0.6 * from[1]] : p.axis[1] > 0 ? [from[2], from[2] + 0.62 * (per - from[2])] : [0.38 * from[1], from[1]], Lc = S[1] - S[0], D = u => 0.5 + 6.4 * Math.sin(PI * Math.min(1, Math.max(0, u))) ** 0.62
	const X = (u, d, y) => { const m = S[0] + Lc * u, a = pt(m, 5), n = [0, 0, 0]; for (const k of [-3, -1.5, 0, 1.5, 3]) out(m + k, 5).forEach((v, i) => { n[i] += v }); const l = Math.hypot(n[0], n[2]); return [a[0] + n[0] / l * d, y, a[2] + n[2] / l * d] }
	const prof = v => { const a = PI * (v * 1.0); return v < 0.42 ? [1 - 0.12 * 0 - (0.42 - v) / 0.42, 0.62 - 0.1 * (v / 0.42)] : v > 0.58 ? [1 - (v - 0.58) / 0.42, -0.34 + 0.2 * (v - 0.58) / 0.42] : [1 + 0.0 * a, 0.52 - 0.86 * (v - 0.42) / 0.16] }, bulge = v => (v > 0.42 && v < 0.58 ? 0.34 * Math.sin(PI * (v - 0.42) / 0.16) : 0)
	G.as(PLASTER, WHITE); G.lit((x, y, z, n) => (n.y < -0.2 ? [0.62, 0.52, 0.36] : [0.05, 0.05, 0.05])); const skin = (u, v) => { const q = prof(v); return X(u, -0.3 + (D(u) + 0.3) * q[0] + bulge(v), 5.9 + 0.5 * Math.sin(PI * u) + q[1] * (0.5 + 0.5 * Math.sin(PI * u) ** 0.5)) }, a = skin(0.5, 0.2), b = skin(0.51, 0.2), c = skin(0.5, 0.21), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0 ? 1 : -1; G.loft(skin, 72, 36, up)
	for (const u of [0.24, 0.5, 0.76]) { const f = X(u, D(u) * 0.48, 0), t = X(u, D(u) * 0.7, 5.9), s = X(u + 0.01, D(u) * 0.48, 0), k = Math.hypot(s[0] - f[0], s[2] - f[2]), e = [(s[0] - f[0]) / k, (s[2] - f[2]) / k], sh = (a, v) => { const y = -0.1 + 6 * v, r = 0.62 - 0.16 * Math.sin(PI * v) + 0.5 * Math.max(0, v - 0.75) ** 1.5 * 4, q = mix(f, t, v), A = Math.cos(a * 2 * PI) * r * 1.7, C = Math.sin(a * 2 * PI) * r; return [q[0] + e[0] * A - e[1] * C, y, q[2] + e[1] * A + e[0] * C] }; G.lit(upLight(0, 6, 0.6)); G.loft(sh, 28, 14, (() => { const p0 = sh(0, 0.5), p1 = sh(0.02, 0.5), c1 = mix(f, t, 0.5), n = [p1[2] - p0[2], p1[0] - p0[0]]; return -(n[0] * 1 * (p0[0] - c1[0]) - n[1] * (p0[2] - c1[2])) > 0 ? 1 : -1 })()) }
	// the lobby: a taller, clear glass front with doors under the canopy
	G.lit(null); const k0 = Math.ceil((S[0] + 0.16 * Lc) / w), k1 = Math.floor((S[0] + 0.84 * Lc) / w); for (let i = k0; i < k1; i++) { const y1 = 4.9, n = out((i + 0.5) * w, 3), o = (m, y) => pt(m, y).map((v, k) => v + n[k] * 0.32), q = [o(i * w, 0), o((i + 1) * w, 0), o((i + 1) * w, y1), o(i * w, y1)], r = (q[1][0] - q[0][0]) * n[2] - (q[1][2] - q[0][2]) * n[0]; G.pane(...(r < 0 ? [q[1], q[0], q[3], q[2]] : q), { veil: 0, seed: 0.021 + (i % 5) * 1e-4, at: [(i % 4) * w, 0], size: [4 * w, y1] }); if (!G.fine) continue; G.as(METAL, STEEL); G.strut(q[0], q[3], 0.07, 0.12, n); G.strut(q[3], q[2], 0.16, 0.16, n); if ((i - k0) % 6 === 3) { for (const y of [2.5]) G.strut(o(i * w, y), o((i + 1) * w, y), 0.1, 0.14, n); G.geo(tube([o((i + 0.5) * w, 0.8).map((v, k) => v + n[k] * 0.1), o((i + 0.5) * w, 1.6).map((v, k) => v + n[k] * 0.1)], 0.02, 1, 6)) } }
}

function hotelDoor(G, line, r, { y0 }) { // the green glass canopy over the hotel's entrance, on steel arms
	const { o, u, n } = line, L = r.s[1] - r.s[0], at = (s, d, y) => v3([o[0] + u[0] * s - n[0] * d, o[1] + u[1] * s - n[1] * d], y), s0 = r.s[0] + L * 0.12, s1 = r.s[0] + L * 0.6, y = y0 + 4.6, m = G.fine ? 8 : 2
	for (let i = 0; i < m; i++) { const a = s0 + (s1 - s0) * i / m, b = s0 + (s1 - s0) * (i + 1) / m; for (const f of [0]) { const q = [at(a, -1, y), at(b, -1, y), at(b, 5.2, y + 0.9), at(a, 5.2, y + 0.9)].map(p => [p[0], p[1] + (f ? 0 : 0.05), p[2]]); const e = q[1].map((v, k) => v - q[0][k]), g = q[3].map((v, k) => v - q[0][k]), up = e[2] * g[0] - e[0] * g[2] > 0; G.pane(...(up === !f ? q : [q[1], q[0], q[3], q[2]]), { clear: 1 }) } }
	G.as(METAL, STEEL); for (let i = 0; i <= m; i++) { const s = s0 + (s1 - s0) * i / m; G.geo(tube([at(s, -1.4, y - 0.12), at(s, 5.3, y + 0.8)], 0.07, 1, 6)); if (G.fine && i % 2 === 0) G.geo(tube([at(s, -2, y + 4), at(s, 4.4, y + 0.75)], 0.035, 1, 6)) } G.geo(tube([at(s0 - 0.2, 5.25, y + 0.84), at(s1 + 0.2, 5.25, y + 0.84)], 0.08, 1, 8))
	G.as(PAVED, PALE); G.quad(at(s0 - 1, -0.5, y0 + 0.06), at(s1 + 1, -0.5, y0 + 0.06), at(s1 + 1, 5.5, y0 + 0.06), at(s0 - 1, 5.5, y0 + 0.06), [0, 1, 0])
}

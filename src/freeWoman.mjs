// Draws the stone of the Free Woman monument (measures and sources: freeWomanCore.mjs) with buildKit.mjs: the pillar, the
// round steps, the paved round and the terrace behind, the planted slopes. The bronze on top is data/models/free_woman.glb
// (scripts/build_free_woman.mjs), put there by data/monuments.json.
// Guesses: the pillar's back, which plants grow where, the evening light.
import * as THREE from 'three'
import { raise, foliage, CUT, PAVED, TURF } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=6'
import * as K from './freeWomanCore.mjs?v=1'

const { STEPS, UP, PLAZA, TERRACE, PILLAR, BUTTRESS, PLINTH, depth } = K
const GRANITE = [0x3d3b3a, 0x353332, 0x434140, 0x393736], JOINT = 0x63605d, PAVING = 0xc6b3a1, EDGE = 0xbfa48f, BORDER = 0x77777a, GREEN = 0x55703a, SOIL = 0x6b5640, LOW = -1.6, Y = [0, 1, 0]
const chance = i => { const v = Math.sin(i * 12.9898 + 7.3) * 43758.5453; return v - Math.floor(v) }

export function freeWoman(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1)
	const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	const under = ground ? (() => { const g0 = ground(...xz(...spec.level)); return (x, z) => ground(...xz(x, -z)) - g0 })() : () => -0.3
	const group = raise(G => draw(G, under), { matrix: M, uNight, small, near: 130, name: 'free-woman', px: 3072 })
	// what one walks on and into: the slope, the paving, the steps, the terrace, the pillar with the slab behind it
	group.userData.solids = solidParts().map(([P, top]) => ({ P: P.map(([x, z]) => xz(x, -z)), holes: [], bottom: y - 2, top: y + top }))
	return group
}

// [outline in the monument's frame, height of its top]
export function solidParts() {
	const half = (r, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * r, Math.sin(a) * r] }), rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], { half: H, back: B, stairs: [s0, s1] } = TERRACE
	const P = [[half(PLAZA.edge + 1), -0.32], [half(PLAZA.edge), 0]]
	for (let i = 0; i < STEPS.n; i++) P.push([half(STEPS.r + STEPS.tread * (STEPS.n - 1 - i)), STEPS.rise * (i + 1)])
	for (const s of [-1, 1]) for (let i = 1; i < STEPS.n; i++) { const [a, b] = s < 0 ? [-s1, -s0] : [s0, s1]; P.push([rect(a, b, 0, 0.32 * (STEPS.n - i)), STEPS.rise * i]) }
	P.push([rect(-H, H, B, 0), UP], [rect(-PILLAR.half, PILLAR.half, PILLAR.front - PILLAR.foot, PILLAR.front), UP + PILLAR.h], [rect(-BUTTRESS.half, BUTTRESS.half, BUTTRESS.foot, BUTTRESS.front), UP + BUTTRESS.h], [rect(-PLINTH.half, PLINTH.half, PLINTH.back, PLINTH.front), UP + PLINTH.h])
	return P
}

// a guess: two lamps in the paving before it
function flood(x, y, z, n) {
	if (Math.abs(x) < 1.1 && z > -2.7 && z < 1.2 && y > UP + 0.05) { const k = (n.z > 0.5 ? 0.3 : 0.1) * Math.max(0.25, 1 - y / 16); return [k, 0.92 * k, 0.78 * k] }
	const k = y > UP - 0.01 && y < UP + 0.01 && n.y > 0.8 && z > -0.01 ? 0.1 * Math.max(0, 1 - Math.hypot(x, z) / STEPS.r) : 0; return k ? [k, 0.92 * k, 0.78 * k] : null
}

function draw(G, under) {
	G.lit(flood); const fine = G.fine, n = fine ? 48 : 14
	const ring = (r, k, from = 0, to = Math.PI) => Array.from({ length: k + 1 }, (_, i) => { const a = from + (to - from) * i / k; return [Math.cos(a) * r, Math.sin(a) * r] }) // from the east round the south to the west
	const flat = (a, b, ya, yb = ya, up = Y) => { for (let i = 0; i < a.length - 1; i++) G.quad([a[i][0], ya, a[i][1]], [a[i + 1][0], ya, a[i + 1][1]], [b[i + 1][0], yb, b[i + 1][1]], [b[i][0], yb, b[i][1]], up) }
	const wall = (S, y0, y1) => { for (let i = 0; i < S.length - 1; i++) { const m = [S[i][0] + S[i + 1][0], S[i][1] + S[i + 1][1]], l = Math.hypot(...m); G.quad([S[i][0], y0, S[i][1]], [S[i + 1][0], y0, S[i + 1][1]], [S[i + 1][0], y1, S[i + 1][1]], [S[i][0], y1, S[i][1]], [m[0] / l, 0, m[1] / l]) } }
	// the paved round, in rings so that its slabs stay small, and its border
	const R = [0.01, 3, 6, PLAZA.r]; G.as(PAVED, PAVING); for (let i = 1; i < R.length; i++) flat(ring(R[i - 1], n), ring(R[i], n), 0)
	const e0 = ring(PLAZA.r, n), e1 = ring(PLAZA.edge, n); G.as(CUT, BORDER); flat(e0, e1, 0.015); wall(e1, LOW, 0.015)
	// the steps, each with a pale worn nosing
	for (let i = 0; i < STEPS.n; i++) { const y = STEPS.rise * (i + 1), r = STEPS.r + STEPS.tread * (STEPS.n - 1 - i), S = ring(r, n), I = ring(Math.max(0.01, r - STEPS.tread - 0.1), n); G.as(CUT, EDGE); wall(S, y - STEPS.rise, y - 0.035); G.as(CUT, 0xcdb9a6); wall(ring(r + 0.02, n), y - 0.035, y); flat(ring(r + 0.02, n), I, y) }
	const T = [0.01, 1.2, 2.3, STEPS.r - 0.1]; G.as(PAVED, PAVING); for (let i = 1; i < T.length; i++) flat(ring(T[i - 1], n), ring(T[i], n), UP)
	// the terrace behind, its low walls, a small stair on each side
	const { half: H, back: B, stairs: [s0, s1] } = TERRACE; G.as(PAVED, PAVING); G.face([-H, UP, 0], [H, UP, 0], [H, UP, B], [-H, UP, B], 3)
	G.as(CUT, EDGE); G.face([-H, LOW, B], [-H, LOW, 0], [-H, UP, 0], [-H, UP, B]); G.face([H, LOW, 0], [H, LOW, B], [H, UP, B], [H, UP, 0]); G.face([H, LOW, B], [-H, LOW, B], [-H, UP, B], [H, UP, B])
	for (const s of [-1, 1]) {
		const span = (a, b) => s < 0 ? [-b, -a] : [a, b]
		for (const [a, b] of [[STEPS.r, s0], [s1, H]]) { const [p, q] = span(a, b); G.as(CUT, EDGE); G.face([p, LOW, 0], [q, LOW, 0], [q, UP, 0], [p, UP, 0]); G.as(CUT, 0xcdb9a6); G.box(p, q, UP - 0.05, UP + 0.012, -0.34, 0.03, 'bk') }
		const [p, q] = span(s0, s1); G.as(CUT, 0xcdb9a6); for (let i = 0; i < STEPS.n - 1; i++) G.box(p, q, -0.02, STEPS.rise * (i + 1), 0, 0.32 * (STEPS.n - 1 - i), 'bk'); G.face([p, UP - STEPS.rise, 0], [q, UP - STEPS.rise, 0], [q, UP, 0], [p, UP, 0])
	}
	if (fine) { G.as(CUT, 0x58514c); for (let i = -9; i <= 9; i++) for (let j = 1; j < 8; j++) { const x = i * 1.27, z = -j * 1.22; if (Math.abs(x) < 1.6 && z > -2.9) continue; G.quad([x - 0.07, UP + 0.004, z + 0.07], [x + 0.07, UP + 0.004, z + 0.07], [x + 0.07, UP + 0.004, z - 0.07], [x - 0.07, UP + 0.004, z - 0.07], Y) } } // little dark stones set in the paving
	// the slopes: from the border down to the lawn, and the beds beside the terrace
	const slope = (A, B, ya) => { for (let i = 0; i < A.length - 1; i++) { const at = (p, q, t) => { const y = Math.min(ya, under(...q) - 0.06); return [p[0] + (q[0] - p[0]) * t, ya + (y - ya) * t, p[1] + (q[1] - p[1]) * t] }; for (const [a, b, c] of [[0, 0.66, SOIL], [0.66, 1, GREEN]]) { G.as(TURF, c); G.quad(at(A[i], B[i], a), at(A[i + 1], B[i + 1], a), at(A[i + 1], B[i + 1], b), at(A[i], B[i], b), Y) } } }
	slope(e1, ring(PLAZA.edge + PLAZA.bank, n), 0)
	for (const s of [-1, 1]) { const x0 = s * H, x1 = s * (H + 2.4), k = fine ? 6 : 2, L = x => Array.from({ length: k + 1 }, (_, i) => [x, B * i / k]); slope(L(x0), L(x1), UP - 0.1) }
	pillar(G); beds(G, under)
}

function pillar(G) {
	const { half: w, front: f, h, courses, course } = PILLAR, y0 = UP, Yc = [...Array.from({ length: courses + 1 }, (_, i) => i * course), h]
	for (let i = 1; i < Yc.length; i++) {
		const a = Yc[i - 1], b = Yc[i], za = f - depth(a), zb = f - depth(b), P = (x, y, z) => [x, y0 + y, z]; G.as(CUT, GRANITE[Math.floor(chance(i) * 4)], 0.9 + 0.25 * chance(i * 3.7))
		G.face(P(-w, a, f), P(w, a, f), P(w, b, f), P(-w, b, f)); G.face(P(w, a, za), P(-w, a, za), P(-w, b, zb), P(w, b, zb)); G.face(P(w, a, f), P(w, a, za), P(w, b, zb), P(w, b, f)); G.face(P(-w, a, za), P(-w, a, f), P(-w, b, f), P(-w, b, zb))
		if (!G.fine || i === Yc.length - 1) continue
		G.as(CUT, JOINT); const y = y0 + b, j = 0.014; G.strut([-w, y, f], [w, y, f], j, 0.002, [0, 0, 1]); G.strut([-w, y, zb], [w, y, zb], j, 0.002, [0, 0, -1]); for (const s of [-1, 1]) G.strut([s * w, y, zb], [s * w, y, f], j, 0.002, [s, 0, 0])
		if (i % 2) for (const s of [-1, 1]) G.strut([s * w, y0 + a, (za + f) / 2], [s * w, y, (zb + f) / 2], j, 0.002, [s, 0, 0])
	}
	// pale veins in the polished granite: bundles of hair-thin strands, fading out at both ends
	if (G.fine) for (const [x, y, l, d] of [[0.2, 6.5, 1, -0.3], [-0.3, 5.3, 0.7, 0.25], [0.35, 3.9, 0.8, -0.3], [-0.4, 8.3, 0.6, 0.2], [0.02, 2.4, 0.6, 0.35], [0.45, 9.5, 0.7, -0.35]]) for (let k = 0; k < 3; k++) { let p = [x + (chance(x * 31 + k) - 0.5) * 0.1, UP + y - 0.25 * k * chance(y + k), f]; for (let i = 0; i < 9; i++) { const q = [p[0] + d * l / 9 + (chance(x * 9 + i + k * 17) - 0.5) * 0.035, p[1] - l / 9, f], m = Math.sin((i + 0.5) / 9 * Math.PI); G.as(CUT, new THREE.Color(0x45423f).lerp(new THREE.Color(0x85817c), m * 0.4).getHex()); G.strut(p, q, 0.002 + 0.005 * m, 0.001, [0, 0, 1]); p = q } }
	const top = f - PILLAR.top; G.as(CUT, GRANITE[1]); G.face([-w, y0 + h, f], [w, y0 + h, f], [w, y0 + h, top], [-w, y0 + h, top])
	// the block that leans on its back, and the low slab under both
	const { half: b, front: z0, foot, head, h: bh } = BUTTRESS, Q = (x, y, z) => [x, y0 + y, z]; G.as(CUT, GRANITE[3])
	G.face(Q(-b, 0, z0), Q(b, 0, z0), Q(b, bh, z0), Q(-b, bh, z0)); G.face(Q(b, 0, foot), Q(-b, 0, foot), Q(-b, bh, head), Q(b, bh, head)); G.face(Q(-b, bh, z0), Q(b, bh, z0), Q(b, bh, head), Q(-b, bh, head))
	G.face(Q(b, 0, z0), Q(b, 0, foot), Q(b, bh, head), Q(b, bh, z0)); G.face(Q(-b, 0, foot), Q(-b, 0, z0), Q(-b, bh, z0), Q(-b, bh, head))
	G.as(CUT, GRANITE[1]); G.box(-PLINTH.half, PLINTH.half, y0, y0 + PLINTH.h, PLINTH.back, PLINTH.front, 'b')
}

// shrubs and flowers as in the spring of 2026: loose clumps on the slopes, thicker beside the terrace
function beds(G, under) {
	const BUSH = [0x4b6334, 0x5c7540, 0x3f562d, 0x6d8448], GREY = [0x7d8a6c, 0x8d987b, 0x6d7b5c], FLOWERS = [[0xd9c04a, 0xe2cf6a, 0x6d8448], [0xc76a94, 0xd88bab, 0x5c7540], [0xe6e3da, 0xd8d2c8, 0x6d8448]]
	const put = (x, z, r, h, seed, tones, top) => { if (G.fine) foliage(G, x, top + h * 0.45, z, r, h * 0.6, seed, Math.round(260 * r + 60), 0.13, tones); else { G.as(TURF, new THREE.Color(tones[tones.length - 1]).lerp(new THREE.Color(tones[0]), 0.3).getHex()); G.turn(x, z, [[r * 0.9, 0], [r, h * 0.4], [r * 0.6, h * 0.85], [0.02, h]], 10, top) } }
	const on = (x, z, edge, y) => { const r = Math.hypot(x, z), t = z > 0 ? (r - edge) / PLAZA.bank : (Math.abs(x) - TERRACE.half) / 2.4, g = Math.min(y, under(x, z)); return y + (g - y) * Math.min(1, Math.max(0, t)) - 0.05 }
	const pick = (k, i) => k > 0.62 ? BUSH : k > 0.36 ? GREY : FLOWERS[i % 3]
	for (let row = 0; row < 2; row++) { const n = G.fine ? 34 : 18; for (let i = 0; i < n; i++) { const c = i + row * 61, a = 0.06 + (Math.PI - 0.12) * (i + 0.3 + 0.5 * chance(c)) / n, r = PLAZA.edge + 0.35 + 0.65 * row + 0.15 * chance(c * 2.3), x = Math.cos(a) * r, z = Math.sin(a) * r, k = chance(Math.floor(c / 3) * 5.1); put(x, z, 0.3 + 0.24 * chance(c * 7.7), (row ? 0.28 : 0.42) + 0.32 * k, c * 3.3, pick(k, Math.floor(c / 3)), on(x, z, PLAZA.edge, 0)) } }
	for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const z = TERRACE.back * (i + 0.5) / 18, x = s * (TERRACE.half + 0.4 + 0.75 * (i % 2) + 0.25 * chance(i * 4.1 + s)), k = chance(Math.floor(i / 2) * 6.3 + s * 2); put(x, z, 0.42 + 0.3 * k, 0.5 + 0.7 * k, i * 2.9 + s, i % 5 === 1 ? FLOWERS[i % 3] : BUSH, on(x, z, 0, UP - 0.1)) }
}

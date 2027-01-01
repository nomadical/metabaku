// Draws Baku Business Centre (measures and sources: businessCentreCore.mjs) with buildKit.mjs.
// Guesses: the rooms, the plant on the roof, how it is lit at night.
import * as THREE from 'three'
import { raise, foliage, tube, CUT, METAL, PAVED, PLASTER, ROOF, WOOD } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=4'
import { line } from './letters.mjs?v=4'
import * as K from './businessCentreCore.mjs?v=1'

const DARK = 0x807b77, SEAM = 0xb4b7ba, UNDER = 0x6a6b6d, TOP = 0xb4b4b6, WHITE = 0xe6e6e1, PALE = 0xd9d3c5, GAP = 0xaaa498, STEEL = 0xb0b3b6, FRAME = 0x9aa3a3, BLACK = 0x1b1d20, BRONZE = 0x4a352b
const { half, high, glass, over, soffit, plinth, fall, LEVELS, END, DRUM, drumZ, drumTop, OVAL, SKY, ARCH, NICHE, vault, BLADE, bladeAt, bladeTop, DECK } = K, LOW = -1.3, UP = [0, 1, 0], OUT = [0, 0, 1]
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), chance = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v) }

export function businessCentre(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	return raise(draw, { matrix: M, uNight, small, near: 210, name: 'business-centre', glass: { tint: 0x566e67, warm: 0.4 }, px: 4096 })
}

// lamps at the gateway's foot and in its niche, and under the roof by the sea
function flood(x, y, z, n) {
	if (z > -3 && Math.abs(x) < ARCH.w && y < ARCH.top) { const k = 0.34 - 0.016 * y; return [k, 0.86 * k, 0.64 * k] }
	if (z > -16 && y < 34 && n.y < 0.5) { const k = 0.05 + 0.2 * Math.max(0, 1 - y / 26) ** 1.6; return [k, 0.92 * k, 0.8 * k] }
	if (z < -58 && n.y < -0.5) return [0.13, 0.12, 0.1]
	return z < -58 && y < 14 && n.y < 0.5 ? [0.05, 0.046, 0.04] : null
}

function draw(G) {
	G.lit(flood); const fine = G.fine
	const flat = (P, n) => { for (let i = 1; i + 1 < P.length; i++) { const a = P[0], b = P[i], d = P[i + 1], u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c); if (l < 1e-7) continue; const s = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0 ? -1 : 1, N = c.map(v => v * s / l); s < 0 ? G.tri(a, d, b, N) : G.tri(a, b, d, N) } }
	const rod = (a, b, r, n = 8) => { if (!fine) n = 5; G.geo(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, r, n)) }
	// glass whose corners may fall together, turned to the side n
	const pane = (a, b, c, d, n, o) => { let Q = [a, b, c, d]; const L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (L(a, d) < 0.02) Q = [b, c, d, a]; const [p, q, , r] = Q, u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), s = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]; if (s < 0) Q = [Q[1], Q[0], Q[3], Q[2]]; G.pane(...Q, o) }

	// ---------- the ring of the roof: a leaf in plan, one sloping plane, thin at the lip ----------
	const [Z0, Z1] = K.ENDS, m = fine ? 46 : 14, st = i => { const t = i / m, zo = Z0 + (Z1 - Z0) * t, zi = Z0 + (K.FRONT - Z0) * t; return { o: [half(zo), zo], i: [half(zi) - K.STRIP, zi] } }, S = Array.from({ length: m + 1 }, (_, i) => st(i)), [LIP, DEEP] = K.THICK
	const inner = zi => zi > DECK.step ? DECK.y : zi > END.top ? high(zi) - 1.3 : high(zi) - DEEP
	const strip = (A, B, out, lines) => { // between two stations, each {o, i}; out: the lip's normal
		const p = (q, d) => [q[0], high(q[1]) - d, q[1]], n = [-out[0], 0, -out[2]]
		G.as(METAL, TOP); flat([p(A.o, 0), p(B.o, 0), p(B.i, 0), p(A.i, 0)], UP); G.as(METAL, 0x7d8085); flat([p(A.o, LIP), p(B.o, LIP), p(B.o, 0), p(A.o, 0)], out)
		G.as(METAL, UNDER); flat([p(A.o, LIP), p(B.o, LIP), p(B.i, DEEP), p(A.i, DEEP)], [0, -1, 0]); G.as(METAL, 0x5d6065); const f = q => [q[0], inner(q[1]), q[1]]; flat([f(A.i), f(B.i), p(B.i, 0), p(A.i, 0)], n)
		if (!fine) return
		G.as(METAL, 0x7e8186); const at = (A, t, y0, y1) => { const q = mix(A.o, A.i, t); return [q[0], high(q[1]) - (y0 + (y1 - y0) * t), q[1]] }; for (const t of lines) { G.strut(at(A, t, LIP, DEEP), at(B, t, LIP, DEEP), 0.03, 0.006, [0, -1, 0]); G.strut(at(A, t, 0, 0), at(B, t, 0, 0), 0.045, 0.008, UP) }
		G.strut(at(A, 0.02, LIP, DEEP), at(A, 1, LIP, DEEP), 0.03, 0.007, [0, -1, 0]); G.strut(at(A, 0, 0, 0), at(A, 1, 0, 0), 0.045, 0.009, UP); G.strut(p(A.o, LIP), p(A.o, 0), 0.03, 0.006, out)
	}
	const flip = q => ({ o: [-q.o[0], q.o[1]], i: [-q.i[0], q.i[1]] })
	for (let i = 0; i < m; i++) for (const s of [1, -1]) { const A = s > 0 ? S[i] : flip(S[i]), B = s > 0 ? S[i + 1] : flip(S[i + 1]); strip(A, B, [s, 0, (B.o[1] - A.o[1]) ? s * (A.o[0] - B.o[0]) / (B.o[1] - A.o[1]) * s : 0], [0.25, 0.5, 0.75]) }
	{ const e = S[m], n = fine ? 12 : 2, at = t => ({ o: [e.o[0] * t, Z1], i: [e.i[0] * t, K.FRONT] }); for (let i = 0; i < n; i++) strip(at(1 - 2 * i / n), at(1 - 2 * (i + 1) / n), [0, 0, -1], [0.2, 0.4, 0.6, 0.8]) }

	// ---------- the long glass walls ----------
	const [zA, H] = [K.START, END.y1 - END.y0], N = 32, foot = u => zA + (END.foot - zA) * u, zAt = (u, y) => foot(u) + (END.top - END.foot) * Math.min(1.12, Math.max(0, (y - END.y0) / H)) * u ** 3
	const on = (s, u, y, d = 0) => { const z = zAt(u, y); return [s * (glass(z) + d), y, z] }, lid = u => { let y = 10; for (let i = 0; i < 6; i++) { const z = zAt(u, y); y = soffit(z, over(z)) } return y }
	for (const s of [1, -1]) {
		const step = fine ? 1 : 4
		for (let i = 0; i < N; i += step) {
			const u = i / N, w = (i + step) / N, p0 = plinth(foot(u)) - 0.05, p1 = plinth(foot(w)) - 0.05, l0 = lid(u), l1 = lid(w), n = [s, 0, 0]
			for (let k = 0; k < LEVELS.length; k++) {
				const y0 = k ? LEVELS[k] : -3, y1 = LEVELS[k + 1] ?? 30, a = Math.min(l0, Math.max(y0, p0)), b = Math.min(l1, Math.max(y0, p1)), c = Math.max(b, Math.min(l1, y1)), d = Math.max(a, Math.min(l0, y1)); if (c - b < 0.03 && d - a < 0.03) continue
				const room = (i / 3 | 0) + k * 40 + (s > 0 ? 0 : 500), A = on(s, u, a), B = on(s, w, b), C = on(s, w, c), D = on(s, u, d)
				pane(A, B, C, D, n, { size: [K.BAY * 3, 3.1], at: [(i % 3) * K.BAY, 0], seed: chance(room, 1), veil: 0.22, light: 1.2 })
				if (!fine) continue
				G.as(METAL, FRAME); if (k && y0 > p0 && y0 < l0 && y0 > p1 && y0 < l1) G.strut(on(s, u, y0), on(s, w, y0), 0.07, 0.07, n)
				if (chance(room * 3 + i, 4) < 0.06 && c - b > 2.6 && d - a > 2.6) { G.as(METAL, 0xc3c9c8); for (const t of [0.3, 0.62]) G.strut(mix(A, D, t), mix(B, C, t), 0.07, 0.08, n); G.strut(mix(A, B, 0.04), mix(D, C, 0.04), 0.06, 0.08, n); G.strut(mix(A, B, 0.96), mix(D, C, 0.96), 0.06, 0.08, n) } // a sash one can open
			}
			if (fine) { G.as(METAL, FRAME); G.strut(on(s, u, p0), on(s, u, l0), 0.065, 0.1, n); G.as(METAL, UNDER); G.strut(on(s, u, l0 - 0.12), on(s, w, l1 - 0.12), 0.3, 0.12, n) }
		}
		// the pale battered foot under them
		const q = fine ? 24 : 6, zz = i => zA + (END.foot + 0.2 - zA) * i / q; for (let i = 0; i < q; i++) { const a = zz(i), b = zz(i + 1), P = (z, y) => { const h = plinth(z) - fall(z), t = Math.max(0, (y - fall(z)) / h); return [s * (glass(z) + 0.14 + Math.min(0.75, h * 0.14) * (1 - t)), y, z] }, r = fine ? 4 : 1
			G.as(PLASTER, PALE); for (let j = 0; j < r; j++) { const h = (z, j) => j ? fall(z) + (plinth(z) - fall(z)) * j / r : fall(z) - 0.9; flat([P(a, h(a, j)), P(b, h(b, j)), P(b, h(b, j + 1)), P(a, h(a, j + 1))], [s, 0.1, 0]) } flat([P(a, plinth(a)), P(b, plinth(b)), [s * (glass(b) - 0.3), plinth(b), b], [s * (glass(a) - 0.3), plinth(a), a]], UP)
			if (fine) { G.as(CUT, GAP); if (plinth(a) > fall(a) + 0.6) G.strut(P(a, fall(a)), P(a, plinth(a)), 0.02, 0.004, [s, 0, 0]); for (const y of [0.2, 1.8, 3.4, 5, 6.6]) if (y < plinth(b)) G.strut(P(a, y), P(b, y), 0.02, 0.004, [s, 0, 0]) }
		}
		// the leaning ladder of steel beyond the glass
		const rail = (d, y) => { const z = END.foot - d + (END.top - END.foot) * (y - END.y0) / H; return [s * (glass(END.foot) + 0.35 - 0.05 * y), y, z] }, box = (p, q, w) => { const n = [s, 0, 0]; G.strut(p, q, w, 0.16, n); G.strut(p, q, w, 0.16, [-s, 0, 0]) }
		G.as(METAL, 0x7b7e82); for (const d of [1.1, 2.9]) { const t = high(END.top - d) - 1.1; box(rail(d, END.y0 - 1.2), rail(d, t), 0.36) } for (let y = 0.6; y < 10.6; y += 2.5) box(rail(1.1, y), rail(2.9, y), 0.26)
	}

	// ---------- the glass wall towards the sea, leaning out over its terrace ----------
	{
		const E = END, wide = y => glass(E.foot + (E.top - E.foot) * (y - E.y0) / H), at = (t, y, d = 0) => [wide(y) * (2 * t - 1), y, E.foot + (E.top - E.foot) * (y - E.y0) / H - d], n = [0, -0.316, -0.949], doors = [1, 2, 3, 6, 7, 8, 12, 13, 14], step = fine ? 1 : 4, Y = [...LEVELS.slice(0, 4), E.band]
		for (let k = 0; k < 4; k++) for (let i = 0; i < E.n; i += step) { const door = fine && !k && doors.includes(i); pane(at((i + step) / E.n, Y[k]), at(i / E.n, Y[k]), at(i / E.n, Y[k + 1]), at((i + step) / E.n, Y[k + 1]), n, { size: door ? [1.87, 2.7] : [7.5, 3], at: door ? [0, 0] : [(3 - i % 4) * K.BAY, 0], seed: door ? 0.034 + 0.001 * i : chance((i >> 2) + k * 9, 7), veil: door ? 1 : 0.2, light: 1.4 }) }
		G.as(METAL, 0x8d9093); flat([at(0, E.band), at(1, E.band), at(1, E.y1 + 0.2), at(0, E.y1 + 0.2)], n)
		if (fine) { G.as(METAL, FRAME); for (let i = 0; i <= E.n; i++) G.strut(at(i / E.n, E.y0), at(i / E.n, E.band), 0.07, 0.12, n); for (const y of Y) G.strut(at(0, y), at(1, y), 0.08, 0.08, n); G.as(METAL, 0x6d7174); for (let i = 1; i < E.n; i++) G.strut(at(i / E.n, E.band), at(i / E.n, E.y1 + 0.2), 0.025, 0.006, n)
			G.as(PLASTER, 0xc4cbc9); for (const i of doors) for (let f = 0; f < 6; f++) { const a = (i + 0.06 + f * 0.147) / E.n, b = a + 0.12 / E.n; if (i % 3 !== 1 || f < 2) flat([at(a, E.y0 + 0.15, 0.012 + 0.008 * (f % 2)), at(b, E.y0 + 0.15, 0.012), at(b, E.y0 + 2.55, 0.012), at(a, E.y0 + 2.55, 0.012 + 0.008 * (f % 2))], n) } // white curtains close behind the doors
			G.as(METAL, 0xdfe3e1); for (const i of doors) { for (const t of [i + 0.05, i + 0.5, i + 0.95]) G.strut(at(t / E.n, E.y0), at(t / E.n, E.y0 + 2.6), 0.06, 0.14, n); G.strut(at(i / E.n, E.y0 + 2.6), at((i + 1) / E.n, E.y0 + 2.6), 0.1, 0.14, n) } }
	}

	// ---------- the columns that carry the ring ----------
	for (const [x, z] of K.COLS) for (const s of [1, -1]) { const t = high(z) - 0.75, g = fall(z, s * x) + 0.04; G.as(METAL, STEEL); G.turn(s * x, z, [[K.COL, g], [K.COL, t]], 24); G.as(METAL, BLACK); G.turn(s * x, z, [[0.66, g - 0.8], [0.66, g + 0.26], [0.6, g + 0.32], [K.COL, g + 0.32]], 24); if (fine) { G.as(METAL, 0xd6d9db); for (let y = g + 2.4; y < t; y += 2.1) G.turn(s * x, z, [[K.COL + 0.006, y - 0.015], [K.COL + 0.006, y + 0.015]], 24) } }

	// ---------- the gateway: a half-round tower of dark sheets with a pointed niche, a round window, a sloping top ----------
	{
		const D = DRUM, W = D.half, nJ = 10, A0 = Math.asin(W / D.R), jx = i => D.R * Math.sin(-A0 + 2 * A0 * i / nJ), sub = fine ? 5 : 1
		let X = []; for (let i = 0; i < nJ * sub; i++) X.push(D.R * Math.sin(-A0 + 2 * A0 * i / (nJ * sub))); X.push(W, ...[ARCH.w, OVAL.a].flatMap(v => (fine ? [v, v * 0.985, v * 0.94, v * 0.85] : [v]).flatMap(q => [q, -q]))); X = X.sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > 0.02)
		const p = (x, y, d = 0) => { const z = drumZ(x), n = [x / D.R, 0, (z - D.z + D.R) / D.R]; return [x + n[0] * d, y, z + n[2] * d] }, nn = x => [x / D.R, 0, Math.sqrt(1 - (x / D.R) ** 2)], ov = (x, s) => OVAL.y + s * OVAL.b * Math.sqrt(Math.max(0, 1 - (x / OVAL.a) ** 2)), top = x => drumTop(drumZ(x))
		const spans = c => { const lo = Math.abs(c) < ARCH.w ? x => vault(ARCH, x) : () => LOW; return Math.abs(c) < OVAL.a ? [[lo, x => ov(x, -1)], [x => ov(x, 1), top]] : [[lo, top]] }
		for (let i = 1; i < X.length; i++) { const a = X[i - 1], b = X[i], c = (a + b) / 2; for (const [f, g] of spans(c)) { const k = fine ? Math.ceil((g(c) - f(c)) / 2.2) : 2; G.as(METAL, DARK); for (let j = 0; j < k; j++) { const y = (x, t) => f(x) + (g(x) - f(x)) * t; G.quad(p(a, y(a, j / k)), p(b, y(b, j / k)), p(b, y(b, (j + 1) / k)), p(a, y(a, (j + 1) / k)), nn(a), nn(b), nn(b), nn(a)) }
			if (fine) { G.as(METAL, SEAM); for (let h = 0.8; h < D.top; h += 0.8) if (h > Math.max(f(a), f(b)) && h < Math.min(g(a), g(b))) G.quad(p(a, h - 0.011, 0.006), p(b, h - 0.011, 0.006), p(b, h + 0.011, 0.006), p(a, h + 0.011, 0.006), nn(a), nn(b), nn(b), nn(a)) } } }
		if (fine) { G.as(METAL, SEAM); for (let i = 0; i <= nJ; i++) { const x = jx(i) * 0.9995; for (const [f, g] of spans(x)) G.strut(p(x, f(x)), p(x, g(x)), 0.024, 0.007, nn(x)) } }
		// its sides, back and top
		const q = fine ? 6 : 2, zS = drumZ(W); for (const s of [1, -1]) for (let i = 0; i < q; i++) { const a = zS + (D.back - zS) * i / q, b = zS + (D.back - zS) * (i + 1) / q; G.as(METAL, DARK); flat([[s * W, LOW, a], [s * W, LOW, b], [s * W, drumTop(b), b], [s * W, drumTop(a), a]], [s, 0, 0]); if (!fine) continue; G.as(METAL, SEAM); if (i % 2 === 0) G.strut([s * W, 0, a], [s * W, drumTop(a), a], 0.024, 0.007, [s, 0, 0]); for (let h = 0.8; h < drumTop(b); h += 0.8) G.strut([s * W, h, a], [s * W, h, b], 0.022, 0.006, [s, 0, 0]) }
		G.as(METAL, DARK); flat([[-W, DECK.y, D.back], [W, DECK.y, D.back], [W, drumTop(D.back), D.back], [-W, drumTop(D.back), D.back]], [0, 0, -1])
		const r = fine ? 9 : 3, roof = (x, t) => { const z = drumZ(x) + (D.back - drumZ(x)) * t; return [x, drumTop(z), z] }, rn = z => { const g = 0.5 + 0.06 * (D.z - z), l = Math.hypot(1, g); return [0, 1 / l, -g / l] }
		G.as(METAL, 0x777a80); for (let i = 1; i < X.length; i++) for (let j = 0; j < r; j++) { const P = [roof(X[i - 1], j / r), roof(X[i], j / r), roof(X[i], (j + 1) / r), roof(X[i - 1], (j + 1) / r)]; G.quad(...P, ...P.map(v => rn(v[2]))) }
		if (fine) { G.as(METAL, SEAM); for (let i = 1; i < nJ; i++) for (let j = 0; j < r; j++) G.strut(roof(jx(i), j / r), roof(jx(i), (j + 1) / r), 0.024, 0.008, rn(roof(jx(i), j / r)[2])); for (let z = -0.6; z > D.back; z -= 1) { const x = z > zS ? Math.sqrt(D.R ** 2 - (z - D.z + D.R) ** 2) : W; G.strut([-x, drumTop(z), z], [x, drumTop(z), z], 0.022, 0.008, rn(z)) } }
		// the round window, set back a hand's breadth, and the skylight behind it
		const c = fine ? 16 : 6, ox = i => -OVAL.a * Math.cos(Math.PI * i / c); for (let i = 0; i < c; i++) { const a = ox(i), b = ox(i + 1); pane(p(a, ov(a, -1), -0.12), p(b, ov(b, -1), -0.12), p(b, ov(b, 1), -0.12), p(a, ov(a, 1), -0.12), OUT, { size: [6.8, 4.8], at: [a + OVAL.a, 0], seed: 0.34, veil: 0, light: 3 })
			const z = (x, s) => SKY.z + s * SKY.b * Math.sqrt(Math.max(0, 1 - (x / SKY.a) ** 2)), k = SKY.a / OVAL.a, f = (x, s) => [x, drumTop(z(x, s)) + 0.04, z(x, s)]; pane(f(a * k, 1), f(b * k, 1), f(b * k, -1), f(a * k, -1), UP, { size: [6, 5], at: [a + 3, 0], seed: 0.34, veil: 0, light: 3 }) }
		if (fine) {
			const ring = f => { const P = Array.from({ length: 48 }, (_, i) => new THREE.Vector3(...f(i * Math.PI / 24))); G.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 72, 0.055, 6, true)) }, sy = z => drumTop(z) + 0.05
			G.as(METAL, 0xc9d2d0); ring(a => p(OVAL.a * Math.cos(a), OVAL.y + OVAL.b * Math.sin(a), 0)); ring(a => { const z = SKY.z + SKY.b * Math.sin(a); return [SKY.a * Math.cos(a), sy(z), z] })
			for (let i = -3; i <= 3; i++) { const x = i * 0.97; G.strut(p(x, ov(x, -1), -0.12), p(x, ov(x, 1), -0.12), 0.05, 0.06, nn(x)); const z = SKY.b * Math.sqrt(1 - (i * 0.83 / SKY.a) ** 2); G.strut([i * 0.83, sy(SKY.z - z), SKY.z - z], [i * 0.83, sy(SKY.z + z), SKY.z + z], 0.05, 0.05, rn(SKY.z)) }
			for (const h of [-1.44, -0.48, 0.48, 1.44]) { const x = OVAL.a * Math.sqrt(1 - (h / OVAL.b) ** 2); for (let i = 0; i < 8; i++) { const a = -x + 2 * x * i / 8, b = a + x / 4; G.strut(p(a, OVAL.y + h, -0.12), p(b, OVAL.y + h, -0.12), 0.05, 0.06, nn((a + b) / 2)) } const z = SKY.z + h * 0.95, e = SKY.a * Math.sqrt(1 - (h * 0.95 / SKY.b) ** 2); G.strut([-e, sy(z), z], [e, sy(z), z], 0.05, 0.05, rn(z)) }
		}
		// the niche: its vault narrows from the outer arch to the pale wall within
		const k = fine ? 34 : 10, edge = (A, t) => { const legs = 0.22; if (t < legs) return [-A.w, A.spring * t / legs]; if (t > 1 - legs) return [A.w, A.spring * (1 - t) / legs]; const a = Math.PI * (t - legs) / (1 - 2 * legs), x = -A.w * Math.cos(a); return [x, vault(A, x)] }
		const O = t => { const [x, y] = edge(ARCH, t); return p(x, y) }, I = t => { const [x, y] = edge(NICHE, t); return [x, y, NICHE.z] }
		for (let i = 0; i < k; i++) { const a = i / k, b = (i + 1) / k, c = O((a + b) / 2), n = [-c[0], 5 - c[1], 0], ln = Math.hypot(...n), nv = n.map(v => v / ln); G.as(METAL, DARK, 0.9); const e = fine ? 3 : 1; for (let j = 0; j < e; j++) flat([mix(O(a), I(a), j / e), mix(O(b), I(b), j / e), mix(O(b), I(b), (j + 1) / e), mix(O(a), I(a), (j + 1) / e)], n); if (fine && i) { G.as(METAL, SEAM); G.strut(O(a), I(a), 0.022, 0.008, nv) } }
		if (fine) { G.as(METAL, 0x86898d); G.geo(tube(Array.from({ length: 41 }, (_, i) => O(i / 40)), 0.035, 90, 5)) }
		G.as(PLASTER, PALE); { const P = [[-NICHE.w, NICHE.door, NICHE.z]]; for (let i = 0; i <= k; i++) { const v = I(i / k); if (v[1] > NICHE.door) P.push(v) } P.push([NICHE.w, NICHE.door, NICHE.z]); const c = [0, 5, NICHE.z]; for (let i = 0; i < P.length; i++) flat([c, P[i], P[(i + 1) % P.length]], OUT) }
		G.as(PAVED, 0x8d8a86); flat([[-ARCH.w, 0.06, 0.7], [ARCH.w, 0.06, 0.7], [NICHE.w, 0.06, NICHE.z], [-NICHE.w, 0.06, NICHE.z]], UP)
		const z = NICHE.z + 0.02, w = NICHE.w, cuts = [-w, -0.85, 0, 0.85, w]; for (let i = 0; i < 4; i++) { const [a, b] = [cuts[i], cuts[i + 1]], y = i === 1 || i === 2 ? NICHE.leaf : NICHE.leaf; pane([a, 0.06, z], [b, 0.06, z], [b, y, z], [a, y, z], OUT, { size: [5, 2.8], at: [a + w, 0], seed: 0.23, veil: 0, light: 2 }); pane([a, y, z], [b, y, z], [b, NICHE.door, z], [a, NICHE.door, z], OUT, { size: [5, 2.8], at: [a + w, y], seed: 0.23, veil: 0, light: 2 }) }
		if (fine) {
			G.as(METAL, 0xc4c9ca); for (const x of [-w + 0.03, -0.85, -0.035, 0.035, 0.85, w - 0.03]) G.box(x - 0.03, x + 0.03, 0.06, Math.abs(x) < 0.1 ? NICHE.leaf : NICHE.door, z, z + 0.08, 'kb'); for (const y of [0.09, NICHE.leaf, NICHE.door]) G.box(-w, w, y - 0.035, y + 0.035, z, z + 0.08, 'k')
			G.as(METAL, 0x6a6462); for (const x of [-1.62, 0, 1.62]) { G.box(x - 0.68, x + 0.68, 3.2, 3.27, z + 0.2, z + 0.3); for (const e of [-0.5, 0.5]) G.box(x + e - 0.03, x + e + 0.03, 3.12, 3.22, z, z + 0.24, 'k') } // three lamp bars
			// the name: a bronze square with a flame over waves, three lines of letters
			const y0 = 6.95, h = 1.45; G.as(METAL, BRONZE); G.box(-0.76, 0.76, y0, y0 + h, z, z + 0.05, 'k'); G.as(PLASTER, PALE)
			for (const [P, r] of [[[[0.16, y0 + h - 0.02], [-0.16, y0 + 1.12], [-0.12, y0 + 0.86], [0.2, y0 + 0.62], [0.2, y0 + 0.4], [-0.1, y0 + 0.22]], 0.085], [[[-0.75, y0 + 0.68], [-0.42, y0 + 0.62], [-0.14, y0 + 0.4], [0.2, y0 + 0.3], [0.75, y0 + 0.62]], 0.04], [[[-0.75, y0 + 0.24], [-0.36, y0 + 0.3], [0.05, y0 + 0.12], [0.45, y0 + 0.16], [0.75, y0 + 0.34]], 0.035]]) for (let i = 1; i < 24; i++) { const c = new THREE.CatmullRomCurve3(P.map(v => new THREE.Vector3(v[0], v[1], z + 0.05))), a = c.getPoint((i - 1) / 23).toArray(), b = c.getPoint(i / 23).toArray(); G.strut(a, b, r * 2, 0.008, OUT) }
			G.as(METAL, BRONZE); let y = y0 - 0.1; for (const [t, k] of [['BAKI', 0.5], ['BİZNES', 0.34], ['MƏRKƏZİ', 0.32]]) { const { strokes, w } = line(t), s = 1.46 / w; y -= k; for (const [a, b, c, d] of strokes) G.strut([-0.73 + a * s, y + b * k * 0.82, z], [-0.73 + c * s, y + d * k * 0.82, z], 0.055, 0.045, OUT) }
		}
	}

	// ---------- the two pale walls that hold it ----------
	{
		const nT = fine ? 26 : 8, B = BLADE, dir = t => { const a = bladeAt(Math.max(0, t - 0.01)), b = bladeAt(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] } // outwards, for the right-hand one
		const at = (s, t, y, d) => { const q = bladeAt(t), n = dir(t); return [s * (q[0] + n[0] * d - B.lean * Math.max(0, y) / B.top * (1 - t)), y, q[1] + n[1] * d] }
		for (const s of [1, -1]) { const nr = (t, d) => { const n = dir(t); return [s * n[0] * d, 0, n[1] * d] }
			for (let i = 0; i < nT; i++) { const a = i / nT, b = (i + 1) / nT, k = fine ? 9 : 2, Y = (t, j) => LOW + (Math.max(0, bladeTop(t)) - LOW) * j / k; G.as(PLASTER, PALE); for (const [d, f] of [[B.thick, 1], [0, -1]]) for (let j = 0; j < k; j++) G.quad(at(s, a, Y(a, j), d), at(s, b, Y(b, j), d), at(s, b, Y(b, j + 1), d), at(s, a, Y(a, j + 1), d), nr(a, f), nr(b, f), nr(b, f), nr(a, f))
				flat([at(s, a, Y(a, k), 0), at(s, b, Y(b, k), 0), at(s, b, Y(b, k), B.thick), at(s, a, Y(a, k), B.thick)], [0, 1, -0.3])
				if (fine) { G.as(CUT, GAP); for (let y = 2; y < B.top; y += 2) if (y < Math.min(bladeTop(a), bladeTop(b))) for (const [d, f] of [[B.thick, 1], [0, -1]]) G.strut(at(s, a, y, d), at(s, b, y, d), 0.018, 0.004, nr(a, f)); if (i % 4 === 0 && i) for (const [d, f] of [[B.thick, 1], [0, -1]]) G.strut(at(s, a, 0, d), at(s, a, bladeTop(a), d), 0.018, 0.004, nr(a, f)) } }
			{ const a = [s * DRUM.half, -3.9], e = at(s, 0.24, 0, 0), b = [e[0], e[2]], y1 = bladeTop(0.24) - 0.4, d = [-(b[1] - a[1]) * s, 0, Math.abs(b[0] - a[0])]; G.as(CUT, 0xa8a39c); for (let j = 0; j < 8; j++) { const y = LOW + (y1 - LOW) * j / 8, h = y + (y1 - LOW) / 8; flat([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], d) } flat([[a[0], y1, a[1]], [b[0], y1, b[1]], [s * 14, y1, -12], [a[0], y1, -11]], UP); if (fine) { G.as(METAL, SEAM); const l = Math.hypot(...d), n = d.map(v => v / l); for (let h = 0.8; h < y1; h += 0.8) G.strut([a[0], h, a[1]], [b[0], h, b[1]], 0.022, 0.006, n) } } // dark sheets close the gap behind it
			G.as(PLASTER, PALE); const k = fine ? 10 : 2; for (let j = 0; j < k; j++) { const y = j => LOW + (B.top - LOW) * j / k; flat([at(s, 0, y(j), 0), at(s, 0, y(j), B.thick), at(s, 0, y(j + 1), B.thick), at(s, 0, y(j + 1), 0)], [-s * 0.5, 0, 1]) }
		}
	}

	// ---------- the roofs inside the ring: a sunken deck with plant and a long green rooflight, then a white one ----------
	{
		const n = fine ? 14 : 5, w = z => half(z) - K.STRIP + 0.02, z0 = DRUM.back, zs = DECK.step, slope = z => high(z) - 0.85, row = (a, b, n, f, hex) => { G.as(hex === WHITE ? PLASTER : ROOF, hex); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; flat([[-w(p), f(p), p], [w(p), f(p), p], [w(q), f(q), q], [-w(q), f(q), q]], UP) } }
		row(z0, zs, n, () => DECK.y, 0x8f8b85); row(zs, END.top + 0.1, n, slope, WHITE); G.as(METAL, 0x8d9093); flat([[-w(zs), slope(zs), zs], [w(zs), slope(zs), zs], [w(zs), DECK.y, zs], [-w(zs), DECK.y, zs]], OUT)
		const x = 3.3, a = -13, b = -30, y = DECK.y, h = 1.1, g = 2.3, m = fine ? 12 : 3; G.as(METAL, 0xb9bdbb); G.box(-x, x, y, y + h, b, a, 'b'); for (let i = 0; i < m; i++) for (const s of [1, -1]) { const p = a + (b - a) * i / m, q = a + (b - a) * (i + 1) / m; pane([s * x, y + h, p], [s * x, y + h, q], [0, y + g, q], [0, y + g, p], [s, 1, 0], { size: [2, 4], seed: 0.3, veil: 0, light: 3 }); if (fine) { G.as(METAL, 0xcfd6d2); G.strut([s * x, y + h, p], [0, y + g, p], 0.08, 0.06, [s * 0.33, 0.94, 0]) } }
		G.as(METAL, 0xb9bdbb); for (const [z, d] of [[a, 1], [b, -1]]) flat([[-x, y + h, z], [x, y + h, z], [0, y + g, z]], [0, 0, d]); G.strut([0, y + g, a], [0, y + g, b], 0.16, 0.08, UP)
		if (fine) for (const s of [1, -1]) {
			for (let i = 0; i < 6; i++) { const z = -14.5 - i * 2.75, r = w(z), c = s * (x + (r - x) * 0.55), u = Math.min(1.5, (r - x) * 0.3); if (u < 0.5) continue; G.as(METAL, [0xc9cbc7, 0xb7bab8, 0xd4d3cb][i % 3]); G.box(c - u, c + u, y + 0.2, y + 1.3 + 0.5 * chance(i, s), z - 0.85, z + 0.85); G.as(METAL, 0x2f3336); const t = y + 1.31 + 0.5 * chance(i, s); G.turn(c, z, [[0.55, t], [0.55, t + 0.07], [0.08, t + 0.09]], 16); G.box(c - u + 0.1, c + u - 0.1, y + 0.35, y + 1.1, z + 0.85, z + 0.87, 'k') }
			G.as(METAL, 0xa9adad); rod([s * 4.1, y + 0.5, -13], [s * 4.1, y + 0.5, -31], 0.18, 10); rod([s * 4.6, y + 0.35, -13], [s * 4.6, y + 0.35, -31], 0.1, 8)
			G.as(METAL, 0xb4b8b8); for (let i = 0; i < 14; i++) { const z = zs - 0.5 - i * 0.24, q = s * (w(z) - 5.6); G.strut([q - 2.4, slope(z) + 0.05, z], [q + 2.4, slope(z) + 0.05, z], 0.12, 0.12, UP) } // louvres where the white roof begins
		}
		if (fine) { G.as(ROOF, 0xc9c9c4); for (const z of [-40, -47, -54]) G.strut([-w(z), slope(z), z], [w(z), slope(z), z], 0.08, 0.02, UP); for (const x of [-7, 0, 7]) G.strut([x, slope(zs - 4), zs - 4], [x, slope(END.top + 0.4), END.top + 0.4], 0.08, 0.02, UP) }
	}

	// ---------- the ground: dark paving round it, a terrace before the sea wall, boxes of shrubs ----------
	{
		const n = fine ? 40 : 14, zN = -2, zF = -90, e = z => { const t = Math.min(1, Math.max(0, (z - zF) / 9)); return z > -5 ? 14.5 - 3.5 * Math.max(0, z / 7) ** 2 : half(Math.max(z, -92)) * (0.55 + 0.45 * Math.sqrt(t * (2 - t))) + K.APRON * Math.sqrt(t * (2 - t)) }, g = (s, z, d = 0) => [s * e(z), fall(z, s * e(z)) + 0.19 - d, z], P = Array.from({ length: n + 1 }, (_, i) => zF + (zN - zF) * i / n)
		G.as(PAVED, 0x86858a); for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1]; flat([g(-1, a), g(1, a), g(1, b), g(-1, b)], UP); for (const s of [1, -1]) flat([g(s, a, 0.9), g(s, b, 0.9), g(s, b), g(s, a)], [s, 0, 0]) } for (const [z, s] of [[zN, 1], [zF, -1]]) flat([g(-1, z, 0.9), g(1, z, 0.9), g(1, z), g(-1, z)], [0, 0, s])
		const y = END.y0, z1 = -67.5, w = 14.2, LOW = y - 1.8; G.as(PAVED, 0x9b9996); G.box(-w, w, LOW, y, z1, END.foot + 0.4, 'fb'); G.as(CUT, 0x2a2b2d); for (const [a, b] of [[-w, -8.6], [8.6, w]]) G.box(a, b, y - 0.55, y + 0.55, z1 - 0.3, z1, 'b')
		G.as(CUT, 0x77767a); for (let i = 0; i < 5; i++) G.box(-8.6, 8.6, LOW, y - (i + 1) * 0.15, z1 - 0.36 * (i + 1), z1 - 0.36 * i, 'fb'); if (fine) { G.as(CUT, 0x2a2b2d); for (const x of [-3, 3]) G.box(x - 0.18, x + 0.18, LOW, y + 0.5, z1 - 1.2, z1 + 0.1, 'b') }
		const box = (a, b, z, seed) => { const n = Math.max(1, Math.round((b - a) / 2)), l = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + i * l, g = fall(z, x); G.as(WOOD, 0x6a3a2a); G.box(x + 0.03, x + l - 0.03, g - 0.1, g + 0.64, z - 0.42, z + 0.42, 'b'); if (fine) { G.as(WOOD, 0x3f2219); for (const y of [g + 0.25, g + 0.44]) for (const s of [1, -1]) G.strut([x + 0.03, y, z + s * 0.42], [x + l - 0.03, y, z + s * 0.42], 0.02, 0.004, [0, 0, s]) } const rust = (i + seed) % 3 === 1; for (const q of rust ? [0.5] : [0.25, 0.75]) foliage(G, x + l * q, g + 1, z, rust ? 0.5 : 0.52, 0.52, seed * 9 + i * 3 + q, 260, 0.1, rust ? [0x8a4a22, 0x9c5a2a, 0x74401f, 0x6b5a2c] : [0x4c6a34, 0x5c7a3c, 0x3f5a2c, 0x6b8646]) } }
		box(-6, -1.9, -87.6, 1); box(1.9, 6, -87.6, 2); box(-4.4, 4.4, -79.5, 3)
	}

	// ---------- before the gateway: flagpoles, two squat lanterns ----------
	for (let i = 0; i < 8; i++) { const z = 3 + i * 2.6, x = -14.5, g = fall(z); G.as(METAL, 0xd5d8d9); G.turn(x, z, [[0.07, g - 0.6], [0.045, g + 9]], 8); if (fine) G.turn(x, z, [[0.17, g - 0.3], [0.17, g + 0.1], [0.07, g + 0.16]], 12); G.as(METAL, 0xb9bcbd); if (fine) G.geo(new THREE.SphereGeometry(0.08, 8, 6).translate(x, g + 9.05, z)) }
	for (const s of [1, -1]) { const x = s * 7.6, z = 1.2; G.as(METAL, 0x3a3d40); G.turn(x, z, [[0.2, LOW], [0.2, 0.06], [0.14, 0.1], [0.14, 0.62], [0.26, 0.66], [0.26, 0.74], [0.02, 0.86]], 16) }
}

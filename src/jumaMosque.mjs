// The Juma Mosque in the Old City, modelled: a hall of grooved stone with paired round windows under a low stone dome, its
// porch with the carved doorway, the court on its terrace, the carved gate, and the round minaret of 1437 with its
// stalactite balcony. Layout: jumaMosqueCore.mjs. One mesh at absolute heights (terrainMode 'off').
import { Mesher } from './stadiumMall.mjs?v=19'
import { terrainMode } from './terrain.mjs?v=18'
import { JUMA as J, FENCE, FENCE_TOP, STEPS, courtFloor, part, q } from './jumaMosqueCore.mjs?v=1'
import { stoneKit, oldStone, dist, STONE, PALE, TRIM, PAVE, DARK, IRON, ASHLAR, CARVED, LATTICE, SLABS, RUSTIC, SCRIPT, PLAIN, UNLIT } from './stoneKit.mjs?v=4'

const LEAD = 0x857d70, FRAME = 0x4b231b, GLASS = 0x3b4650, OLD = 0xc4ae85, TIMBER = 0x6a3d22
const LIT = { em: [0.95, 0.66, 0.3] }, LAMP = { em: [1.6, 1.25, 0.75] }

export function jumaMosque(proj, ground, uNight) {
	const m = new Mesher(), O = proj(49.85, 40.375), up = o => ground(o[0] + O[0], o[1] + O[1])
	const { flat, block, beam, pierced, panel, turn, grow, domeProfile } = stoneKit(m)
	const y0 = up(J.on), F = y0 + J.floor, along = (a, b, s) => { const l = dist(a, b); return [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l] }
	// on the line a-b: s along it, d out to its left, as panel() has it
	const on = (a, b) => { const l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return (s, y, d) => [a[0] + t[0] * s + t[1] * d, y, a[1] + t[1] * s - t[0] * d] }
	// a ring of carving round an arch's head: middle s, springing y, radii, how far it stands out
	const archivolt = (a, b, s, y, r0, r1, d, col, o, legs = 0) => {
		const p = on(a, b), N = 14, at = (r, i) => { const k = i / N * Math.PI; return [s - Math.cos(k) * r, y + Math.sin(k) * r] }
		for (let i = 0; i < N; i++) {
			const [A, B, C, D] = [at(r0, i), at(r0, i + 1), at(r1, i + 1), at(r1, i)], u = i / N * r1 * 3
			m.quad(p(...A, d), p(...B, d), p(...C, d), p(...D, d), col, { ...o, uv: [[u, 0], [u + r1 * 3 / N, 0], [u + r1 * 3 / N, r1 - r0], [u, r1 - r0]] })
			for (const [P, Q] of [[C, D], [A, B]]) m.quad(p(...P, 0), p(...Q, 0), p(...Q, d), p(...P, d), col, PLAIN)
		}
		if (legs) for (const k of [-1, 1]) bar(a, b, s + k * (r0 + r1) / 2, r1 - r0, y - legs, y, d, col, o)
	}
	// a flat block standing d out from the wall a-b
	const bar = (a, b, s, w, ya, yb, d, col = TRIM, o = PLAIN) => {
		const p = on(a, b), [l, r] = [s - w / 2, s + w / 2]
		m.quad(p(l, ya, d), p(r, ya, d), p(r, yb, d), p(l, yb, d), col, { ...o, uv: [[l, ya], [r, ya], [r, yb], [l, yb]] })
		for (const k of [l, r]) m.quad(p(k, ya, 0), p(k, ya, d), p(k, yb, d), p(k, yb, 0), col, PLAIN)
		for (const h of [ya, yb]) m.quad(p(l, h, 0), p(r, h, 0), p(r, h, d), p(l, h, d), col, PLAIN)
	}
	// round-headed glazing set back in its opening: frame, a mullion and two bars
	const glazing = (a, b, s, w, ya, yb, lit) => {
		const p = on(a, b), r = w / 2, sp = yb - r, N = 8, d = -0.3, o = lit ? LIT : UNLIT
		m.quad(p(s - r, ya, d), p(s + r, ya, d), p(s + r, sp, d), p(s - r, sp, d), GLASS, o)
		for (let i = 0; i < N; i++) { const k0 = i / N * Math.PI, k1 = (i + 1) / N * Math.PI; m.tri(p(s, sp, d), p(s - Math.cos(k0) * r, sp + Math.sin(k0) * r, d), p(s - Math.cos(k1) * r, sp + Math.sin(k1) * r, d), GLASS, o) }
		const strip = (s0, s1, h0, h1) => m.quad(p(s0, h0, d + 0.05), p(s1, h0, d + 0.05), p(s1, h1, d + 0.05), p(s0, h1, d + 0.05), FRAME)
		strip(s - 0.05, s + 0.05, ya, yb - 0.06); strip(s - r, s + r, sp - 0.05, sp + 0.05); strip(s - r, s + r, ya, ya + 0.12); for (const k of [-1, 1]) strip(s + k * (r - 0.05) - 0.05, s + k * (r - 0.05) + 0.05, ya, sp)
	}

	// ---------- the hall ----------
	const H = J.hall, top = F + J.h, sill = 0.95, crown = 3.95, ww = 1.06, gap = 0.82
	H.forEach((a, i) => {
		const b = H[(i + 1) % H.length], l = dist(a, b), pairs = { 1: [], 3: [0.2, 0.5, 0.8], 4: [0.28, 0.72], 5: [0.2, 0.5, 0.8] }[i] || []
		if (i === 1) { const wing = (l - J.porch.W) / 2; pairs.push(wing / 2 / l, 1 - wing / 2 / l) }
		const mids = pairs.flatMap(k => [l * k - gap, l * k + gap])
		pierced(a, b, 0.5, y0 - 2.6, top - 0.9, mids.map(s => [s, ww, F + crown, F + sill]), STONE, { ...RUSTIC, round: true })
		// which side of the line is out
		const [p, r] = [a, b], out = 0.25
		mids.forEach((s, k) => {
			glazing(b, a, l - s, ww, F + sill, F + crown, (i * 5 + k * 3) % 4 !== 0)
			archivolt(off(b, a, out), off(a, b, -out), l - s, F + crown - ww / 2, ww / 2, ww / 2 + 0.24, 0.07, PALE, CARVED)
		})
		for (const k of pairs) { const e = [off(b, a, out), off(a, b, -out)]; for (const s of [-gap - 0.65, 0, gap + 0.65]) bar(...e, l - l * k + s, s ? 0.26 : 0.56, F + crown - ww / 2 - 0.3, F + crown - ww / 2 + 0.02, 0.12, PALE, CARVED); bar(...e, l - l * k, 3.3, F + sill - 0.18, F + sill, 0.12) }
		const e = [off(b, a, out), off(a, b, -out)]
		// plinth, three string courses over the windows, a carved frieze
		bar(...e, l / 2, l + 0.1, y0 - 2.6, F + 0.7, 0.12, TRIM, ASHLAR)
		for (const h of [4.75, 5.1, 5.45]) bar(...e, l / 2, l + 0.06, F + h, F + h + 0.12, 0.08)
		bar(...e, l / 2, l, F + 6.2, F + 6.55, 0.04, PALE, CARVED)
	})
	// moves a line's end out by d on its left
	function off(a, b, d) { const l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + t[1] * d, a[1] - t[0] * d] }
	block(grow(H, 0.32), top - 0.95, top - 0.62, TRIM, PLAIN); block(grow(H, 0.55), top - 0.62, top - 0.3, TRIM, PLAIN, LEAD); block(grow(H, 0.42), top - 0.3, top, LEAD, PLAIN, LEAD)
	for (const [x, z] of [[-1226, 1055], [-1224, 1065], [-1209, 1067], [-1208, 1058]]) block([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], top - 0.1, top + 0.7, STONE, PLAIN, TRIM) // chimneys
	{ // the dome: smooth, without ribs, a stone knob on it
		const D = J.dome, t = top + 0.35 + D.rise
		turn(D.at, domeProfile(D.r, top - 0.1, 0.45, D.rise, 12), PALE, PLAIN, 40)
		turn(D.at, [[D.r + 0.12, top - 0.1], [D.r + 0.12, top + 0.16], [D.r, top + 0.2]], TRIM, PLAIN, 40)
		turn(D.at, [[0.3, t - 0.08], [0.14, t + 0.12], [0.12, t + 0.3], [0.3, t + 0.5], [0.12, t + 0.7], [0.18, t + 0.85], [0.02, t + 1.15]], TRIM, PLAIN, 10)
	}

	// ---------- the porch and its doorway ----------
	{
		const p = J.porch, W = p.W / 2, t = F + p.h, bay = p.bay / 2, front = d => [q(W, d), q(-W, d)], e = front(p.d1 - 0.35), mid = W, pierR = 0.95, spring = F + 2.85
		// two piers, the bay between them set back
		for (const k of [-1, 1]) {
			block(part(Math.min(k * bay, k * W), Math.max(k * bay, k * W), p.d0, p.d1), y0 - 2.4, t - 1.1, STONE, RUSTIC)
			block(part(Math.min(k * bay, k * W) - 0.1, Math.max(k * bay, k * W) + 0.1, p.d0, p.d1 + 0.12), y0 - 2.4, F + 0.75, TRIM, ASHLAR)
			block(part(Math.min(k * bay, k * W) - 0.12, Math.max(k * bay, k * W) + 0.12, p.d0, p.d1 + 0.14), t - 1.55, t - 1.38, TRIM, PLAIN)
			// a small window in each return
			const [a, b] = k < 0 ? [q(-W, p.d0), q(-W, p.d1)] : [q(W, p.d1), q(W, p.d0)], l = dist(a, b)
			panel(b, a, l / 2, 0.75, F + 1.35, F + 3, 0.03, GLASS, LIT); archivolt(b, a, l / 2, F + 3, 0.375, 0.62, 0.06, PALE, CARVED); bar(b, a, l / 2, 1.1, F + 1.2, F + 1.35, 0.1)
		}
		pierced(q(-bay, p.d1 - 0.6), q(bay, p.d1 - 0.6), 0.5, y0 - 2.4, t - 1.1, [[bay, pierR * 2, spring + pierR, F]], STONE, { ...RUSTIC, round: true })
		// the doors: two leaves of carved wood under a carved fanlight
		const D = [q(W, p.d1 - 0.62), q(-W, p.d1 - 0.62)]
		for (const k of [-1, 1]) { bar(...D, mid + k * 0.47, 0.92, F, F + 2.7, 0.05, FRAME, UNLIT); for (const [a, b] of [[0.2, 0.75], [0.9, 2.5]]) bar(...D, mid + k * 0.47, 0.6, F + a, F + b, 0.09, 0x5c2d22, { k: 4 }) }
		bar(...D, mid, 1.9, F + 2.7, F + 2.86, 0.1, FRAME, UNLIT)
		{ const P = on(...D); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI, r = pierR; m.tri(P(mid, spring, 0.05), P(mid - Math.cos(a) * r, spring + Math.sin(a) * r, 0.05), P(mid - Math.cos(b) * r, spring + Math.sin(b) * r, 0.05), 0x5c2d22, { k: 4, uv: [[0, 0], [Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]] }) } }
		block(part(-1.7, 1.7, p.d1 - 0.6, p.d1 + 0.35), F - 0.2, F + 0.16, TRIM, PLAIN, PAVE)
		// round it: carved jambs, two carved rings, a line of script over them, a column on each side
		archivolt(...e, mid, spring, pierR + 0.02, pierR + 0.45, 0.06, PALE, CARVED, 2.05); archivolt(...e, mid, spring, pierR + 0.45, pierR + 0.82, 0.16, TRIM, SCRIPT)
		for (const k of [-1, 1]) {
			bar(...e, mid + k * (pierR + 0.42), 0.95, spring - 0.32, spring + 0.02, 0.2, PALE, CARVED)
			bar(...e, mid + k * 2.42, 0.24, F + 0.8, F + 6.05, 0.05, TRIM, CARVED)
			const c = q(k * 2.05, p.d1 - 0.2), rings = [[0.24, 0.8], [0.24, 1], [0.17, 1.05], [0.17, 2], [0.23, 2.08], [0.17, 2.2], [0.17, 3.2], [0.23, 3.3], [0.17, 3.42], [0.17, 4.3], [0.29, 4.75], [0.29, 4.9], [0.2, 5], [0.24, 5.15], [0.13, 5.4], [0.03, 5.62]]
			turn(c, rings.map(([r, h]) => [r, F + h]), PALE, CARVED, 12)
		}
		// the ground over the rings, filled with carving up to the script
		{ const P = on(...e), r = pierR + 0.82, hi = F + 5.05, N = 12, X = 1.82; for (let i = 0; i < N; i++) { const a = i / N * Math.PI, b = (i + 1) / N * Math.PI, A = [-Math.cos(a) * r, Math.sin(a) * r], B = [-Math.cos(b) * r, Math.sin(b) * r]; m.quad(P(mid + A[0], spring + A[1], 0.04), P(mid + B[0], spring + B[1], 0.04), P(mid + B[0], hi, 0.04), P(mid + A[0], hi, 0.04), PALE, { ...CARVED, uv: [[A[0], A[1]], [B[0], B[1]], [B[0], hi - spring], [A[0], hi - spring]] }) } for (const k of [-1, 1]) bar(...e, mid + k * (r + X) / 2, Math.abs(X - r) + 0.02, spring, hi, 0.04, PALE, CARVED) }
		bar(...e, mid, 3.7, F + 5.08, F + 5.68, 0.08, PALE, SCRIPT); bar(...e, mid, 5.08, F + 6.05, F + 6.3, 0.07, TRIM, CARVED)
		// consoles under a deep cornice
		for (let i = 0; i <= 8; i++) bar(...e, mid - bay + 0.2 + i * (p.bay - 0.4) / 8, 0.26, t - 1.6, t - 1.1, 0.42, TRIM, PLAIN)
		const cap = (d, a, b, col, tp) => block(part(-W - d, W + d, p.d0 - 0.6, p.d1 + d), a, b, col, PLAIN, tp)
		cap(0.12, t - 1.1, t - 0.8, TRIM); cap(0.34, t - 0.8, t - 0.5, TRIM); cap(0.5, t - 0.5, t - 0.22, TRIM, LEAD); cap(0.36, t - 0.22, t, LEAD, LEAD)
	}

	// ---------- the court, its wall and gate ----------
	for (const P of courtFloor()) flat(P, F, PAVE, SLABS)
	const G = J.gate, s0 = G.d - G.D, w = STEPS.w / 2, gf = y0 + G.floor
	for (let i = 0; i < STEPS.back; i++) block(part(G.a - w, G.a + w, s0 - (i + 1) * STEPS.run, s0 - i * STEPS.run), y0 - 1, gf + (F - gf) * (i + 1) / STEPS.back, TRIM, PLAIN, PAVE)
	for (const k of [-1, 1]) m.quad(...[[0, gf], [STEPS.back * STEPS.run, gf], [STEPS.back * STEPS.run, F], [0, F]].map(([d, h]) => { const p = q(G.a + k * w, s0 - d); return [p[0], h, p[1]] }), STONE, ASHLAR)
	for (let i = 0; i < STEPS.front; i++) block(part(G.a - w, G.a + w, G.d - 0.05, G.d + (STEPS.front - i) * STEPS.run), y0 - 1, y0 + G.floor * (i + 1) / STEPS.front, TRIM, PLAIN, PAVE)
	flat(part(G.a - G.W / 2, G.a + G.W / 2, s0, G.d), gf, PAVE, SLABS)
	for (const k of [-1, 1]) block(part(Math.min(G.a + k * w, G.a + k * (w + 0.7)), Math.max(G.a + k * w, G.a + k * (w + 0.7)), G.d - 0.1, G.d + 1.25), y0 - 1, y0 + 0.62, STONE, ASHLAR, TRIM)
	{
		const a = q(G.a - G.W / 2, G.d - G.D / 2), b = q(G.a + G.W / 2, G.d - G.D / 2), t = gf + G.H, W = G.W / 2
		pierced(a, b, G.D, y0 - 1.2, t - 0.25, [[W, G.w, gf + G.ah, gf - 0.05]], PALE, PLAIN)
		block(part(G.a - W - 0.12, G.a + W + 0.12, s0 - 0.12, G.d + 0.12), t - 0.25, t, TRIM, PLAIN)
		for (const e of [[q(G.a + W, G.d), q(G.a - W, G.d)], [q(G.a - W, s0), q(G.a + W, s0)]]) {
			// a frame of plaited bands, a line of script, carving over the arch
			for (const k of [-1, 1]) { bar(...e, W + k * 1.62, 0.34, gf + 0.55, t - 0.42, 0.04, PALE, CARVED); bar(...e, W + k * 1.4, 0.07, gf + 0.55, t - 0.95, 0.06); bar(...e, W + k * 1.84, 0.07, gf + 0.55, t - 0.42, 0.06) }
			bar(...e, W, 3.6, t - 0.78, t - 0.42, 0.04, PALE, CARVED); bar(...e, W, 2.8, t - 0.92, t - 0.85, 0.06); bar(...e, W, 2.66, t - 1.4, t - 0.96, 0.05, PALE, SCRIPT); bar(...e, W, 2.8, t - 1.5, t - 1.43, 0.06)
			const P = on(...e), hi = t - 1.52, sp = gf + G.ah - G.w * 0.62, N = 12, arch = k => 0.8 * Math.sqrt(1 - k * k) + 0.2 * (1 - Math.abs(k)), r = G.w / 2
			for (let i = 0; i < N; i++) { const k0 = -Math.cos(i / N * Math.PI), k1 = -Math.cos((i + 1) / N * Math.PI), h0 = Math.min(hi, sp + G.w * 0.62 * arch(k0) + 0.06), h1 = Math.min(hi, sp + G.w * 0.62 * arch(k1) + 0.06); m.quad(P(W + k0 * r * 1.12, h0, 0.03), P(W + k1 * r * 1.12, h1, 0.03), P(W + k1 * r * 1.12, hi, 0.03), P(W + k0 * r * 1.12, hi, 0.03), PALE, { ...CARVED, uv: [[k0 * r, h0], [k1 * r, h1], [k1 * r, hi], [k0 * r, hi]] }) }
		}
		// its iron leaves, standing open into the court
		for (const k of [-1, 1]) { const x = G.a + k * (G.w / 2 - 0.06), bars = 7; for (let i = 0; i <= bars; i++) { const p = q(x, s0 + 0.35 - i * 0.16); beam([p[0] - 0.02, p[1]], [p[0] + 0.02, p[1]], 0.04, gf + 0.55, gf + 1.75 + i * 0.13, IRON, UNLIT) } for (const h of [0.6, 1.1, 1.7]) beam(q(x, s0 + 0.35), q(x, s0 - 0.77), 0.04, gf + h, gf + h + 0.05, IRON, UNLIT) }
	}
	const lamp = ([x, z], y) => { turn([x, z], [[0.05, y], [0.04, y + 0.22]], IRON, UNLIT, 6); turn([x, z], [[0.05, y + 0.2], [0.15, y + 0.3], [0.15, y + 0.42], [0.05, y + 0.52], [0.01, y + 0.54]], 0xe9dfc4, LAMP, 8) }
	FENCE.forEach((L, side) => {
		const t = y0 + FENCE_TOP
		for (let i = 1; i < L.length; i++) {
			const a = L[i - 1], b = L[i], l = dist(a, b), k = Math.max(1, Math.round(l / 4.2)), [c, d] = side ? [b, a] : [a, b] // d-c: the street on its left
			beam(a, b, 0.45, y0 - 3, t - 0.14, STONE, ASHLAR); beam(a, b, 0.66, t - 0.14, t, TRIM, PLAIN); beam(a, b, 0.8, y0 - 3, y0 + 0.55, STONE, ASHLAR)
			for (let j = 0; j <= k; j++) {
				if (j || i > 1) { if (j < k || i === L.length - 1) { const [x, z] = along(a, b, l * j / k), s = 0.36; if (!(i === L.length - 1 && j === k)) { block([[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s]], y0 - 3, t + 0.22, STONE, ASHLAR, TRIM); block([[x - s - 0.07, z - s - 0.07], [x + s + 0.07, z - s - 0.07], [x + s + 0.07, z + s + 0.07], [x - s - 0.07, z + s + 0.07]], t + 0.22, t + 0.34, TRIM, PLAIN); lamp([x, z], t + 0.34) } } }
				if (j < k) for (const h of [0.75, t - y0 - 0.42]) bar(d, c, l * (j + 0.5) / k, l / k - 1.1, y0 + h, y0 + h + 0.06, 0.27) // a sunk panel's edges
			}
		}
	})
	{ // the little timber fountain house in the court
		const c = q(6.2, 2.4), N = 8; turn(c, [[1.05, F], [1.05, F + 0.95]], TIMBER, { k: 4 }, N)
		for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, x = c[0] + Math.cos(a), z = c[1] + Math.sin(a); m.strut([x, F + 0.9, z], [x, F + 2.15, z], 0.06, TIMBER) }
		turn(c, [[1.1, F + 1.9], [1.1, F + 2.2]], TIMBER, { k: 4 }, N); turn(c, [[1.55, F + 2.15], [1.1, F + 2.55], [0.5, F + 2.85], [0.02, F + 3.1]], 0x54382c, UNLIT, N); turn(c, [[0.45, F], [0.45, F + 1.1], [0.01, F + 1.1]], PALE, PLAIN, N)
	}

	// ---------- the minaret ----------
	{
		const { at, H: h, r } = J.minaret, y = up(at), b = y + h * 0.735, R = r * 0.8, seg = 28
		turn(at, [[r * 1.1, y - 2], [r * 1.1, y + 0.7], [r, y + 0.8], [R, b]], OLD, ASHLAR, seg)
		turn(at, [[R, b], [R + 0.09, b + 0.06], [R + 0.09, b + 0.18], [R + 0.02, b + 0.22]], TRIM, PLAIN, seg)
		turn(at, [[R + 0.02, b + 0.22], [R + 0.02, b + 0.82]], OLD, SCRIPT, seg)
		turn(at, [[R + 0.02, b + 0.82], [R + 0.12, b + 0.9], [R + 0.1, b + 1]], TRIM, PLAIN, seg)
		// three tiers of stalactites stepping out, every other one turned half a cell
		const tiers = 3, n = 22, th = 0.36, out = 0.17
		for (let t = 0; t < tiers; t++) {
			const r0 = R + 0.05 + t * out, r1 = r0 + out, ya = b + 1 + t * th
			turn(at, [[r0 - 0.04, ya], [r0, ya + th]], 0x9b8762, PLAIN, seg)
			for (let i = 0; i < n; i++) { // a cell: a pointed drop widening upwards
				const c = (i + (t % 2) / 2) / n * 2 * Math.PI, e = Math.PI / n * 0.86, P = (a, k, v) => [at[0] + Math.cos(a) * k, v, at[1] + Math.sin(a) * k], tip = P(c, r0, ya), l = P(c - e, r0 + 0.02, ya + th * 0.72), rr = P(c + e, r0 + 0.02, ya + th * 0.72), f = P(c, r1 + 0.03, ya + th * 0.72)
				m.tri(tip, l, f, OLD, PLAIN); m.tri(tip, f, rr, PALE, PLAIN)
				const l1 = P(c - e, r1, ya + th), r2 = P(c + e, r1, ya + th), f1 = P(c, r1 + 0.03, ya + th); m.quad(l, f, f1, l1, OLD, PLAIN); m.quad(f, rr, r2, f1, PALE, PLAIN)
			}
		}
		const bf = b + 1 + tiers * th, br = R + 0.05 + tiers * out + 0.04, bt = bf + 1.3
		turn(at, [[br - 0.1, bf - 0.02], [br + 0.06, bf], [br + 0.06, bf + 0.14], [br, bf + 0.18]], TRIM, PLAIN, seg); turn(at, [[br, bf + 0.18], [0.5, bf + 0.18]], PAVE, PLAIN, seg)
		const N = 14, P = (a, k, v) => [at[0] + Math.cos(a) * k, v, at[1] + Math.sin(a) * k] // the parapet: slabs, pierced and carved by turns
		for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = (i + 1) / N * 2 * Math.PI, wd = br * 2 * Math.PI / N, h1 = bt - bf - 0.3; for (const k of [br, br - 0.12]) m.quad(P(a, k, bf + 0.18), P(c, k, bf + 0.18), P(c, k, bt - 0.12), P(a, k, bt - 0.12), OLD, { ...(i % 2 ? LATTICE : CARVED), em: ASHLAR.em, uv: [[0, 0], [wd, 0], [wd, h1], [0, h1]] }) }
		turn(at, [[br - 0.16, bt - 0.12], [br + 0.05, bt - 0.12], [br + 0.05, bt], [br - 0.16, bt]], TRIM, PLAIN, seg)
		const ur = R * 0.64, ut = y + h - 1.25
		turn(at, [[ur, bf], [ur * 0.97, ut]], OLD, ASHLAR, 22); turn(at, [[ur * 0.97, ut], [ur * 1.07, ut + 0.05], [ur * 1.07, ut + 0.17], [ur, ut + 0.2]], TRIM, PLAIN, 22)
		// the cap: twelve lobes
		for (let i = 0; i < 48; i++) for (let j = 0; j < 7; j++) {
			const f = (i, j) => { const a = i / 48 * 2 * Math.PI, e = j / 7 * Math.PI / 2, k = ur * Math.cos(e) * (1 + 0.07 * Math.abs(Math.sin(a * 6)) - 0.03); return P(a, k, ut + 0.2 + Math.sin(e) * 1.05) }
			m.quad(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), OLD, PLAIN)
		}
		turn(at, [[0.16, y + h - 0.05], [0.08, y + h + 0.1], [0.15, y + h + 0.25], [0.01, y + h + 0.5]], TRIM, PLAIN, 8)
		for (const [a, v] of [[1.9, 0.18], [1.2, 0.4], [2.4, 0.62], [4.6, 0.3], [5.4, 0.55]]) { const k = r + (R - r) * v / 0.735 + 0.03, e = 0.035; m.quad(P(a - e, k, y + h * v), P(a + e, k, y + h * v), P(a + e, k, y + h * v + 0.75), P(a - e, k, y + h * v + 0.75), DARK) } // slits
	}

	const mesh = m.mesh(oldStone(uNight, 0.5))
	mesh.position.set(O[0], 0, O[1]); mesh.name = 'juma-mosque'; mesh.userData.noLift = true
	terrainMode(mesh, 'off')
	return mesh
}

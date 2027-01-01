// Draws the Heydar Aliyev Palace (measures and sources: aliyevPalaceCore.mjs) with buildKit.mjs. Guesses: the north side (taken as the south
// side's mirror image), the roof's fittings, the rooms.
import * as THREE from 'three'
import { raise, curve, CUT, CLAD, METAL, PAVED, ROOF, PLASTER } from './buildKit.mjs?v=6'
import { plan } from './cityMosques.mjs?v=5'
import * as K from './aliyevPalaceCore.mjs?v=1'

const STONE = 0xe4d8bf, TRIM = 0xe9e0cc, RED = 0xc24c30, GRANITE = 0x8f6659, WALL = 0xb9b0a0, PAVING = 0xb4aea2, FRAME = 0x5a6064, SHEET = 0x9b9ea1, CANOPY = 0xc3dcd3, LETTERS = 0xa4a7a9, WHITE = 0xe9e7e0
const { FLOOR, TOP, HALF, BACK, DEEP, FOOT, EAVE, PLAIN, PANEL, PANELS, LIP, MEET, GLASS, SOFFIT, BAYS, INNER, WING, TERRACE, half, under, terrace } = K

export function aliyevPalace(spec, proj, uNight, ground = null, { small = false } = {}) {
	const { xz, y } = plan(spec, proj, ground), o = xz(0, 0), a = xz(1, 0), b = xz(0, -1), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(a[0] - o[0], 0, a[1] - o[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - o[0], 0, b[1] - o[1])).setPosition(o[0], y, o[1])
	const [s0, d0] = spec.level, lie = ground ? (x, z) => ground(...xz(x, -z)) - ground(...xz(s0, d0)) : () => 0 // how the ground lies about it
	return raise(G => draw(G, lie), { matrix: M, uNight, small, near: 190, name: 'aliyev-palace', glass: { warm: 0.85 }, px: 4096 })
}

// after photos at night: gold up the piers and over the soffit, the name in cool white, the rest left to the street
function flood(x, y, z, n) {
	if (n.y > 0.9 && y < 2.9) return null // the paving: the street's lamps do that
	if (y > TOP + 0.05 && z > -2) return [0.72, 0.95, 1]
	if (z < -7.5 && z > -GLASS && y > 11.7 && y < SOFFIT && Math.abs(n.x) < 0.5 && n.y < 0.9) return [0.16, 0.12, 0.05] // the red panels stay back
	if (z > -GLASS - 0.2 && z < -0.4 && Math.abs(x) < INNER + 0.3 && y > FLOOR - 0.05) { const k = n.y < -0.5 ? 0.62 : n.y > 0.7 ? 0.1 : 0.2 + 0.55 * Math.max(0, 1 - (y - FLOOR) / 13) ** 1.5 + 0.22 * Math.max(0, (y - 13) / 6); return [k, 0.68 * k, 0.24 * k] }
	if (z < -DEEP && y > EAVE) { const k = 0.05 + 0.2 * Math.max(0, 1 - (y - EAVE) / 9); return [k, 0.86 * k, 0.62 * k] }
	const k = n.y > 0.7 ? 0.02 : 0.07; return [k, 0.88 * k, 0.68 * k]
}

function draw(G, lie) {
	G.lit(flood)
	const both = f => { for (const s of [1, -1]) f(s) }
	// a face on the side s, its corners given as on the north side: foot in front, foot behind, top behind, top in front
	const side = (s, a, b, d, e, size) => { const m = p => [p[0] * s, p[1], p[2]]; s > 0 ? G.face(m(a), m(b), m(d), m(e), size) : G.face(m(b), m(a), m(e), m(d), size) }
	const across = (y, z0, z1, x0, x1, up = true, size) => up ? G.face([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], size) : G.face([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], size) // z0 in front of z1
	const cuts = [0, PLAIN, ...Array.from({ length: PANELS }, (_, i) => PLAIN + PANEL * (i + 1)), DEEP].map(d => -d), THICK = 1

	// ---------- the two sides: panels set in one behind the other, the lower edge climbing to the front ----------
	both(s => {
		for (let i = 1; i < cuts.length; i++) {
			const z0 = cuts[i - 1], z1 = cuts[i], h = half((z0 + z1) / 2), next = i + 1 < cuts.length ? half((cuts[i + 1] + z1) / 2) : h
			G.as(CLAD, STONE)
			const at = [z0, ...[-MEET, -WING.to].filter(z => z < z0 && z > z1), z1]
			for (let j = 1; j < at.length; j++) { const a = at[j - 1], b = at[j], m = (a + b) / 2, ua = under(a + (m - a) * 1e-3), ub = under(b + (m - b) * 1e-3); side(s, [h, ua, a], [h, ub, b], [h, TOP, b], [h, TOP, a]); if (m > -MEET || m < -WING.to) side(s, [h - THICK, ua, a], [h - THICK, ub, b], [h, ub, b], [h, ua, a], 3) }
			if (next < h - 1e-3) { const u = under(z1 + 1e-3); side(s, [h, u, z1], [next, u, z1], [next, TOP, z1], [h, TOP, z1]) } // the step back to the next one
			G.as(CUT, TRIM); across(TOP, z0, z1, s > 0 ? h - 0.9 : -h, s > 0 ? h : 0.9 - h, true, 3); if (G.fine) G.box(s > 0 ? h - 0.2 : -h - 0.05, s > 0 ? h + 0.05 : 0.2 - h, TOP, TOP + 0.05, z1, z0, 'b')
			G.as(PLASTER, 0xb9b6ae); side(-s, [0.9 - h, TOP - 0.8, z0], [0.9 - h, TOP - 0.8, z1], [0.9 - h, TOP, z1], [0.9 - h, TOP, z0], 4)
			if (s > 0) { G.as(ROOF, SHEET); across(TOP - 0.8, z0, z1, 0.9 - h, h - 0.9, true, 6) }
		}
		// the front ends, a little before the fascia, and their inner sides round the porch
		G.as(CLAD, STONE); const h = HALF, e = 0.25; G.face(...(s > 0 ? [[h - THICK, LIP, e], [h, LIP, e], [h, TOP, e], [h - THICK, TOP, e]] : [[-h, LIP, e], [THICK - h, LIP, e], [THICK - h, TOP, e], [-h, TOP, e]]))
		side(s, [h, LIP, e], [h, LIP, 0], [h, TOP, 0], [h, TOP, e]); side(s, [h - THICK, LIP, e], [h - THICK, LIP, 0], [h, LIP, 0], [h, LIP, e]); side(-s, [THICK - h, LIP, e], [THICK - h, under(-GLASS), -GLASS], [THICK - h, TOP - 0.05, -GLASS], [THICK - h, TOP - 0.05, e]); G.as(CUT, TRIM); across(TOP, e, 0, s > 0 ? h - THICK : -h, s > 0 ? h : THICK - h)
		// the back's triangle, to the foot of the slope
		G.as(CLAD, STONE); const n = 7; for (let i = 0; i < n; i++) { const z = k => -DEEP - (FOOT - DEEP) * k / n, t = k => k === n ? EAVE + 0.01 : TOP - (TOP - EAVE) * k / n; side(s, [BACK, EAVE, z(i)], [BACK, EAVE, z(i + 1)], [BACK, t(i + 1), z(i + 1)], [BACK, t(i), z(i)]) }

		// the glass under the climbing edge
		const zs = [-GLASS, ...cuts.slice(2).filter(z => z > -MEET), -MEET], ROW = 1.9
		for (let i = 1; i < zs.length; i++) {
			const z0 = zs[i - 1], z1 = zs[i], x = half((z0 + z1) / 2) - 0.75, U0 = under(z0), U1 = under(z1), X = s * x
			for (let y = FLOOR, r = 0; y < U0 - 0.06; y += ROW, r++) {
				const a = Math.min(U0, y + ROW), b = Math.max(y + 0.03, Math.min(U1, y + ROW)), A = [X, y, z0], B = [X, y, z1], C = [X, b, z1], D = [X, a, z0], o = { at: [0, y - FLOOR], size: [PANEL, 8], light: 11, veil: 0, seed: 0.31 + i * 0.0005 }
				if (s > 0) G.pane(A, B, C, D, o); else G.pane(B, A, D, C, o)
				G.as(METAL, FRAME); if (G.fine && r) { const reach = U1 >= y ? z1 : z0 + (z1 - z0) * (U0 - y) / (U0 - U1); G.strut([X, y, z0], [X, y, reach], 0.07, 0.1, [s, 0, 0]) }
			}
			if (i > 1) { const o = s * (half(z0 + 0.1) - 0.75); G.as(METAL, FRAME); const q = [[X, FLOOR, z0], [o, FLOOR, z0], [o, U0, z0], [X, U0, z0]]; s > 0 ? G.face(q[1], q[0], q[3], q[2]) : G.face(...q) } // where the glass steps in
			G.as(METAL, FRAME); G.strut([X, FLOOR, z0], [X, U0, z0], i === 1 ? 0.2 : 0.09, 0.14, [s, 0, 0])
		}
	})

	// ---------- the front: fascia, soffit, curved red panels, piers, glass ----------
	const E = HALF - THICK, w = 2 * INNER / BAYS
	G.as(CLAD, STONE); G.face([-E, SOFFIT, 0], [E, SOFFIT, 0], [E, TOP, 0], [-E, TOP, 0]); G.as(PLASTER, TRIM); across(SOFFIT, 0, -7.7, -E, E, false); G.as(CUT, TRIM); across(TOP, 0, -0.9, -E, E, true, 3); G.as(PLASTER, 0xb9b6ae); G.face([E, TOP - 0.8, -0.9], [-E, TOP - 0.8, -0.9], [-E, TOP, -0.9], [E, TOP, -0.9], 4)
	const along = (P, t) => { const f = Math.min(P.length - 1.0001, Math.max(0, t * (P.length - 1))), i = Math.floor(f), u = f - i, p = k => P[Math.max(0, Math.min(P.length - 1, k))]; return [0, 1].map(j => { const [a, b, c, d] = [p(i - 1)[j], p(i)[j], p(i + 1)[j], p(i + 2)[j]]; return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))) }) }
	for (let i = 0; i < BAYS; i++) {
		const x0 = -INNER + i * w - (i ? 0 : E - INNER), x1 = -INNER + (i + 1) * w + (i === BAYS - 1 ? E - INNER : 0), c = -INNER + (i + 0.5) * w, seed = (i * 0.37) % 1
		G.as(PLASTER, RED, G.fine ? 1.75 : 0.6); G.loft((u, v) => { const [y, d] = along(K.RED, v); return [x0 + (x1 - x0) * u, y, -d] }, 1, 16)
		if (G.fine) { G.as(PLASTER, 0xa53d26, 1.5); for (let k = 1; k < 30; k++) { const [y, d] = along(K.RED, k / 30), [y2, d2] = along(K.RED, k / 30 + 0.01), l = Math.hypot(y2 - y, d2 - d); G.strut([x0, y, -d], [x1, y, -d], 0.05, 0.035, [0, (d2 - d) / l, (y2 - y) / l]) } }
		const lv = [0, 0.2, 0.4, 0.6, 0.8, 1], H = 11.8 - FLOOR, z = -GLASS + 0.05
		for (let r = 1; r < lv.length; r++) G.pane([x0, FLOOR + H * lv[r - 1], z], [x1, FLOOR + H * lv[r - 1], z], [x1, FLOOR + H * lv[r], z], [x0, FLOOR + H * lv[r], z], { at: [0, H * lv[r - 1]], size: [w, H], light: 11, veil: 0, seed: 0.31 + seed * 0.006 })
		G.as(METAL, FRAME); for (const r of lv.slice(1, -1)) G.box(x0, x1, FLOOR + H * r - 0.05, FLOOR + H * r + 0.05, z, z + 0.12, 'klr')
		if (!K.CANOPIES.includes(i)) continue
		// a rolled canopy, and the glass porch below it
		G.as(PLASTER, CANOPY); G.mould([[c - w / 2 + 0.16, -7.2], [c + w / 2 - 0.16, -7.2]], FLOOR + 3, [[-0.02, 0], [1.1, 0.02], ...curve(1.12, 0.03, 1.62, 0.5, 1, 6), ...curve(1.62, 0.52, 1.1, 1, -1, 6), [-0.02, 1.02]], { closed: false }); G.box(c - w / 2 + 0.42, c + w / 2 - 0.42, FLOOR + 3.02, FLOOR + 3.9, -10.4, -7.2, 'fk')
		const a = c - w / 2 + 0.5, b = c + w / 2 - 0.5, f = -7.5, door = K.DOORS.includes(i), y0 = FLOOR, y1 = FLOOR + 3
		G.pane([a, y0, f], [b, y0, f], [b, y1, f], [a, y1, f], { size: [b - a, 3], light: 11, veil: 0, seed: 0.31 }); G.pane([b, y0, f], [b, y0, -10.4], [b, y1, -10.4], [b, y1, f], { clear: true }); G.pane([a, y0, -10.4], [a, y0, f], [a, y1, f], [a, y1, -10.4], { clear: true })
		G.as(METAL, 0x3f5650); for (const x of door ? [a, c - 0.95, c, c + 0.95, b] : [a, b]) G.box(x - 0.05, x + 0.05, y0, y1, f, f + 0.1, 'kb'); if (door) { G.box(a, b, y0 + 2.2, y0 + 2.3, f, f + 0.1, 'k'); if (G.fine) { G.as(METAL, 0xc9cccb); for (const x of [c - 0.14, c + 0.14]) G.box(x - 0.025, x + 0.025, y0 + 0.75, y0 + 1.6, f + 0.13, f + 0.18); G.as(METAL, 0x3f5650); G.box(a, b, y0, y0 + 0.12, f, f + 0.08, 'k') } }
	}
	for (let i = 0; i < BAYS - 1; i++) { // the piers lean in going down, then kick forward to their feet
		const x = K.pierX(i), n = G.fine ? 26 : 9, a = x - K.PIER / 2, b = x + K.PIER / 2; G.as(CLAD, STONE)
		for (let k = 0; k < n; k++) {
			const [y1, d1] = along(K.PIER_FRONT, k / n), [y0, d0] = along(K.PIER_FRONT, (k + 1) / n), t = q => { const [Y, D] = along(K.PIER_FRONT, Math.max(0, q - 0.02)), [y, d] = along(K.PIER_FRONT, Math.min(1, q + 0.02)), l = Math.hypot(Y - y, D - d); return [0, (D - d) / l, (Y - y) / l] }, n0 = t((k + 1) / n), n1 = t(k / n)
			G.quad([a, y0, -d0], [b, y0, -d0], [b, y1, -d1], [a, y1, -d1], n0, n0, n1, n1)
			G.face([b, y0, -d0], [b, y0, -GLASS], [b, y1, -GLASS], [b, y1, -d1], 1.6); G.face([a, y0, -GLASS], [a, y0, -d0], [a, y1, -d1], [a, y1, -GLASS], 1.6)
		}
	}
	{ const { strokes, w: W } = K.lettering(), s = K.LETTER, x = -W * s / 2, y = TOP + 0.4; G.as(PLASTER, LETTERS) // the name on the roof's edge
		for (const [a, b, c, d] of strokes) for (const f of [1, -1]) G.strut([x + a * s, y + b * s, -0.45], [x + c * s, y + d * s, -0.45], 0.36, 0.16, [0, 0, f])
		if (G.fine) { for (const [a, b, , d] of strokes) if (Math.min(b, d) < 0.05) G.box(x + a * s - 0.04, x + a * s + 0.04, TOP - 0.02, y + 0.05, -0.5, -0.4, 'b') } }

	// ---------- the back: a slope of ribs with louvred windows between them ----------
	{ const bay = 2 * BACK / (K.RIBS - 1), holes = [], rows = [], edge = 0.05
		for (let r = 0; r < K.ROWS; r++) { const v = 0.085 + r * 0.153; rows.push([v, v + (r === K.ROWS - 1 ? 0.125 : 0.092)]) }
		for (let i = 0; i < K.RIBS - 1; i++) for (const [a, b] of rows) { const m = 0.55 / (2 * BACK), u0 = i / (K.RIBS - 1) + m, u1 = (i + 1) / (K.RIBS - 1) - m; holes.push([[u0, a], [u1, a], [u1, b], [u0, b]]) }
		G.as(CLAD, STONE); const { at, n } = G.slab([BACK, EAVE, -FOOT], [-BACK, EAVE, -FOOT], [-BACK, TOP, -DEEP], [BACK, TOP, -DEEP], [0, 1, -1], holes, { deep: 0.6, s: 2 })
		holes.forEach((h, k) => { const q = d => h.map(p => at(p[0], p[1], d)); G.pane(...q(0.55), { veil: 0.6, seed: (k * 0.618) % 1, size: [bay - 1.1, 2] }); if (!G.fine) return; G.as(METAL, TRIM); const [p0, p1, p2, p3] = q(0.05), N = k % K.ROWS === K.ROWS - 1 ? 9 : 6; for (let j = 0; j < N; j++) { const t = (j + 0.5) / N, l = (a, b) => a.map((v, i) => v + (b[i] - v) * t); G.box(...(([a, b]) => [b[0], a[0], a[1] - 0.05, a[1] + 0.05, a[2] - 0.16, a[2] + 0.16])([l(p0, p3), l(p1, p2)])) } })
		for (let i = 0; i < K.RIBS; i++) { const x = BACK - i * bay + (i ? i === K.RIBS - 1 ? 0.55 : 0 : -0.55), p = [x, EAVE, -FOOT], q = [x, TOP, -DEEP], end = i === 0 || i === K.RIBS - 1; G.as(CLAD, TRIM); for (let k = 0; k < 8; k++) { const m = t => p.map((v, j) => v + (q[j] - v) * t); G.strut(m(k / 8), m((k + 1) / 8), 1.1, end ? 0.85 : 0.6, n) }
			const d = end ? 0.85 : 0.6, o = p.map((v, j) => v + n[j] * d), t = q.map((v, j) => v + n[j] * d), W = 0.55; G.quad([x - W, p[1], p[2]], [x + W, p[1], p[2]], [x + W, o[1], o[2]], [x - W, o[1], o[2]], [0, -1, -0.4]); G.quad([x - W, q[1], q[2]], [x + W, q[1], q[2]], [x + W, t[1], t[2]], [x - W, t[1], t[2]], [0, 1, 0.4]) }
		G.as(CUT, TRIM); across(TOP, -DEEP + 0.9, -DEEP, -BACK, BACK, true, 3); G.as(PLASTER, 0xb9b6ae); G.face([-BACK + 0.9, TOP - 0.8, -DEEP + 0.9], [BACK - 0.9, TOP - 0.8, -DEEP + 0.9], [BACK - 0.9, TOP, -DEEP + 0.9], [-BACK + 0.9, TOP, -DEEP + 0.9], 4)
		G.as(PLASTER, TRIM); across(EAVE, -WING.to, -FOOT, -BACK, BACK, false, 2)
		// the ground floor, drawn in under it
		const z = -74.5, b = BACK - 2.4, m = 2 * b / 7; both(s => { G.as(CLAD, STONE); const e = -WING.to; s > 0 ? G.face([BACK, FLOOR, e], [b, FLOOR, e], [b, EAVE, e], [BACK, EAVE, e]) : G.face([-b, FLOOR, e], [-BACK, FLOOR, e], [-BACK, EAVE, e], [-b, EAVE, e]); G.as(METAL, FRAME); G.pane(...(s > 0 ? [[b, FLOOR, -WING.to], [b, FLOOR, z], [b, EAVE, z], [b, EAVE, -WING.to]] : [[-b, FLOOR, z], [-b, FLOOR, -WING.to], [-b, EAVE, -WING.to], [-b, EAVE, z]]), { veil: 0.2, seed: 0.4 }); G.box(s * b - 0.08, s * b + 0.08, FLOOR + 1.9, FLOOR + 2, z, -WING.to) })
		for (let i = 0; i < 7; i++) { const x1 = b - i * m, x0 = x1 - m; if (i === 3) { G.as(CLAD, TRIM); G.face([x1, FLOOR, z - 0.1], [x0, FLOOR, z - 0.1], [x0, EAVE, z - 0.1], [x1, EAVE, z - 0.1]) } else { G.pane([x1, FLOOR, z], [x0, FLOOR, z], [x0, EAVE, z], [x1, EAVE, z], { veil: 0.2, seed: (i * 0.29 + 0.1) % 1 }); G.as(METAL, FRAME); G.box(x0, x1, FLOOR + 2.1, FLOOR + 2.2, z - 0.1, z, 'f'); for (const u of [0.33, 0.66]) G.box(x0 + m * u - 0.05, x0 + m * u + 0.05, FLOOR, EAVE, z - 0.1, z, 'f') } G.as(CLAD, GRANITE); G.box(x0 - 0.4, x0 + 0.4, FLOOR, EAVE, z - 0.5, z + 0.1, 'tb') }
		G.box(b - 0.4, b + 0.4, FLOOR, EAVE, z - 0.5, z + 0.1, 'tb')
		// the stage door: a flat canopy on white posts
		G.as(CUT, WHITE); G.box(-4.6, 4.6, FLOOR + 3.05, FLOOR + 3.4, -88.6, z, 'f'); for (const x of [-3.7, 3.7]) for (const d of [-87.9, -86.6, -83.6, -80]) G.box(x - 0.16, x + 0.16, FLOOR, FLOOR + 3.05, d - 0.16, d + 0.16, 'tb'); for (const s of [-1, 1]) G.pane([s * 3.7, FLOOR, -86.5], [s * 3.7, FLOOR, z], [s * 3.7, FLOOR + 3.05, z], [s * 3.7, FLOOR + 3.05, -86.5], { clear: true })
	}

	// ---------- the red granite foyers at the sides, their fronts bending out ----------
	both(s => {
		const { from, to, low, high, sill } = WING, L = to - from, x = u => BACK + 1.2 + (25.3 - BACK - 1.2) * u - 0.45 * Math.sin(u * Math.PI), z = u => -to + L * u, top = u => low + (high - low) * (u * 0.8 + 0.2 * u * u), P = (u, y, i = 0) => [s * (x(u) - i), y, z(u)], n = G.fine ? 18 : 4, open = 0.78, back = u => half(z(u)) - 0.05
		G.as(CLAD, GRANITE)
		for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, y0 = u => u > open ? FLOOR : sill; const lo = Math.max(y0((a + b) / 2), FLOOR); side(s, [x(b), lo, z(b)], [x(a), lo, z(a)], [x(a), top(a), z(a)], [x(b), top(b), z(b)]); G.as(CUT, 0x7a5a50); side(s, [x(b) + 0.06, top(b), z(b)], [x(a) + 0.06, top(a), z(a)], [back(a), top(a), z(a)], [back(b), top(b), z(b)], 4); G.as(CLAD, GRANITE) }
		const end = (u, f, y) => { const p = [s * (half(z(u)) - 1.4), y, z(u)], q = [s * x(u), y, z(u)], h = top(u); (s * f > 0) ? G.face(p, q, [q[0], h, q[2]], [p[0], h, p[2]]) : G.face(q, p, [p[0], h, p[2]], [q[0], h, q[2]]) }; end(1, 1, FLOOR); end(0, -1, sill); G.at(new THREE.Matrix4(), () => { const u = open, q = [s * x(u), FLOOR, z(u)], p = [s * (x(u) - 0.7), FLOOR, z(u)]; s > 0 ? G.face(q, p, [p[0], sill, p[2]], [q[0], sill, q[2]]) : G.face(p, q, [q[0], sill, q[2]], [p[0], sill, p[2]]) })
		G.as(PLASTER, TRIM); const m = 8; for (let k = 0; k < m; k++) { const a = open * k / m, b = open * (k + 1) / m, A = P(a, sill), B = P(b, sill), C = P(b, sill, 0.7), D = P(a, sill, 0.7); G.quad(A, B, C, D, [0, -1, 0])
			const g = [P(b, FLOOR, 0.6), P(a, FLOOR, 0.6), P(a, sill, 0.6), P(b, sill, 0.6)]; G.pane(...(s > 0 ? g : [g[1], g[0], g[3], g[2]]), { veil: 0.1, seed: (k * 0.41 + 0.2) % 1, size: [2.6, 1.9] }); G.as(METAL, k > 3 && k < 7 ? 0xb7a888 : FRAME); G.strut(P(b, FLOOR, 0.6), P(b, sill, 0.6), 0.1, 0.1, [s, 0, 0]); if (G.fine) { G.strut(P(a, FLOOR + 0.75, 0.6), P(b, FLOOR + 0.75, 0.6), 0.06, 0.08, [s, 0, 0]); if (k === 5) for (const t of [0.12, 0.5, 0.88]) G.strut(P(a + (b - a) * t, FLOOR, 0.58), P(a + (b - a) * t, sill, 0.58), 0.09, 0.1, [s, 0, 0]) } G.as(PLASTER, TRIM) }
	})

	// ---------- the roof's fittings ----------
	for (const [x, z, r] of [[-13, -17, 0.9], [-14, -27, 0.9], [-15, -32, 0.55], [-13, -49, 0.9], [13, -17, 0.9], [14, -27, 0.9], [14, -32, 0.55], [12, -49, 0.9]]) { G.as(METAL, 0x8c8f92); G.turn(x, z, [[r, 0], [r, 1], [r * 1.35, 1.02], [r * 1.35, 1.2], [0.05, 1.5]], 18, TOP - 0.8) }

	// ---------- the paving round it, laid on the ground ----------
	{ const s = G.fine ? 3 : 7, { x: X, front, back } = K.APRON, nx = Math.ceil(2 * X / s), nz = Math.ceil((front - back) / s), at = (i, j) => { const x = -X + 2 * X * i / nx, z = front + (back - front) * j / nz; return [x, lie(x, z) + 0.13, z] }; G.as(PAVED, 0xaca69a)
		for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = Math.abs(-X + 2 * X * (i + 0.5) / nx), z = front + (back - front) * (j + 0.5) / nz; if (z < -s && z > s - TERRACE.back && x < terrace(z) - s) continue; G.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [0, 1, 0]) } }

	// ---------- the terrace, its walls, the ramps, the steps ----------
	{ const [r0, r1] = TERRACE.ramp, B = TERRACE.back, DOWN = -2.5, W = TERRACE.wide, fall = d => d <= r0 ? FLOOR : d >= r1 ? 1.8 : FLOOR + (1.8 - FLOOR) * (d - r0) / (r1 - r0), N = 12
		G.as(PAVED, PAVING); G.face([-terrace(-LAND), FLOOR, -LAND], [terrace(-LAND), FLOOR, -LAND], [terrace(-r0), FLOOR, -r0], [-terrace(-r0), FLOOR, -r0], 3); G.face([W - terrace(-r0), FLOOR, -r0], [terrace(-r0) - W, FLOOR, -r0], [terrace(-B) - W, FLOOR, -B], [W - terrace(-B), FLOOR, -B], 3)
		both(s => {
			const rail = (x, d0, d1, y) => { G.as(CUT, TRIM); const c = (o, u, d) => [s * (x(d) + o), y(d) + u, -d]; for (const [a, b] of [[0.14, -0.14]]) { side(s, ...[[d0, -0.75], [d1, -0.75], [d1, 0.5], [d0, 0.5]].map(([d, u]) => [x(d) + a, y(d) + u, -d]), 2); side(-s, ...[[d0, 0], [d1, 0], [d1, 0.5], [d0, 0.5]].map(([d, u]) => [-(x(d) + b), y(d) + u, -d]), 2); G.quad(c(b, 0.5, d0), c(a, 0.5, d0), c(a, 0.5, d1), c(b, 0.5, d1), [0, 1, 0]); G.quad(c(0, -0.75, d0), c(a, -0.75, d0), c(a, -0.75, d1), c(0, -0.75, d1), [0, -1, 0]) } }
			const wall = (x, d0, d1, y) => { G.as(CLAD, WALL); side(s, [x(d0), DOWN, -d0], [x(d1), DOWN, -d1], [x(d1), y(d1), -d1], [x(d0), y(d0), -d0], 2.5) }, T = d => terrace(-d), I = d => terrace(-d) - W, flat = () => FLOOR
			wall(T, LAND, r0, flat); rail(T, LAND, r0, flat); wall(I, r0, B, flat); rail(I, r0 + 1.5, B, flat)
			for (let k = 0; k < N; k++) { const a = r0 + (r1 - r0) * k / N, b = r0 + (r1 - r0) * (k + 1) / N; wall(T, a, b, fall); rail(T, a, b, fall); G.as(PAVED, PAVING); G.quad([s * I(a), fall(a), -a], [s * T(a), fall(a), -a], [s * T(b), fall(b), -b], [s * I(b), fall(b), -b], [0, 1, 0]) }
			// the cheeks beside the front steps
			const x0 = terrace(-LAND) - 2, x1 = terrace(-LAND) + 0.14, z1 = STEPS_END + 0.6, ys = z => z <= -LAND - 0.4 ? FLOOR + 0.5 : FLOOR + 0.5 - (FLOOR + 0.35) * (z + LAND + 0.4) / (z1 + LAND + 0.4); G.as(CUT, TRIM)
			const Z = [-LAND - 1.6, -LAND - 0.4, ...[1, 2, 3, 4].map(k => -LAND - 0.4 + (z1 + LAND + 0.4) * k / 4)]; for (let k = 1; k < Z.length; k++) { const a = Z[k], b = Z[k - 1]; side(s, [x1, DOWN, a], [x1, DOWN, b], [x1, ys(b), b], [x1, ys(a), a], 2); side(-s, [-x0, DOWN, a], [-x0, DOWN, b], [-x0, ys(b), b], [-x0, ys(a), a], 2); G.quad([s * x0, ys(a), a], [s * x1, ys(a), a], [s * x1, ys(b), b], [s * x0, ys(b), b], [0, 1, 0.35]) } G.face([Math.min(s * x0, s * x1), DOWN, z1], [Math.max(s * x0, s * x1), DOWN, z1], [Math.max(s * x0, s * x1), ys(z1), z1], [Math.min(s * x0, s * x1), ys(z1), z1])
		})
		const X = terrace(-LAND) - 2, rise = FLOOR / K.STEPS; G.as(CUT, 0xc4beb1) // four more steps than the middle needs: the pavement falls to the south
		for (let k = 0; k < K.STEPS + 4; k++) { const y = FLOOR - rise * k, z = -LAND + K.TREAD * k; if (G.fine) { G.face([-X, y - rise, z], [X, y - rise, z], [X, y - 0.03, z], [-X, y - 0.03, z], 6); G.box(-X, X, y - 0.035, y, z - 0.02, z + 0.025, 'klr'); G.face([-X, y - rise, z + K.TREAD], [X, y - rise, z + K.TREAD], [X, y - rise, z], [-X, y - rise, z], 6) } else if (k % 2 === 0) { G.face([-X, y - rise * 2, z], [X, y - rise * 2, z], [X, y, z], [-X, y, z], 8); G.face([-X, y - rise * 2, z + K.TREAD * 2], [X, y - rise * 2, z + K.TREAD * 2], [X, y - rise * 2, z], [-X, y - rise * 2, z], 8) } }
		// the back wall: leaning buttresses, glass between them, the stage door's steps
		const b = terrace(-B) - W, gap = 3.2, xs = [-b + 0.5, -15.2, -9.2, -gap - 0.55, gap + 0.55, 9.2, 15.2, b - 0.5]; G.as(CLAD, WALL)
		for (const [a, c] of [[-b, -gap], [gap, b]]) { G.as(CLAD, WALL); G.face([c, DOWN, -B], [a, DOWN, -B], [a, FLOOR, -B], [c, FLOOR, -B], 2.5); G.as(CUT, TRIM); G.box(a, c, FLOOR - 0.3, FLOOR + 0.06, -B - 0.12, -B + 0.3) }
		for (const x of xs) { G.as(CUT, TRIM); const q = [[x + 0.45, 0.6], [x - 0.45, 0.6]], y1 = FLOOR + 1, y0 = 0.6; G.quad([x + 0.45, y0, -B - 2.1], [x - 0.45, y0, -B - 2.1], [x - 0.45, y1, -B - 0.5], [x + 0.45, y1, -B - 0.5], [0, 0.4, -0.9]); for (const s of [-1, 1]) G.quad([x + s * 0.45, y0, -B - 2.1], [x + s * 0.45, y0, -B + 0.3], [x + s * 0.45, y1, -B + 0.3], [x + s * 0.45, y1, -B - 0.5], [s, 0, 0]); G.box(x - 0.45, x + 0.45, y1 - 0.01, y1, -B - 0.5, -B + 0.3, 'bk'); G.as(METAL, 0x55585a); G.box(x - 0.18, x + 0.18, y1, y1 + 0.32, -B - 0.35, -B + 0.05, 'b') }
		for (let i = 1; i < xs.length; i++) { if (i === 4) continue; const a = xs[i] - 0.45, c = xs[i - 1] + 0.45; G.pane([a, FLOOR + 0.1, -B], [c, FLOOR + 0.1, -B], [c, FLOOR + 0.95, -B], [a, FLOOR + 0.95, -B], { clear: true }); G.as(METAL, 0xb9bdbf); G.box(c, a, FLOOR + 0.95, FLOOR + 1.01, -B - 0.04, -B + 0.04); if (G.fine) for (let k = 1; k < 4; k++) { const x = c + (a - c) * k / 4; G.box(x - 0.025, x + 0.025, FLOOR, FLOOR + 0.95, -B - 0.03, -B + 0.03, 'tb') } }
		G.as(CUT, 0xc4beb1); for (let k = 0; k < 14; k++) { const y = FLOOR - 0.155 * k, z = -B - 0.36 * k; G.face([gap, y - 0.155, z], [-gap, y - 0.155, z], [-gap, y, z], [gap, y, z], 4); G.face([gap, y - 0.155, z - 0.36], [-gap, y - 0.155, z - 0.36], [-gap, y - 0.155, z], [gap, y - 0.155, z], 4) }
	}
}
const LAND = K.LANDING, STEPS_END = -K.LANDING + K.TREAD * K.STEPS

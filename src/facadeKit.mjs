// The richer parts of the buildings copied from photos (`hang` with a fifth entry, and `top`, in scripts/city_facades.json):
// stone balconies, carved loggias on slender columns, bays and oriels, gables, hoods, porches, deep eaves on brackets,
// balustrades, friezes of little arches, crowns, spires, mansards and hipped roofs. Where each stands is laid out in
// oldHousesCore.mjs (lay.kit); here they are drawn into the wall mesh of their tile, so they cost no draw call of
// their own. What repeats (balusters, brackets, the frieze) goes back to oldHouses.mjs to be instanced, drawn near only.
const STONE = 23, METAL = 24, PANE = 10 // the wall shader's kinds
const SLATE = [0.21, 0.27, 0.35], DARK = [0.05, 0.045, 0.04]
const mul = (c, k) => c.map(v => Math.min(1, v * k))

// m: the tile's Shell; c: { base, r, S2, trim, col, rgb(hex) }; add(part, fit): one more instance
export function drawKit(m, kit, c, add) {
	for (const e of kit) {
		const at = (x, y, z) => [e.x + x * e.nz + z * e.nx, y, e.z - x * e.nx + z * e.nz], dir = (x, y, z) => [x * e.nz + z * e.nx, y, -x * e.nx + z * e.nz]
		const col = e.col ? c.rgb(e.col) : c.trim
		// a flat convex face, its corners in order, seen from the side of `f`
		const face = (P, f, cl = col, k = STONE, uv = null) => {
			const n = dir(...f), s = P.map((p, i) => m.v(at(...p), n, cl, uv ? [uv[i][0], uv[i][1], k, c.r] : [Math.abs(f[0]) > Math.abs(f[2]) ? p[2] : p[0], p[1] - c.base, k, c.r], c.S2))
			for (let i = 1; i < P.length - 1; i++) m.tri(s[0], s[i], s[i + 1], n)
		}
		const box = (x0, x1, y0, y1, z0, z1, cl = col, k = STONE) => {
			face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cl, k)
			for (const [x, s] of [[x0, -1], [x1, 1]]) face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], cl, k)
			face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], cl, k)
			face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], cl, k)
			face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], cl, k)
		}
		// rings of the same number of [x, z] corners round (cx, cz), one over the other, joined
		const ring = (n, r, cx, cz, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / n + turn; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r] })
		const loft = (A, ya, B, yb, cl = col, k = STONE) => {
			const n = A.length, cx = A.reduce((s, p) => s + p[0], 0) / n, cz = A.reduce((s, p) => s + p[1], 0) / n, up = ya === yb ? 1 : 0
			for (let i = 0; i < n; i++) {
				const j = (i + 1) % n, o = [(A[i][0] + A[j][0]) / 2 - cx, (A[i][1] + A[j][1]) / 2 - cz], l = Math.hypot(...o) || 1, w = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]), hh = Math.hypot(yb - ya, l)
				const lean = (l - Math.hypot((B[i][0] + B[j][0]) / 2 - cx, (B[i][1] + B[j][1]) / 2 - cz)) / Math.max(Math.abs(yb - ya), 0.01)
				face([[A[i][0], ya, A[i][1]], [A[j][0], ya, A[j][1]], [B[j][0], yb, B[j][1]], [B[i][0], yb, B[i][1]]], [o[0] / l, up || lean, o[1] / l], cl, k, k === METAL ? [[0, 0], [w, 0], [w, hh], [0, hh]] : null)
			}
		}
		const lid = (A, y, s, cl = col) => face(A.map(p => [p[0], y, p[1]]), [0, s, 0], cl)
		// a window drawn on a face: its foot's middle, how wide and high, facing (fx, fz)
		const pane = (x, y, z, w, h, fx, fz, arch, dark = false) => {
			const T = [fz, -fx], a = w / 2, O = [[-a, 0], [a, 0]], y1 = h - a, seed = (c.r * 91.7 + x * 1.37 + y * 0.73 + fx) % 1
			if (arch) for (let i = 0; i <= 7; i++) O.push([Math.cos(Math.PI * i / 7) * a, y1 + Math.sin(Math.PI * i / 7) * a]); else O.push([a, h], [-a, h])
			const n = dir(fx, 0, fz), s = O.map(q => m.v(at(x + T[0] * q[0], y + q[1], z + T[1] * q[0]), n, dark ? DARK : [1, 1, 1], [q[0], q[1], PANE + (arch ? 0.5 : 0), Math.abs(seed)], [w, h]))
			for (let i = 1; i < s.length - 1; i++) m.tri(s[0], s[i], s[i + 1], n)
		}
		// an arch's head standing out of the wall: from its springing at y, `t` broad and `d` deep
		const hood = (x, y, w, t, d, cl = col, z0 = 0) => {
			const N = 10, a = w / 2, p = (i, r) => [x + Math.cos(Math.PI * i / N) * r, y + Math.sin(Math.PI * i / N) * r]
			for (let i = 0; i < N; i++) {
				const [A, B, C, D] = [p(i, a), p(i + 1, a), p(i + 1, a + t), p(i, a + t)], mx = Math.cos(Math.PI * (i + 0.5) / N), my = Math.sin(Math.PI * (i + 0.5) / N)
				face([[...A, z0 + d], [...B, z0 + d], [...C, z0 + d], [...D, z0 + d]], [0, 0, 1], cl)
				face([[...C, z0], [...D, z0], [...D, z0 + d], [...C, z0 + d]], [mx, my, 0], cl)
				face([[...A, z0], [...B, z0], [...B, z0 + d], [...A, z0 + d]], [-mx, -my, 0], cl)
			}
			for (const s of [-1, 1]) box(Math.min(x + s * a, x + s * (a + t)), Math.max(x + s * a, x + s * (a + t)), y - (e.leg || 0), y, z0, z0 + d, cl)
		}
		// a balustrade from x0 to x1 along z, or down a side: base, handrail and posts here, its balusters instanced
		const rail = (x0, x1, y, z, h, cl = col) => {
			box(x0, x1, y, y + 0.14, z - 0.11, z + 0.11, cl); box(x0, x1, y + h - 0.13, y + h, z - 0.13, z + 0.13, cl)
			const n = Math.max(1, Math.round((x1 - x0) / 2.6)), W = (x1 - x0) / n
			for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.12, Math.max(x0 + 0.12, x0 + i * W)); box(x - 0.15, x + 0.15, y, y + h + 0.06, z - 0.15, z + 0.15, cl) }
			const k = Math.max(1, Math.round(x1 - x0)), w = (x1 - x0) / k
			for (let i = 0; i < k; i++) { const p = at(x0 + (i + 0.5) * w, y + 0.12, z); add('balus', { x: p[0], y: p[1], z: p[2], nx: e.nx, nz: e.nz, w, h: h - 0.22, tint: cl }) }
		}
		const corbel = (x, y, d, w = 0.22, h = 0.55) => { // a scrolled bracket, sloped back to the wall
			for (const s of [-1, 1]) face([[x + s * w / 2, y, 0], [x + s * w / 2, y, d], [x + s * w / 2, y - h * 0.35, d], [x + s * w / 2, y - h, 0]], [s, 0, 0])
			face([[x - w / 2, y - h * 0.35, d], [x + w / 2, y - h * 0.35, d], [x + w / 2, y, d], [x - w / 2, y, d]], [0, 0, 1]); face([[x - w / 2, y - h, 0], [x + w / 2, y - h, 0], [x + w / 2, y - h * 0.35, d], [x - w / 2, y - h * 0.35, d]], [0, -1, 0.6])
		}
		const a = e.w / 2, y = e.y, d = e.d
		if (e.part === 'stone') { // a stone balcony
			box(-a, a, y - 0.2, y, 0, d); rail(-a, a, y, d - 0.13, 0.95)
			for (const s of [-1, 1]) box(s > 0 ? a - 0.2 : -a, s > 0 ? a : -a + 0.2, y, y + 0.95, 0, d - 0.2)
			const n = Math.max(2, Math.round(e.w / 1.3)); if (d > 0.4) for (let i = 0; i < n; i++) corbel(-a + 0.25 + i * (e.w - 0.5) / (n - 1), y - 0.2, d * 0.85)
		} else if (e.part === 'brackets') { // under an iron balcony
			const n = Math.max(2, Math.round(e.w / 1.9) + 1); for (let i = 0; i < n; i++) corbel(-a + 0.25 + i * (e.w - 0.5) / (n - 1), y, d, 0.34, 0.95)
		} else if (e.part === 'arcade') { // a loggia standing out: a carved parapet, slender columns, little arches, its slab
			const h = e.h, n = e.n || 3, P = 0.95, W = e.w / n, sp = h - 0.55 - Math.min(0.75, W * 0.62)
			box(-a, a, y - 0.22, y, 0, d); box(-a, a, y, y + P, d - 0.16, d)
			for (let i = 0; i < n; i++) box(-a + (i + 0.16) * W, -a + (i + 0.84) * W, y + 0.2, y + P - 0.2, d, d + 0.05, mul(col, 0.72)) // the carving, as shade
			box(-a - 0.05, a + 0.05, y + P, y + P + 0.1, d - 0.2, d + 0.07); box(-a, a, y + h - 0.3, y + h - 0.02, 0, d)
			for (const s of [-1, 1]) { const x = s > 0 ? a - 0.16 : -a; box(x, x + 0.16, y, y + P, 0, d - 0.16); box(x, x + 0.16, y + h - 0.75, y + h - 0.3, 0, d - 0.16); box(x, x + 0.16, y, y + h - 0.3, 0, 0.2) }
			for (let i = 0; i <= n; i++) { const x = Math.min(a - 0.13, Math.max(-a + 0.13, -a + i * W)); loft(ring(6, 0.095, x, d - 0.1), y + P + 0.1, ring(6, 0.08, x, d - 0.1), y + sp); box(x - 0.13, x + 0.13, y + sp - 0.02, y + sp + 0.12, d - 0.22, d + 0.02) }
			for (let i = 0; i < n; i++) { // the arches and what is over them
				const N = 6, r = W / 2 - 0.1, cx = -a + (i + 0.5) * W, top = y + h - 0.3, rise = top - 0.12 - (y + sp + 0.12), p = k => [cx - Math.cos(Math.PI * k / N) * r, y + sp + 0.12 + Math.pow(Math.sin(Math.PI * k / N), 0.8) * rise]
				for (let k = 0; k < N; k++) { const A = p(k), B = p(k + 1); face([[A[0], A[1], d], [B[0], B[1], d], [B[0], top, d], [A[0], top, d]], [0, 0, 1]); face([[A[0], A[1], d - 0.16], [B[0], B[1], d - 0.16], [B[0], B[1], d], [A[0], A[1], d]], [cx - (A[0] + B[0]) / 2, -0.6, 0]) }
				for (const s of [-1, 1]) face([[cx + s * r, y + sp, d], [cx + s * W / 2, y + sp, d], [cx + s * W / 2, top, d], [cx + s * r, top, d]], [0, 0, 1])
			}
			if (e.cap) { box(-a - 0.55, a + 0.55, y + h, y + h + 0.2, 0, d + 0.45); for (let x = -a - 0.3; x < a + 0.4; x += 0.55) box(x - 0.08, x + 0.08, y + h - 0.2, y + h, d, d + 0.34) }
			if (e.foot) for (let i = 0; i <= n; i++) corbel(Math.min(a - 0.15, Math.max(-a + 0.15, -a + i * W)), y - 0.22, d * 0.9, 0.24, 0.8)
		} else if (e.part === 'oriel') { // a bay hung on the wall or a corner, from a corbel up, and what crowns it
			const top = e.y1, sq = e.sides === 4, n = e.sides || 8, k = 1 / Math.cos(Math.PI / n), r = a * k, cz = sq ? d - a : e.out || 0, turn = 0
			const R = s => sq ? [[-a * s, d + a * (s - 1)], [a * s, d + a * (s - 1)], [a * s, -0.05], [-a * s, -0.05]] : ring(n, r * s, 0, cz, turn)
			const stem = [[0.28, 1.5], [0.62, 0.95], [0.8, 0.5], [1.05, 0.28], [1, 0]] // the corbel, stepping out
			const C = s => sq ? [[-a * s, d * s], [a * s, d * s], [a * s, -0.05], [-a * s, -0.05]] : R(s)
			for (let i = 0; i < stem.length - 1; i++) loft(C(stem[i][0]), y - stem[i][1], C(stem[i + 1][0]), y - stem[i + 1][1])
			lid(C(stem[0][0]), y - stem[0][1], -1)
			loft(R(1), y, R(1), top, c.col)
			const sides = sq ? [[0, d, 0, 1, 2 * a], [a, d / 2, 1, 0, d], [-a, d / 2, -1, 0, d]] : Array.from({ length: n }, (_, i) => { const t = (i + 1) * 2 * Math.PI / n, w = 2 * a * Math.tan(Math.PI / n); return [Math.sin(t) * a, cz + Math.cos(t) * a, Math.sin(t), Math.cos(t), w] })
			const f = Math.max(1, Math.round((top - y) / e.fh)), fh = (top - y) / f
			for (let q = 0; q < f; q++) {
				if (q) { loft(R(1.05), y + q * fh - 0.1, R(1.05), y + q * fh + 0.1); lid(R(1.05), y + q * fh + 0.1, 1); lid(R(1.05), y + q * fh - 0.1, -1) }
				for (const [x, z, fx, fz, w] of sides) {
					const y0 = y + q * fh + 0.75, h = Math.min(e.win || 2.4, fh - 1.25), o = 0.03
					if (sq && fz && !e.plain) { for (const s of [-1, 1]) pane(x + s * 0.42, y0, z + o, 0.62, h, 0, 1, true); hood(x, y0 + h - 0.35, 1.7, 0.16, 0.14, col, z); loft(ring(6, 0.1, x, z + 0.06), y0 - 0.1, ring(6, 0.09, x, z + 0.06), y0 + h - 0.3) }
					else pane(x + fx * o, y0, z + fz * o, Math.max(0.5, w * 0.62), h, fx, fz, e.arch !== false && (sq || q === f - 1 || e.arch))
				}
			}
			for (const [s0, s1, y0, y1] of [[1.03, 1.03, -0.5, -0.3], [1.08, 1.2, -0.3, 0], [1.2, 1.2, 0, 0.18]]) loft(R(s0), top + y0, R(s1), top + y1)
			lid(R(1.2), top + 0.18, 1); lid(R(1.03), top - 0.5, -1)
			let yt = top + 0.18
			if (e.cap) { // a low parapet, and a spire or a dome behind it
				loft(R(0.98), yt, R(0.98), yt + 0.55); loft(R(1.05), yt + 0.55, R(1.05), yt + 0.7); lid(R(1.05), yt + 0.7, 1); yt += 0.7
				const cap = c.rgb(e.capCol || '#7d93ad'), z = sq ? d - a : cz, h = e.rise || 4
				if (e.drum) { // a narrower storey of small lights under the dome
					loft(R(0.8), yt, R(0.8), yt + e.drum, c.col); for (const [x, zz, fx, fz, w] of sides) for (const s of [-1, 0, 1]) pane(x * 0.8 + fx * 0.03 + fz * s * w * 0.2, yt + 0.3, cz + (zz - cz) * 0.8 + fz * 0.03 - fx * s * w * 0.2, w * 0.15, e.drum - 0.6, fx, fz, true)
					loft(R(0.86), yt + e.drum - 0.12, R(0.98), yt + e.drum + 0.12); lid(R(0.98), yt + e.drum + 0.12, 1); lid(R(0.86), yt + e.drum - 0.12, -1); yt += e.drum + 0.12
				}
				const q = a * (e.drum ? 0.9 : 0.86) / Math.cos(Math.PI / 8)
				if (e.cap === 'spire') { loft(ring(8, q, 0, z), yt, ring(8, q * 0.12, 0, z), yt + h, cap, METAL); loft(ring(6, 0.1, 0, z), yt + h - 0.1, ring(6, 0.015, 0, z), yt + h + 1.3, DARK) }
				else { let y0 = yt, r0 = q; for (let i = 1; i <= 6; i++) { const t = i / 6 * Math.PI / 2, y1 = yt + Math.sin(t) * h, r1 = Math.max(0.06, Math.cos(t) * q); loft(ring(12, r0, 0, z), y0, ring(12, r1, 0, z), y1, cap, METAL); y0 = y1; r0 = r1 } loft(ring(6, 0.1, 0, z), yt + h - 0.05, ring(6, 0.015, 0, z), yt + h + 1.2, DARK) }
			}
		} else if (e.part === 'gable') { // over the cornice: pointed, a pediment (low and wide), rounded, or a flat attic (no rise); lights in it
			const h0 = e.h ?? 1.3, R = e.rise ?? 1.3, z = 0.16, back = z - (e.deep || 0.55), up = 0.26, N = 12
			const T = !R ? [[-a, y + h0], [a, y + h0]] : e.round ? Array.from({ length: N + 1 }, (_, i) => [-Math.cos(Math.PI * i / N) * a, y + h0 + Math.sin(Math.PI * i / N) * R]) : e.bow ? Array.from({ length: N + 1 }, (_, i) => { const u = i / N * 2 - 1; return [u * a, y + h0 + (1 - u * u) * R] }) : [[-a, y + h0], [0, y + h0 + R], [a, y + h0]]
			for (const [q, f] of [[z, 1], [back, -1]]) face([[-a, y - 0.1, q], [a, y - 0.1, q], ...[...T].reverse().map(p => [...p, q])], [0, 0, f], c.col)
			for (const s of [-1, 1]) face([[s * a, y - 0.1, back], [s * a, y - 0.1, z], [s * a, y + h0, z], [s * a, y + h0, back]], [s, 0, 0], c.col)
			for (let i = 0; i < T.length - 1; i++) { // the cornice along its edge
				const [A, B] = [T[i], T[i + 1]], n = [A[1] - B[1], B[0] - A[0]], l = Math.hypot(...n), o = n.map(v => v / l * up), C = [A[0] + o[0], A[1] + o[1]], D = [B[0] + o[0], B[1] + o[1]], f = z + 0.2
				face([[...A, f], [...B, f], [...D, f], [...C, f]], [0, 0, 1]); face([[...C, f], [...D, f], [...D, back], [...C, back]], [n[0], n[1], 0]); face([[...A, f], [...B, f], [...B, z], [...A, z]], [-n[0], -n[1], 0]); face([[...A, back], [...B, back], [...D, back], [...C, back]], [0, 0, -1])
			}
			for (const [p, s] of [[T[0], -1], [T[T.length - 1], 1]]) box(p[0] - 0.2, p[0] + 0.2, p[1] - 0.25, p[1] + up + 0.15, back, z + 0.24)
			if (e.base) box(-a - 0.2, a + 0.2, y - 0.1, y + 0.2, z, z + 0.24)
			if (e.boss) { const n = 12, r = e.boss, q = Array.from({ length: n }, (_, i) => [Math.cos(i * 2 * Math.PI / n) * r, y + h0 + R * 0.36 + Math.sin(i * 2 * Math.PI / n) * r, z + 0.05]); face(q, [0, 0, 1], mul(c.col, 0.72)) }
			const n = e.lights ?? 3; for (let i = 0; i < n; i++) {
				const u = n > 1 ? (i / (n - 1) * 2 - 1) * (e.spread || 0.36) : 0, w = e.lw || a * 0.24, t = !R ? 0 : e.round ? Math.sqrt(1 - u * u) * R * 0.6 : e.bow ? (1 - (Math.abs(u) + w / 2 / a) ** 2) * R : (1 - Math.abs(u) - w / a) * R * 0.5
				pane(u * a, y + (e.lsill ?? 0.35), z + 0.03, w, Math.max(0.5, h0 + Math.max(0, t) - (e.lsill ?? 0.35) - 0.3), 0, 1, !e.square)
			}
		} else if (e.part === 'order') { // columns over one or more storeys, at the bays given
			const r = e.r || 0.4, z = (e.out || 0) + r * 0.7, h = e.h, H = r * 1.5
			for (const x of e.xs) {
				box(x - r * 1.35, x + r * 1.35, y, y + r * 0.7, z - r * 1.35, z + r * 1.35); loft(ring(10, r, x, z), y + r * 0.7, ring(10, r * 0.86, x, z), y + h - H)
				const Q = k => [[x - r * k, z + r * k], [x + r * k, z + r * k], [x + r * k, z - r * k], [x - r * k, z - r * k]]; loft(Q(0.85), y + h - H, Q(1.35), y + h - r * 0.4); box(x - r * 1.45, x + r * 1.45, y + h - r * 0.4, y + h, Math.max(-0.05, z - r * 1.45), z + r * 1.45)
			}
			if (e.beam) box(-a, a, y + h, y + h + e.beam, 0, z + r * 1.45)
		} else if (e.part === 'hood') { // one round arch over a pair of windows, a boss in its head
			hood(0, y, e.w, 0.2, 0.16); loft(ring(10, 0.01, 0, 0.1), y + a * 0.45, ring(10, 0.01, 0, 0.1), y + a * 0.45)
			const N = 10, r = a * 0.24, q = Array.from({ length: N }, (_, i) => [Math.cos(i * 2 * Math.PI / N) * r, y + a * 0.52 + Math.sin(i * 2 * Math.PI / N) * r, 0.1]); face(q, [0, 0, 1], mul(col, 0.8))
		} else if (e.part === 'frame') { // a carved border round a window
			const h = e.h, t = 0.32, z = 0.12; box(-a - t, -a, y - t, y + h + t, 0, z); box(a, a + t, y - t, y + h + t, 0, z); box(-a, a, y + h, y + h + t, 0, z); box(-a, a, y - t, y, 0, z); box(-a - t - 0.1, a + t + 0.1, y + h + t, y + h + t + 0.16, 0, 0.26)
		} else if (e.part === 'porch') { // a flat roof on pairs of columns before the way in, steps under it
			const g = e.g, h = e.h, D = d; box(-a, a, g + h, g + h + 1.05, 0, D, c.col); box(-a - 0.18, a + 0.18, g + h + 1.05, g + h + 1.25, 0, D + 0.18)
			for (const s of [-1, 1]) for (const q of [0.55, 1.45]) { const x = s * (a - q); loft(ring(10, 0.3, x, D - 0.6), g, ring(10, 0.26, x, D - 0.6), g + h - 0.2); box(x - 0.36, x + 0.36, g + h - 0.2, g + h, D - 0.96, D - 0.24) }
			for (let i = 0; i < 3; i++) box(-a - 0.4 - i * 0.4, a + 0.4 + i * 0.4, g - 1, g + 0.16 * (3 - i) - 0.02, 0, D + 0.3 + i * 0.4, [0.5, 0.47, 0.42])
		} else if (e.part === 'quoins') { // dressed blocks up a corner, long and short; the wall's left end is at x 0
			let i = 0; for (let q = e.y0; q < y - 0.5; q += 0.62, i++) for (const s of [0, 1]) { const l = i % 2 ? 0.95 : 0.6, x = s ? e.w - l : 0; box(x, x + l, q, q + 0.5, 0, 0.07) }
		} else if (e.part === 'band') box(-e.e0 * 0.12, e.w + e.e1 * 0.12, y - 0.12, y + 0.2, 0, 0.12)
		else if (e.part === 'eaves') { // a deep slab on brackets, along a whole wall (its left end at x 0)
			const x0 = -e.e0 * d, x1 = e.w + e.e1 * d, h = e.h || 0.22
			box(x0, x1, y - h, y, -0.3, d); box(x0, x1, y - h - 0.12, y - h, 0, d * 0.82)
			if (e.gap) { const n = Math.max(1, Math.round(e.w / e.gap)); for (let i = 0; i < n; i++) { const p = at((i + 0.5) * e.w / n, y - h - 0.12, 0); add('bracket', { x: p[0], y: p[1], z: p[2], nx: e.nx, nz: e.nz, s: d * 0.8, tint: col }) } }
		} else if (e.part === 'crenel') { // battlements
			const g = e.gap || 1.2, n = Math.max(1, Math.round(e.w / g)), W = e.w / n, h = e.h || 0.8
			for (let i = 0; i < n; i++) { const x = (i + 0.5) * W; box(x - W * 0.3, x + W * 0.3, y - 0.02, y + h, d - 0.42, d); box(x - W * 0.34, x + W * 0.34, y + h, y + h + 0.1, d - 0.46, d + 0.04) }
		} else if (e.part === 'rail') { rail(-e.e0 * Math.max(d, 0), e.w + e.e1 * Math.max(d, 0), y, d - 0.16, e.h || 0.95) }
		else if (e.part === 'frieze') { const n = Math.max(1, Math.round(e.w / 1.2)); box(0, e.w, y - 0.1, y + 0.08, 0, 0.16); for (let i = 0; i < n; i++) { const p = at((i + 0.5) * e.w / n, y - 0.1, 0); add('archlet', { x: p[0], y: p[1], z: p[2], nx: e.nx, nz: e.nz, w: e.w / n, h: 0.55, tint: col }) } }
		else if (e.part === 'crown') { // a turret set back on a tower's roof: arches, a carved band, battlements
			const z = -e.back, h = e.h || 4.4, w = a; box(-w, w, y - 0.9, y + h * 0.5, z - w, z + w, c.col); box(-w - 0.14, w + 0.14, y + h * 0.5, y + h * 0.5 + 0.18, z - w - 0.14, z + w + 0.14)
			box(-w + 0.05, w - 0.05, y + h * 0.5 + 0.18, y + h * 0.86, z - w + 0.05, z + w - 0.05, mul(col, 0.86)); box(-w - 0.3, w + 0.3, y + h * 0.86, y + h, z - w - 0.3, z + w + 0.3)
			for (const [fx, fz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) for (const s of e.clock ? [] : [-0.58, 0, 0.58]) { pane(fx * (w + 0.03) + fz * s * w, y + 0.25, z + fz * (w + 0.03) + fx * s * w, w * 0.42, h * 0.5 - 0.5, fx, fz, true) }
			if (e.clock) for (const [fx, fz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { // a dial on each side, its hands at ten past ten
				const r = Math.min(1, h * 0.17), cy = y + h * 0.69, o = w + 0.02, P = (u, v, k) => [fx * (o + k) + fz * u, v, z + fz * (o + k) - fx * u], disc = (q, k, cl) => face(Array.from({ length: 16 }, (_, i) => P(Math.cos(i * Math.PI / 8) * q, cy + Math.sin(i * Math.PI / 8) * q, k)), [fx, 0, fz], cl)
				disc(r * 1.15, 0.03, col); disc(r, 0.06, [0.75, 0.72, 0.64]); for (const [t, l] of [[0.95, 0.5], [2.2, 0.75]]) { const v = [Math.cos(t), Math.sin(t)], n = [-v[1] * 0.06, v[0] * 0.06]; face([P(n[0], cy + n[1], 0.09), P(-n[0], cy - n[1], 0.09), P(v[0] * r * l - n[0], cy + v[1] * r * l - n[1], 0.09), P(v[0] * r * l + n[0], cy + v[1] * r * l + n[1], 0.09)], [fx, 0, fz], DARK) }
			}
			if (e.cap === 'bell') { // a bell-shaped tin roof, a lantern on it
				const cap = c.rgb(e.capCol || '#aab4b8'), Q = k => [[-w * k, z + w * k], [w * k, z + w * k], [w * k, z - w * k], [-w * k, z - w * k]], G = [[1.12, 0], [0.95, 0.35], [0.78, 0.9], [0.5, 1.35], [0.34, 1.5]]
				for (let i = 0; i < G.length - 1; i++) loft(Q(G[i][0]), y + h + G[i][1], Q(G[i + 1][0]), y + h + G[i + 1][1], cap, METAL)
				loft(Q(0.3), y + h + 1.5, Q(0.3), y + h + 2.3, c.col); loft(Q(0.4), y + h + 2.3, Q(0.05), y + h + 3, cap, METAL); loft(ring(6, 0.07, 0, z), y + h + 2.9, ring(6, 0.02, 0, z), y + h + 4.6, DARK)
				continue
			}
			const B = 5, s = 2 * (w + 0.3) / (2 * B - 1); for (const [fx, fz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) for (let i = 0; i < B; i++) { const u = -w - 0.3 + s * (2 * i + 0.5), v = w + 0.3 - 0.15, x = fx * v + fz * u, q = z + fz * v + fx * u, hx = fx ? 0.15 : s / 2, hz = fz ? 0.15 : s / 2; box(x - hx, x + hx, y + h, y + h + 0.55, q - hz, q + hz) }
		} else if (e.part === 'hip' || e.part === 'mansard') { // over a rectangle behind the wall: from s0 to s1 along it, b0 to b1 back
			const o = e.over || 0, x0 = e.s[0] - o, x1 = e.s[1] + o, z1 = -e.b[0] + o, z0 = -e.b[1] - o, W = x1 - x0, D = z1 - z0, R = e.rise, cl = e.col ? c.rgb(e.col) : SLATE, i = e.part === 'hip' ? Math.min(W, D) / 2 : e.inset, y1 = y + R, L = Math.hypot(R, i)
			const N = [x0 + i, x1 - i, z0 + i, z1 - i]
			face([[x0, y, z1], [x1, y, z1], [N[1], y1, N[3]], [N[0], y1, N[3]]], [0, i / R, 1], cl, METAL, [[0, 0], [W, 0], [W - i, L], [i, L]])
			face([[x1, y, z0], [x0, y, z0], [N[0], y1, N[2]], [N[1], y1, N[2]]], [0, i / R, -1], cl, METAL, [[0, 0], [W, 0], [W - i, L], [i, L]])
			face([[x1, y, z1], [x1, y, z0], [N[1], y1, N[2]], [N[1], y1, N[3]]], [1, i / R, 0], cl, METAL, [[0, 0], [D, 0], [D - i, L], [i, L]])
			face([[x0, y, z0], [x0, y, z1], [N[0], y1, N[3]], [N[0], y1, N[2]]], [-1, i / R, 0], cl, METAL, [[0, 0], [D, 0], [D - i, L], [i, L]])
			if (e.part === 'mansard') face([[N[0], y1, N[2]], [N[1], y1, N[2]], [N[1], y1, N[3]], [N[0], y1, N[3]]], [0, 1, 0], cl, METAL)
			if (o) { const f = 0.24; for (const [A, B, n] of [[[x0, z1], [x1, z1], [0, 0, 1]], [[x0, z0], [x1, z0], [0, 0, -1]], [[x1, z0], [x1, z1], [1, 0, 0]], [[x0, z0], [x0, z1], [-1, 0, 0]]]) face([[A[0], y - f, A[1]], [B[0], y - f, B[1]], [B[0], y, B[1]], [A[0], y, A[1]]], n, mul(cl, 0.7)); face([[x0, y - f, z0], [x1, y - f, z0], [x1, y - f, z1], [x0, y - f, z1]], [0, -1, 0], c.col) }
			for (let q = 0; q < (e.dormers || 0); q++) { // round-headed dormers on the street's slope
				const x = x0 + W * (q + 0.5) / e.dormers, w = e.dw || 1.5, hh = Math.min(R - 0.25, w * 0.95), zf = z1 - i * 0.12, y0 = y + 0.12, zb = z1 - i, M = 8, p = k => [x + Math.cos(Math.PI * k / M) * w / 2, y0 + hh - w / 2 + Math.sin(Math.PI * k / M) * w / 2]
				for (let k = 0; k < M; k++) { const A = p(k), B = p(k + 1); face([[...A, zf], [...B, zf], [...B, zb], [...A, zb]], [Math.cos(Math.PI * (k + 0.5) / M), Math.sin(Math.PI * (k + 0.5) / M), 0], cl, METAL) }
				for (const s of [-1, 1]) face([[x + s * w / 2, y0, zf], [x + s * w / 2, y0, zb], [x + s * w / 2, y0 + hh - w / 2, zb], [x + s * w / 2, y0 + hh - w / 2, zf]], [s, 0, 0], cl, METAL)
				pane(x, y0, zf, w, hh, 0, 1, true); const sp = y0 + hh - w / 2; hood(x, sp, w - 0.1, 0.17, 0.12, c.trim, zf)
			}
		}
	}
}

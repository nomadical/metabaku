// Parts for own models of ordinary stone buildings (school6.mjs and those after it): a wall with its windows, rails and
// roofs, over the Old City's stone kit. Heights are metres over the building's own ground line, `y`.
import { tools } from './cityMosques.mjs?v=6'
import { PAVE, PLAIN, UNLIT, IRON } from './stoneKit.mjs?v=4'

export const METAL = 0x9ba1a4, SEAM = 0x868d92, GLASS = 0x34424b, WOOD = 0x573522
export const PANE = { em: [0.62, 0.46, 0.24] }, DIM = { em: [0.05, 0.05, 0.05] }, LIT = { em: [0.8, 0.62, 0.36] }

// `plan` is cityMosques.mjs's plan(): xz, y, box; `trim` the colour of frames, `bar` of the windows' wood
export function frontKit({ xz, y }, trim, bar = WOOD) {
	const kit = tools(xz), { m, block, opening } = kit
	const v = (s, d, h) => { const [x, z] = xz(s, d); return [x, y + h, z] }
	// the wall from p to q ([s, d] both), `inn` a point on its inside: k runs along it from p, o out of it
	const wall = (p, q, inn) => {
		const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let n = [-u[1], u[0]]
		if ((inn[0] - p[0]) * n[0] + (inn[1] - p[1]) * n[1] > 0) n = [-n[0], -n[1]]
		const sd = (k, o) => [p[0] + u[0] * k + n[0] * o, p[1] + u[1] * k + n[1] * o]
		return {
			l, sd, at: (k, o, h) => v(...sd(k, o), h),
			put: (k, w, a, b, col, o, out, square = true) => opening(p, q, inn, k, w, y + a, y + b, col, o, { out, square }),
			box: (a, b, o0, o1) => [xz(...sd(a, o0)), xz(...sd(b, o0)), xz(...sd(b, o1)), xz(...sd(a, o1))],
		}
	}
	const window = (w, k, wide, a, b, { arched = false } = {}) => {
		w.put(k, wide + 0.4, a - 0.15, b + 0.25, trim, PLAIN, 0.06, !arched); w.put(k, wide + 0.6, a - 0.35, a - 0.15, trim, PLAIN, 0.14)
		w.put(k, wide, a, b, GLASS, PANE, 0.09, !arched); w.put(k, 0.08, a, b - (arched ? 0.1 : 0), bar, UNLIT, 0.12); w.put(k, wide, b - (b - a) * 0.36, b - (b - a) * 0.36 + 0.08, bar, UNLIT, 0.12)
	}
	// a double wooden door under a light, its sill at a
	const door = (w, k, wide, a, b) => {
		w.put(k, wide + 0.5, a, b + 0.3, trim, PLAIN, 0.06); w.put(k, wide, a, b, GLASS, LIT, 0.09); w.put(k, wide, a, a + 2.7, bar, UNLIT, 0.12)
		for (const f of [-0.25, 0.25]) w.put(k + f * wide, wide * 0.3, a + 1, a + 2.4, GLASS, LIT, 0.15); w.put(k, 0.06, a, a + 2.7, IRON, UNLIT, 0.16)
	}
	// an iron rail along points [s, d], or [s, d, h] where it slopes
	const rail = (P, h, col = IRON, r = 0.035, gap = 0.3) => {
		for (let i = 0; i + 1 < P.length; i++) {
			const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)), A = a[2] ?? h, B = b[2] ?? h
			for (const g of [0.12, 1]) m.strut(v(a[0], a[1], A + g), v(b[0], b[1], B + g), r, col)
			for (let j = 0; j <= n; j++) { const t = j / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e = A + (B - A) * t; m.strut(v(...p, e), v(...p, e + 1), r * 0.5, col) }
		}
	}
	const balcony = (w, a, b, out, h, iron = true) => {
		block(w.box(a, b, -0.1, out), y + h - 0.3, y + h, trim, PLAIN, PAVE); block(w.box(a + 0.2, b - 0.2, -0.1, out * 0.6), y + h - 0.6, y + h - 0.3, trim, PLAIN, trim)
		if (iron) rail([w.sd(a + 0.08, 0), w.sd(a + 0.08, out - 0.08), w.sd(b - 0.08, out - 0.08), w.sd(b - 0.08, 0)], h)
	}
	// a roof over [s0, s1, d0, d1] from h, its slopes drawn in by `i` at the foot and `k` more at the top, h1
	const mansard = ([s0, s1, d0, d1], h, h1, i = 0.5, k = 1.5, col = METAL, o = DIM) => {
		const ring = e => [[s0 + e, d0 + e], [s1 - e, d0 + e], [s1 - e, d1 - e], [s0 + e, d1 - e]], A = ring(i), B = ring(i + k)
		A.forEach((p, j) => { const l = (j + 1) % 4; m.quad(v(...p, h), v(...A[l], h), v(...B[l], h1), v(...B[j], h1), col, { ...o, face: 1 }) })
		kit.flat(B.map(p => xz(...p)), y + h1, METAL, DIM)
	}
	return { ...kit, v, wall, window, door, rail, balcony, mansard }
}

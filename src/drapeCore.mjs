// The drape's geometry work (terrain.drapeFine) with no three.js, so a worker can split its own geometry.
// Triangles (and line segments) are split where a straight edge would leave the curved ground by more than
// tol metres; attributes are interpolated linearly, as the rasteriser would.
// The ground is flat on each of its mesh's triangles (groundSample.mjs), so a triangle over a bend is cut along the
// mesh's own lines (then a finer piece's, on one): it then lies on the ground exactly, in no more pieces than it takes.
// Line segments are halved until they fit. A coarse drape (COARSE: what is only seen from afar, lakes) is cut line by line
// too, but no further than it takes to fit: its pieces may part from their neighbours' by as much as they may leave the ground.
import { patchAt } from './groundSample.mjs?v=5'

// on the fine piece, with its short steep slopes, an edge is split down to this, and looked at in its quarters too
const FINE_MIN = 0.8
const COARSE = 0.1 // m of tolerance

// max |second difference| / step^2 around each sample (a bound on the surface's curvature)
// (a grid with finer patches, see groundSample.mjs: each one's own bounds in K.patches)
export function curvature({ grid, data }) {
	const { w, h, step } = grid, H = data, K = new Float32Array(w * h)
	const c = new Float32Array(w * h)
	for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
		const q = j * w + i
		c[q] = Math.max(Math.abs(H[q - 1] + H[q + 1] - 2 * H[q]), Math.abs(H[q - w] + H[q + w] - 2 * H[q]), Math.abs(H[q - w - 1] + H[q + w + 1] - H[q - w + 1] - H[q + w - 1]) / 2) / (step * step)
	}
	for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
		let m = 0
		for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const jj = j + dj, ii = i + di; if (jj >= 0 && ii >= 0 && jj < h && ii < w) m = Math.max(m, c[jj * w + ii]) }
		K[j * w + i] = m * 1.5
	}
	K.at = c // each sample's own
	if (grid.patches) K.patches = new Map(grid.patches.map(p => [p, curvature({ grid: { ...p, patches: null }, data: p.data })]))
	return K
}
// geo: { attributes: { name: { array, itemSize, normalized } }, index: array or null }; mw: a 4x4 world
// matrix's elements (column-major) or null; ground(x, z) and grid as makeGround's. Returns the split
// geometry the same way, or null if nothing needed splitting.
export function tessellateArrays(geo, mw, ground, grid, K, tol, minLen, lines) {
	const { x0, z0, step, w, h, patches } = grid
	const kAt = (x, z) => { const p = patchAt(patches, x, z); if (p) return K.patches.get(p)[Math.round((z - p.z0) / p.step) * p.w + Math.round((x - p.x0) / p.step)]; const i = Math.round((x - x0) / step), j = Math.round((z - z0) / step); return i < 0 || j < 0 || i >= w || j >= h ? 0 : K[j * w + i] }
	const names = Object.keys(geo.attributes)
	const pos = geo.attributes.position.array, n0 = pos.length / 3
	const e = mw || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
	const X = i => e[0] * pos[i * 3] + e[4] * pos[i * 3 + 1] + e[8] * pos[i * 3 + 2] + e[12]
	const Z = i => e[2] * pos[i * 3] + e[6] * pos[i * 3 + 1] + e[10] * pos[i * 3 + 2] + e[14]
	// edge length if it must be split, else 0 (positions of new vertices are read from the grown arrays)
	let P = pos
	const XP = i => e[0] * P[i * 3] + e[4] * P[i * 3 + 1] + e[8] * P[i * 3 + 2] + e[12]
	const ZP = i => e[2] * P[i * 3] + e[6] * P[i * 3 + 1] + e[10] * P[i * 3 + 2] + e[14]
	const need = (a, b) => {
		const ax = XP(a), az = ZP(a), bx = XP(b), bz = ZP(b), L2 = (bx - ax) ** 2 + (bz - az) ** 2
		const mx = (ax + bx) / 2, mz = (az + bz) / 2, fine = patchAt(patches, ax, az) || patchAt(patches, mx, mz) || patchAt(patches, bx, bz)
		if (L2 < (fine ? FINE_MIN * FINE_MIN : minLen * minLen)) return 0
		if (L2 / 8 * Math.max(kAt(ax, az), kAt(mx, mz), kAt(bx, bz)) <= tol && L2 < 4 * (fine ? fine.step * fine.step : step * step)) return 0
		if (fine && L2 >= 4 * fine.step * fine.step) return Math.sqrt(L2) // too long for a few samples to tell
		const ga = ground(ax, az), gb = ground(bx, bz), off = t => Math.abs(ground(ax + (bx - ax) * t, az + (bz - az) * t) - ga - (gb - ga) * t) > tol
		return off(0.5) || (fine && (off(0.25) || off(0.75))) ? Math.sqrt(L2) : 0
	}
	// does a box hold a sample the ground bends at by more than a triangle that long may span? (G: the grid or a piece)
	const bends = (G, c, lx, hx, lz, hz, L) => {
		const far = L < G.step ? L * G.step / 4 : (L * L + G.step * G.step) / 8 // x curvature: the most it can leave the ground by
		for (let j = Math.max(0, Math.floor((lz - G.z0) / G.step)); j <= Math.min(G.h - 1, Math.ceil((hz - G.z0) / G.step)); j++) for (let i = Math.max(0, Math.floor((lx - G.x0) / G.step)); i <= Math.min(G.w - 1, Math.ceil((hx - G.x0) / G.step)); i++) if (c[j * G.w + i] * far > tol) return true
		return false
	}
	// a small triangle that is on the ground as it is, looked at along its edges and in its middle
	const lies = (ax, az, bx, bz, cx, cz) => {
		const ga = ground(ax, az), gb = ground(bx, bz), gc = ground(cx, cz)
		const edge = (x, z, g, X, Z, G) => { for (let t = 0.25; t < 1; t += 0.25) if (Math.abs(ground(x + (X - x) * t, z + (Z - z) * t) - g - (G - g) * t) > tol * 0.7) return false; return true }
		return edge(ax, az, ga, bx, bz, gb) && edge(bx, bz, gb, cx, cz, gc) && edge(cx, cz, gc, ax, az, ga) && Math.abs(ground((ax + bx + cx) / 3, (az + bz + cz) / 3) - (ga + gb + gc) / 3) <= tol * 0.7
	}
	// is a triangle to be cut along the mesh's lines? One over a piece's edge always is: no sample tells the bend there
	const how = (a, b, c) => {
		const ax = XP(a), az = ZP(a), bx = XP(b), bz = ZP(b), cx = XP(c), cz = ZP(c)
		const lx = Math.min(ax, bx, cx), hx = Math.max(ax, bx, cx), lz = Math.min(az, bz, cz), hz = Math.max(az, bz, cz)
		const L = Math.hypot(hx - lx, hz - lz)
		let G = grid, k = K.at
		if (patches) for (const p of patches) {
			const X1 = p.x0 + (p.w - 1) * p.step, Z1 = p.z0 + (p.h - 1) * p.step
			if (hx < p.x0 || hz < p.z0 || lx > X1 || lz > Z1) continue
			if (lx < p.x0 || lz < p.z0 || hx > X1 || hz > Z1) return true
			G = p; k = K.patches.get(p).at
			break
		}
		return bends(G, k, lx, hx, lz, hz, L) && !(L < G.step && lies(ax, az, bx, bz, cx, cz))
	}
	// quick pass: anything to split at all?
	const src = geo.index || null, ni = src ? src.length : n0
	const I = q => src ? src[q] : q
	let any = false
	const per = lines ? 2 : 3
	for (let q = 0; q + per - 1 < ni && !any; q += per) {
		if (lines ? need(I(q), I(q + 1)) : how(I(q), I(q + 1), I(q + 2))) any = true
	}
	if (!any) return null
	// growable copies of every attribute
	let cap = Math.ceil(n0 * 1.25) + 64, count = n0
	const attrs = names.map(n => { const A = geo.attributes[n]; const arr = new A.array.constructor(cap * A.itemSize); arr.set(A.array.subarray(0, n0 * A.itemSize)); return { n, A, s: A.itemSize, arr } })
	const pa = attrs.find(a => a.n === 'position')
	P = pa.arr
	const grow = () => {
		cap = Math.ceil(cap * 1.5)
		for (const a of attrs) { const arr = new a.arr.constructor(cap * a.s); arr.set(a.arr); a.arr = arr }
		P = pa.arr
	}
	const between = (a, b, t) => {
		if (count >= cap) grow()
		const m = count++
		for (const at of attrs) { const s = at.s, d = at.arr; for (let c = 0; c < s; c++) d[m * s + c] = d[a * s + c] + (d[b * s + c] - d[a * s + c]) * t }
		return m
	}
	const mids = new Map()
	const mid = (a, b) => {
		const key = a < b ? a * 67108864 + b : b * 67108864 + a
		let m = mids.get(key)
		if (m === undefined) mids.set(key, m = between(a, b, 0.5))
		return m
	}
	// the mesh's three families of lines: along z, along x, and the cells' diagonals; f counts them off
	const linesOf = G => [i => (XP(i) - G.x0) / G.step, i => (ZP(i) - G.z0) / G.step, i => (XP(i) - G.x0 + ZP(i) - G.z0) / G.step]
	const FAMILIES = [grid, ...(patches || [])].flatMap(linesOf), ON = 1e-4 // the grid's three, then each piece's
	const crossings = FAMILIES.map(() => new Map()) // per family: edge -> the points it is cut at (shared with its neighbour)
	const crossing = (fam, a, b, fa, fb, k) => {
		if (a > b) { [a, b] = [b, a]; [fa, fb] = [fb, fa] }
		const key = a * 67108864 + b
		let m = crossings[fam].get(key)
		if (m === undefined) crossings[fam].set(key, m = between(a, b, (k - fa) / (fb - fa)))
		return m
	}
	// a convex polygon (vertex ids) -> its pieces between the lines of one family, appended to `into`
	const slice = (poly, fam, into) => {
		let V = poly, F = V.map(FAMILIES[fam])
		const last = Math.max(...F) - ON
		for (let k = Math.ceil(Math.min(...F) + ON); k < last; k++) {
			const lo = [], up = [], uf = []
			for (let i = 0; i < V.length; i++) {
				const a = V[i], b = V[(i + 1) % V.length], fa = F[i], fb = F[(i + 1) % V.length], sa = Math.abs(fa - k) < ON ? 0 : fa - k, sb = Math.abs(fb - k) < ON ? 0 : fb - k
				if (sa <= 0) lo.push(a)
				if (sa >= 0) { up.push(a); uf.push(fa) }
				if (sa * sb < 0) { const m = crossing(fam, a, b, fa, fb, k); lo.push(m); up.push(m); uf.push(k) }
			}
			if (lo.length > 2) into.push(lo)
			V = up; F = uf
			if (V.length < 3) return
		}
		into.push(V)
	}
	// the polygon's two parts either side of line k of a family
	const split = (V, fam, k) => {
		const F = V.map(FAMILIES[fam]), lo = [], up = []
		for (let i = 0; i < V.length; i++) {
			const j = (i + 1) % V.length, sa = Math.abs(F[i] - k) < ON ? 0 : F[i] - k, sb = Math.abs(F[j] - k) < ON ? 0 : F[j] - k
			if (sa <= 0) lo.push(V[i])
			if (sa >= 0) up.push(V[i])
			if (sa * sb < 0) { const m = crossing(fam, V[i], V[j], F[i], F[j], k); lo.push(m); up.push(m) }
		}
		return [lo, up]
	}
	// is a polygon, drawn as a fan, within tol of the ground? Looked at every third of a cell
	const fits = V => {
		for (let i = 1; i < V.length - 1; i++) {
			const ax = XP(V[0]), az = ZP(V[0]), bx = XP(V[i]), bz = ZP(V[i]), cx = XP(V[i + 1]), cz = ZP(V[i + 1]), L = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz), Math.hypot(ax - cx, az - cz))
			const p = patches && patchAt(patches, (ax + bx + cx) / 3, (az + bz + cz) / 3), n = Math.max(3, Math.ceil(L / (p ? p.step : step) * 3))
			if (n > 24) return false
			const ga = ground(ax, az), gb = ground(bx, bz), gc = ground(cx, cz)
			for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, r = 1 - s - t; if (Math.abs(ground(ax * r + bx * s + cx * t, az * r + bz * s + cz * t) - ga * r - gb * s - gc * t) > tol) return false }
		}
		return true
	}
	// the line through a polygon nearest its middle, of the family it spans most of (the grid's, then a piece's), or null
	const middleLine = V => {
		for (let f = 0, p; f >= 0; f = f === 0 && patches && (p = patchAt(patches, V.reduce((n, i) => n + XP(i), 0) / V.length, V.reduce((n, i) => n + ZP(i), 0) / V.length)) ? 3 + 3 * patches.indexOf(p) : -1) {
			let best = null, most = 0
			for (let fam = f; fam < f + 3; fam++) {
				const F = V.map(FAMILIES[fam]), a = Math.min(...F), b = Math.max(...F), k = Math.min(Math.max(Math.round((a + b) / 2), Math.ceil(a + ON)), Math.floor(b - ON))
				if (k > a + ON && k < b - ON && b - a > most) { most = b - a; best = [fam, k] }
			}
			if (best) return best
		}
		return null
	}
	let out = new Uint32Array(Math.ceil(ni * 1.3) + 64), no = 0
	const push = (...v) => { if (no + v.length > out.length) { const o2 = new Uint32Array(out.length * 2); o2.set(out); out = o2 } for (const x of v) out[no++] = x }
	const stack = []
	for (let q = 0; q + per - 1 < ni; q += per) {
		if (lines) {
			stack.push(I(q), I(q + 1), 0)
			while (stack.length) {
				const d = stack.pop(), b = stack.pop(), a = stack.pop()
				if (d < 10 && need(a, b)) { const m = mid(a, b); stack.push(a, m, d + 1, m, b, d + 1) } else push(a, b)
			}
		} else {
			if (!how(I(q), I(q + 1), I(q + 2))) { push(I(q), I(q + 1), I(q + 2)); continue }
			if (tol >= COARSE) {
				const todo = [[I(q), I(q + 1), I(q + 2)]]
				while (todo.length) {
					const V = todo.pop(), at = fits(V) ? null : middleLine(V)
					if (at) { for (const part of split(V, ...at)) if (part.length > 2) todo.push(part) } else for (let i = 1; i < V.length - 1; i++) push(V[0], V[i], V[i + 1])
				}
				continue
			}
			let polys = [[I(q), I(q + 1), I(q + 2)]]
			const cut = f => { for (let fam = f; fam < f + 3; fam++) { const into = []; for (const p of polys) slice(p, fam, into); polys = into } }
			cut(0)
			const flat = polys
			for (const one of flat) { // a piece's edge runs along the grid's lines, so each part is on it or off it as a whole
				const p = patches ? patchAt(patches, one.reduce((n, i) => n + XP(i), 0) / one.length, one.reduce((n, i) => n + ZP(i), 0) / one.length) : null
				polys = [one]
				if (p) cut(3 + 3 * patches.indexOf(p))
				for (const v of polys) for (let i = 1; i < v.length - 1; i++) push(v[0], v[i], v[i + 1])
			}
		}
	}
	const attributes = {}
	for (const a of attrs) attributes[a.n] = { array: a.arr.slice(0, count * a.s), itemSize: a.s, normalized: a.A.normalized }
	return { attributes, index: count > 65535 ? out.slice(0, no) : Uint16Array.from(out.subarray(0, no)) }
}


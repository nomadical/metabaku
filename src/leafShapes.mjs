// Palms and shrubs with leaves, grown here when the page needs them (the trees of data/models/leaf_trees.bin were grown beforehand:
// scripts/build_leaf_trees.mjs). Unit shapes as those are: 1 m tall, crown radius 1 m, so the register's sizes fit them.
// Palms: the feather palms of the Boulevard (Phoenix): a ringed trunk, a full head of arching fronds, the old ones hanging dry.
// Shrubs: privet, oleander and the like: a dark heart with leafy twigs all round it, uneven as an unclipped bush is.
// A shape: { pos, nor, uv, col, bark, idx } in plain lists; cell: which picture of the leaf sheet its cards show, of `cells`.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const PLAIN = [0.5, 0.004] // the white spot on the sheet: bark and hearts
const empty = () => ({ pos: [], nor: [], uv: [], col: [], bark: [], idx: [] })
const put = (S, p, n, uv, c, bark) => { S.pos.push(...p); S.nor.push(...n); S.uv.push(...uv); S.col.push(...c); S.bark.push(bark); return S.bark.length - 1 }

const PALM_LOOK = 0.26 // crown radius over height: what a frond's arc is worked out for
export function palm(seed, light, cell, cells) {
	const S = empty(), T = rnd(seed), top = 0.84, sides = light ? 5 : 9, rows = light ? 2 : 7
	const lean = [(T() - 0.5) * 0.12, (T() - 0.5) * 0.12], mid = y => [lean[0] * smooth(y), lean[1] * smooth(y)]
	for (let i = 0; i <= rows; i++) { // the trunk: a thick foot, a slight swelling under the head
		const t = i / rows, y = t * top, r = 0.062 + 0.035 * (1 - smooth(t * 6)) + 0.016 * smooth((t - 0.8) * 5), [cx, cz] = mid(y)
		for (let j = 0; j < sides; j++) { const a = j / sides * TAU, k = 0.75 + 0.3 * t; put(S, [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)], PLAIN, [0.27 * k, 0.2 * k, 0.14 * k], 1) }
	}
	for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) { const p = i * sides + j, q = i * sides + (j + 1) % sides; S.idx.push(p, p + sides, q, q, p + sides, q + sides) }
	const n = light ? 15 : 34, dry = light ? 4 : 9, steps = light ? 3 : 6, [cx, cz] = mid(top)
	for (let i = 0; i < n + dry; i++) {
		const old = i >= n, t = old ? 1 : i / (n - 1), a = i * 2.39996 + (T() - 0.5) * 0.3, side = [-Math.sin(a), 0, Math.cos(a)]
		let e = old ? -0.75 - 0.4 * T() : 1.42 - 1.55 * t + (T() - 0.5) * 0.16 // from upright in the middle to level below
		const L = (old ? 0.72 : 1.12 - 0.25 * (1 - t) ** 2) * (0.9 + 0.2 * T()), droop = old ? 0.75 : 1.05 + 0.3 * T(), wide = (old ? 0.3 : 0.42) * (light ? 1.15 : 1), glow = 0.85 + 0.3 * T()
		let d = 0.03, y = (old ? -0.05 : 0.02) + 0.03 * T(), last = -1
		for (let k = 0; k <= steps; k++) {
			const v = k / steps, w = wide / 2, fold = 0.32 * w, up = [-Math.cos(a) * Math.sin(e), Math.cos(e), -Math.sin(a) * Math.sin(e)]
			const nrm = unit([Math.cos(a) * 0.35 + up[0] * 0.6, 0.55 + up[1] * 0.4, Math.sin(a) * 0.35 + up[2] * 0.6])
			const h = smooth(0.35 + 0.6 * v * (1 - t * 0.5)), c = old ? [0.42 * glow, 0.31 * glow, 0.17 * glow] : [(0.55 + 0.6 * h) * glow, (0.6 + 0.55 * h) * glow, (0.55 + 0.2 * h) * glow]
			const row = [-1, 0, 1].map(s => put(S, [cx + Math.cos(a) * d + side[0] * s * w, top + (y - Math.abs(s) * fold) * PALM_LOOK, cz + Math.sin(a) * d + side[2] * s * w], nrm, [(cell + 0.5 + s * 0.47) / cells, 0.02 + v * 0.96], c, old ? 1 : 0))
			if (last >= 0) for (let s = 0; s < 2; s++) S.idx.push(last + s, last + s + 1, row[s], row[s], last + s + 1, row[s + 1])
			last = row[0]; d += Math.cos(e) * L / steps; y += Math.sin(e) * L / steps; e -= droop / steps * (0.4 + 1.2 * v)
		}
	}
	for (let i = 1; i < S.pos.length; i += 3) S.pos[i] = clamp(S.pos[i], 0, 1.05)
	return S
}

export function shrub(seed, light, cell, cells) {
	const S = empty(), T = rnd(seed), wave = [T() * 6, T() * 6, T() * 6], n = light ? 56 : 230
	// how far the bush reaches that way (its middle at 0.42 of its height), in its own radii
	const reach = d => 0.8 + 0.1 * Math.sin(d[0] * 5 + wave[0] + d[1] * 3) + 0.09 * Math.sin(d[2] * 6 + wave[1] - d[1] * 4) + 0.06 * Math.sin((d[0] + d[2]) * 9 + wave[2])
	const at = (d, k) => { const r = reach(d) * k; return [d[0] * r, clamp(0.42 + d[1] * r * (d[1] > 0 ? 0.6 : 0.85)), d[2] * r] }
	const rows = light ? 3 : 5, m = light ? 6 : 9, dir = (i, j) => { const e = -1.2 + 2.77 * i / rows, a = j / m * TAU; return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)] }
	for (let i = 0; i <= rows; i++) for (let j = 0; j < m; j++) { const d = dir(i, j), p = at(d, 0.46), k = 0.1 + 0.16 * p[1]; put(S, p, unit([d[0], d[1] + 0.4, d[2]]), PLAIN, [k, k * 1.02, k * 0.9], 0) }
	for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; S.idx.push(p, p + m, q, q, p + m, q + m) }
	for (let i = 0; i < n; i++) {
		const y = 1 - (i + 0.5) / n * 1.92, a = i * 2.39996 + T() * 0.4, k = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * k, y, Math.sin(a) * k], foot = at(d, 0.5 + 0.24 * T())
		const to = unit([d[0] + (T() - 0.5) * 1.3, d[1] * 0.7 + 0.4 + (T() - 0.5) * 0.9, d[2] + (T() - 0.5) * 1.3]), side = unit(cross([T() - 0.5, T() - 0.5, T() - 0.5], to)), L = (light ? 0.5 : 0.4) * (0.8 + 0.4 * T()), glow = 0.8 + 0.35 * T()
		const nrm = unit([d[0] * 0.8, d[1] * 0.8 + 0.45, d[2] * 0.8]), b = S.bark.length
		for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
			const p = [0, 1, 2].map(x => foot[x] + (side[x] * (u - 0.5) * L + to[x] * v * L) * (x === 1 ? 0.62 : 1)), h = smooth(p[1]), s = (0.5 + 0.5 * v) * glow
			p[1] = clamp(p[1], 0.01, 1.05); put(S, p, nrm, [(cell + 0.02 + u * 0.96) / cells, 0.02 + v * 0.97], [(0.6 + 0.62 * h) * s, (0.64 + 0.55 * h) * s, (0.6 + 0.2 * h) * s], 0)
		}
		S.idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
	}
	return S
}
